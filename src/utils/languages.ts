// Supported languages: Monaco's id ↔ a human label ↔ file extension(s).
export const LANGUAGES = [
  { id: "javascript", label: "JavaScript", exts: ["js", "mjs", "cjs"] },
  { id: "typescript", label: "TypeScript", exts: ["ts"] },
  { id: "javascript", label: "React (JSX)", exts: ["jsx"] },
  { id: "typescript", label: "React (TSX)", exts: ["tsx"] },
  { id: "python", label: "Python", exts: ["py"] },
  { id: "java", label: "Java", exts: ["java"] },
  { id: "cpp", label: "C++", exts: ["cpp", "cc", "cxx", "hpp", "h"] },
] as const;

export type SupportedLanguageId = (typeof LANGUAGES)[number]["id"];

export function languageFromFilename(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase();
  if (!ext) return null;
  const found = LANGUAGES.find((l) => (l.exts as readonly string[]).includes(ext));
  return found?.id ?? null;
}
