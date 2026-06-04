"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import type { editor as MonacoEditor } from "monaco-editor";
import { useTheme } from "@/hooks/useTheme";

// Monaco ships its own worker bundle, so it must only load in the browser.
const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false });

export type Diagnostic = {
  line: number;
  column: number;
  severity: "error" | "warning" | "info";
  message: string;
  source?: string;
};

type Props = {
  value: string;
  language: string;
  onChange: (v: string) => void;
  onDiagnostics?: (d: Diagnostic[]) => void;
  readOnly?: boolean;
  height?: string | number;
};

const SEVERITY_MAP: Record<number, Diagnostic["severity"]> = {
  8: "error", // monaco.MarkerSeverity.Error
  4: "warning", // monaco.MarkerSeverity.Warning
  2: "info", // monaco.MarkerSeverity.Info
  1: "info", // Hint
};

export default function CodeEditor({
  value,
  language,
  onChange,
  onDiagnostics,
  readOnly,
  height = "100%",
}: Props) {
  const { theme } = useTheme();
  // Hold the latest model + monaco instances so the diagnostic listener can
  // read them when markers change.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  return (
    <Monaco
      height={height}
      language={language}
      value={value}
      theme={theme === "dark" ? "vs-dark" : "light"}
      onChange={(v) => onChange(v ?? "")}
      onMount={(editor, monaco) => {
        if (!onDiagnostics) return;
        const reportMarkers = () => {
          const model = editor.getModel();
          if (!model) {
            onDiagnostics([]);
            return;
          }
          const markers = monaco.editor.getModelMarkers({
            resource: model.uri,
          });
          const diagnostics: Diagnostic[] = markers.map(
            (m: MonacoEditor.IMarker) => ({
              line: m.startLineNumber,
              column: m.startColumn,
              severity: SEVERITY_MAP[m.severity] ?? "info",
              message: m.message,
              source: m.source,
            }),
          );
          onDiagnostics(diagnostics);
        };
        // Debounce: Monaco fires many marker updates while typing.
        const handler = () => {
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(reportMarkers, 250);
        };
        const disposable = monaco.editor.onDidChangeMarkers(handler);
        // Report once on mount as well, since markers may already exist.
        handler();
        editor.onDidDispose(() => disposable.dispose());
      }}
      options={{
        readOnly,
        minimap: { enabled: false },
        fontSize: 14,
        scrollBeyondLastLine: false,
        wordWrap: "on",
        smoothScrolling: true,
        tabSize: 2,
        automaticLayout: true,
        padding: { top: 12, bottom: 12 },
      }}
    />
  );
}
