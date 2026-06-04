// Route Handler — POST /api/translate
// Translates a code snippet from one language to another using Gemini.
// Returns the translated code as JSON (NOT streamed) so the editor only
// updates once with a complete program.

import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { LANGUAGES } from "@/utils/languages";
import { getSampleFor } from "@/utils/samples";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SupportedIds = [...new Set(LANGUAGES.map((l) => l.id))] as [string, ...string[]];

const Body = z.object({
  code: z.string().min(1).max(50_000),
  from: z.enum(SupportedIds),
  to: z.enum(SupportedIds),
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

  const { code, from, to } = parsed.data;

  // No-op if the language didn't actually change.
  if (from === to) {
    return NextResponse.json({ code, demo: false });
  }

  const demo =
    process.env.DEMO_MODE === "true" ||
    !process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (demo) {
    // In demo mode we can't really translate — drop in the starter sample
    // for the target language and tell the client so it can show a notice.
    return NextResponse.json({ code: getSampleFor(to), demo: true });
  }

  try {
    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      system:
        "You are a precise code translator. Translate code between programming languages while preserving behavior, naming, and structure as faithfully as the target language allows. Use idiomatic constructs of the target language (e.g. list comprehensions in Python, ranged-for in C++). Preserve comments.",
      prompt: `Translate the following ${from} code into ${to}.

STRICT OUTPUT FORMAT:
- Reply with ONLY one fenced code block.
- The fence must be labeled with the target language: \`\`\`${to}
- Inside the fence, write the complete translated source. Do not abbreviate.
- Do NOT include any explanation, prose, or extra blocks before or after.

Source (${from}):
\`\`\`${from}
${code}
\`\`\``,
    });

    // Extract the first fenced code block. Fall back to raw text if the
    // model ignored our format instruction.
    const match = /```[a-zA-Z0-9+#-]*\s*\n([\s\S]*?)```/m.exec(text);
    const translated = (match ? match[1] : text).replace(/\n+$/, "") + "\n";

    return NextResponse.json({ code: translated, demo: false });
  } catch (e) {
    // Surface the real failure both server-side (terminal) and to the client
    // so the UI can show a useful banner instead of a generic 502.
    const err = e as Error & {
      statusCode?: number;
      responseBody?: unknown;
      cause?: unknown;
      data?: unknown;
    };
    console.error("[/api/translate] generateText failed");
    console.error("  message:", err?.message);
    if (err?.statusCode) console.error("  statusCode:", err.statusCode);
    if (err?.responseBody) console.error("  responseBody:", err.responseBody);
    if (err?.data) console.error("  data:", err.data);
    if (err?.cause) console.error("  cause:", err.cause);

    return NextResponse.json(
      {
        error: err?.message ?? "Translation failed",
        statusCode: err?.statusCode,
      },
      { status: 502 },
    );
  }
}
