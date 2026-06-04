// AI Modes — each mode is a different system prompt the API route uses
// when calling the LLM. Same input code, very different reviews.

export const MODES = [
  {
    id: "beginner",
    label: "Beginner Friendly",
    description: "Patient, encouraging explanations for new developers.",
  },
  {
    id: "senior",
    label: "Senior Developer",
    description: "Concise, opinionated review with architectural feedback.",
  },
  {
    id: "security",
    label: "Security Expert",
    description: "Focus on vulnerabilities, injection, secrets, auth issues.",
  },
  {
    id: "performance",
    label: "Performance Optimization",
    description: "Hot-path, complexity, allocations, async, memoization.",
  },
] as const;

export type ModeId = (typeof MODES)[number]["id"];

const BASE = `You are an expert code reviewer. Always respond in Markdown
with EXACTLY these sections, in this order:

## Summary
A one-paragraph high-level assessment of the code.

## Bugs & Correctness
Bullet list of correctness issues. Reference line numbers where possible.
If there are NO issues, write exactly: "- No correctness issues found."

## Suggestions
Bullet list of concrete improvements (clarity, naming, idioms).

## Improved Code
A single fenced code block in the SAME language as the input. This block is
mandatory — it MUST contain a complete, runnable, corrected version of the
code. If you fixed bugs, apply the fixes here. If the original code was
already fine, return it unchanged but still include this section.

Rules:
- Be specific. Do not invent issues that aren't there.
- The Improved Code must be valid syntax in the stated language.
- Do NOT include line numbers inside the Improved Code block.
- Do NOT add any sections beyond the four above.`;

const MODE_OVERRIDES: Record<ModeId, string> = {
  beginner: `Be especially patient and explain the WHY behind each
point, as if mentoring someone with less than a year of experience.
Avoid jargon; when unavoidable, define it briefly.`,
  senior: `Be terse and assume the reader is an experienced engineer.
Add a short '## Architectural Notes' section after Suggestions when
relevant.`,
  security: `Focus the Bugs & Correctness section on SECURITY issues:
injection, XSS, CSRF, SSRF, secrets in code, weak crypto, insecure
defaults, broken auth/authorization, deserialization, RCE risks.
Rank findings by severity (High / Medium / Low).`,
  performance: `Focus the Suggestions section on PERFORMANCE: time/space
complexity, avoidable allocations, N+1 patterns, blocking I/O, missing
memoization, hot-path branches, vectorisation, async/concurrency.`,
};

export function buildSystemPrompt(mode: ModeId): string {
  return `${BASE}\n\nMode-specific guidance:\n${MODE_OVERRIDES[mode]}`;
}

export type EditorDiagnostic = {
  line: number;
  column: number;
  severity: "error" | "warning" | "info";
  message: string;
};

export function buildUserPrompt(
  language: string,
  code: string,
  diagnostics?: EditorDiagnostic[],
): string {
  let diagBlock = "";
  if (diagnostics && diagnostics.length) {
    const formatted = diagnostics
      .slice(0, 30) // cap to keep prompt small
      .map(
        (d) =>
          `- [${d.severity.toUpperCase()}] line ${d.line}:${d.column} — ${d.message}`,
      )
      .join("\n");
    diagBlock = `\n\nThe editor's language service already reported these diagnostics. Treat them as ground truth and explicitly address each one in your review:\n${formatted}`;
  }

  return `Language: ${language}

Review the following code. Your "## Improved Code" section MUST contain a corrected, runnable version. Do NOT echo the input unchanged if issues exist; if the code is genuinely fine, say so explicitly in the Summary and return it unchanged.${diagBlock}

\`\`\`${language}
${code}
\`\`\``;
}
