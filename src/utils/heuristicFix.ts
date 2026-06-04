// Tiny rule-based fixer used in DEMO mode so the "Improved Code" block
// actually differs from the input when obvious mistakes are present.
// This is NOT a replacement for a real LLM — just enough to make demo
// mode educational instead of a no-op.

export type HeuristicFix = {
  fixed: string;
  changes: { line: number; description: string }[];
};

type Rule = {
  test: RegExp;
  replace: (match: string, ...rest: string[]) => string;
  description: string;
};

const JS_TS_RULES: Rule[] = [
  {
    // `var x` → `let x` (intentionally not `const`; safer default)
    test: /\bvar\b/g,
    replace: () => "let",
    description: "`var` replaced with `let` (block-scoped, safer)",
  },
  {
    // Off-by-one: `i <= arr.length` in a for-loop iterator → `i < arr.length`
    test: /(\b[a-zA-Z_$][\w$]*\b)\s*<=\s*([a-zA-Z_$][\w$.]*)\.length\b/g,
    replace: (_m, i, arr) => `${i} < ${arr}.length`,
    description: "Off-by-one: `<= .length` changed to `< .length`",
  },
  {
    // Loose equality → strict equality (but skip `!==` / `===` already)
    test: /([^=!<>])([!=])==(?!=)/g,
    replace: (_m, before, op) => `${before}${op}==`,
    description: "Loose equality (`==`/`!=`) replaced with strict (`===`/`!==`)",
  },
];

export function applyJsTsHeuristics(code: string): HeuristicFix {
  const changes: HeuristicFix["changes"] = [];
  let fixed = code;

  for (const rule of JS_TS_RULES) {
    let hit = false;
    const before = fixed;
    fixed = before.replace(rule.test, (...args) => {
      hit = true;
      // args: [match, ...groups, offset, fullString]
      return rule.replace(args[0] as string, ...(args.slice(1, -2) as string[]));
    });
    if (hit) {
      // Best-effort: find which line(s) changed by diffing line-by-line.
      const beforeLines = before.split(/\r?\n/);
      const afterLines = fixed.split(/\r?\n/);
      for (let i = 0; i < Math.max(beforeLines.length, afterLines.length); i++) {
        if (beforeLines[i] !== afterLines[i]) {
          changes.push({ line: i + 1, description: rule.description });
        }
      }
    }
  }

  return { fixed, changes };
}

export function isJsTs(language: string) {
  return language === "javascript" || language === "typescript";
}
