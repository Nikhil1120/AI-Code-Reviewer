// Route Handler — POST /api/review
// Streams a code review from Google Gemini via the Vercel AI SDK.
// Falls back to a heuristic-driven demo stream when no API key is present
// so the "Improved Code" block actually fixes obvious mistakes.

import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildSystemPrompt,
  buildUserPrompt,
  MODES,
  type ModeId,
  type EditorDiagnostic,
} from "@/utils/prompts";
import { applyJsTsHeuristics, isJsTs } from "@/utils/heuristicFix";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DiagnosticSchema = z.object({
  line: z.number().int().nonnegative(),
  column: z.number().int().nonnegative(),
  severity: z.enum(["error", "warning", "info"]),
  message: z.string().max(500),
});

const Body = z.object({
  code: z.string().min(1, "Code is required").max(50_000, "Code too long"),
  language: z.string().min(1).max(40),
  mode: z.enum(MODES.map((m) => m.id) as [ModeId, ...ModeId[]]),
  diagnostics: z.array(DiagnosticSchema).max(100).optional(),
});

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 422 },
    );
  }

  const { code, language, mode, diagnostics } = parsed.data;
  const demo =
    process.env.DEMO_MODE === "true" ||
    !process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (demo) {
    return new Response(buildDemoStream(language, mode, code, diagnostics), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  try {
    const result = streamText({
      model: google("gemini-2.5-flash"),
      system: buildSystemPrompt(mode),
      prompt: buildUserPrompt(language, code, diagnostics),
      onError: ({ error }) => {
        // streamText errors AFTER the stream has started — log them here so
        // they show up in the dev terminal instead of silently dropping.
        const err = error as Error & { statusCode?: number };
        console.error("[/api/review] stream error:", err?.message);
        if (err?.statusCode) console.error("  statusCode:", err.statusCode);
      },
    });

    return new Response(result.textStream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number; responseBody?: unknown };
    console.error("[/api/review] streamText threw");
    console.error("  message:", err?.message);
    if (err?.statusCode) console.error("  statusCode:", err.statusCode);
    if (err?.responseBody) console.error("  responseBody:", err.responseBody);
    return NextResponse.json(
      { error: err?.message ?? "Review failed", statusCode: err?.statusCode },
      { status: 502 },
    );
  }
}

// ---- Demo fallback ------------------------------------------------------

function buildDemoStream(
  language: string,
  mode: ModeId,
  code: string,
  diagnostics?: EditorDiagnostic[],
) {
  const modeLabel = MODES.find((m) => m.id === mode)?.label ?? mode;
  const lines = code.split("\n");

  // 1. Run the heuristic fixer for JS/TS so the "Improved Code" section
  //    actually differs from the input when obvious issues exist.
  const fix = isJsTs(language)
    ? applyJsTsHeuristics(code)
    : { fixed: code, changes: [] };

  // 2. Build the Bugs section from Monaco's real diagnostics + the
  //    heuristic changes we just made. If neither is non-empty, we say so.
  const diagErrors = (diagnostics ?? []).filter((d) => d.severity === "error");
  const diagWarns = (diagnostics ?? []).filter((d) => d.severity === "warning");

  const bugLines: string[] = [];
  for (const d of diagErrors) {
    bugLines.push(`- **Line ${d.line}** (error): ${d.message}`);
  }
  for (const d of diagWarns) {
    bugLines.push(`- **Line ${d.line}** (warning): ${d.message}`);
  }
  for (const c of fix.changes) {
    bugLines.push(`- **Line ${c.line}**: ${c.description}`);
  }

  const noFindings = bugLines.length === 0;

  const review = `> Demo mode is on. Set \`GOOGLE_GENERATIVE_AI_API_KEY\` in \`.env.local\` and \`DEMO_MODE=false\` to enable real Gemini reviews. The output below comes from a small rule-based checker plus the editor's built-in language service.

## Summary
Reviewed **${lines.length}** line${lines.length === 1 ? "" : "s"} of **${language}** in **${modeLabel}** mode.
${noFindings ? "No obvious issues were detected by the demo checker. A real LLM may still find subtler problems." : "Found " + bugLines.length + " potential issue" + (bugLines.length === 1 ? "" : "s") + " — see below."}

## Bugs & Correctness
${noFindings ? "- No issues detected by the rule-based checker." : bugLines.join("\n")}

## Suggestions
- Add unit tests for the public surface.
- Keep functions small and named clearly.
- Prefer immutable data and early returns over deep nesting.

## Improved Code
\`\`\`${language}
${fix.fixed}
\`\`\`
`;

  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      for (const chunk of review.match(/.{1,18}/gs) ?? []) {
        controller.enqueue(encoder.encode(chunk));
        await new Promise((r) => setTimeout(r, 15));
      }
      controller.close();
    },
  });
}
