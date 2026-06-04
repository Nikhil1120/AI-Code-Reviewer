"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import CodeEditor, { type Diagnostic } from "@/components/CodeEditor";
import LanguageSelector from "@/components/LanguageSelector";
import ModeSelector from "@/components/ModeSelector";
import FileUpload from "@/components/FileUpload";
import ReviewPanel from "@/components/ReviewPanel";
import { useAuth } from "@/hooks/useAuth";
import { saveReview } from "@/services/reviews";
import type { ModeId } from "@/utils/prompts";
import {
  getFilenameFor,
  getSampleFor,
  isKnownSample,
} from "@/utils/samples";
import styles from "@/styles/Review.module.css";

function ReviewPageInner() {
  const router = useRouter();
  const { user } = useAuth();

  const INITIAL_LANG = "javascript";
  const [code, setCode] = useState(getSampleFor(INITIAL_LANG));
  const [language, setLanguage] = useState(INITIAL_LANG);
  const [mode, setMode] = useState<ModeId>("senior");
  const [filename, setFilename] = useState<string>(getFilenameFor(INITIAL_LANG));

  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [demoMode, setDemoMode] = useState<boolean | null>(null);

  const [translating, setTranslating] = useState(false);
  const [translateNotice, setTranslateNotice] = useState<string | null>(null);
  const translateAbortRef = useRef<AbortController | null>(null);

  // Switch the editor contents when the user changes language:
  //   - If the editor is empty or still holds an unmodified built-in sample,
  //     just swap to the new language's sample (no AI needed).
  //   - Otherwise the user has written their own code: ask the AI to TRANSLATE
  //     it into the target language and replace the editor with the result.
  //     In demo mode (no API key), we fall back to the new language's sample
  //     and surface a small notice.
  async function handleLanguageChange(next: string) {
    if (next === language) return;
    const prevLang = language;
    setLanguage(next);
    setFilename(getFilenameFor(next));
    setTranslateNotice(null);

    const editorIsUnmodified = code.trim() === "" || isKnownSample(code);
    if (editorIsUnmodified) {
      setCode(getSampleFor(next));
      return;
    }

    // Translate via AI.
    translateAbortRef.current?.abort();
    const ctrl = new AbortController();
    translateAbortRef.current = ctrl;
    setTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, from: prevLang, to: next }),
        signal: ctrl.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Translate failed (${res.status})`);
      }
      if (typeof data.code === "string" && data.code.length > 0) {
        setCode(data.code);
      }
      if (data.demo) {
        setTranslateNotice(
          `Demo mode: replaced with the ${next} starter sample. Set a Gemini API key to enable real translation.`,
        );
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setTranslateNotice(
        `Translation failed: ${(e as Error).message}. Kept your original code.`,
      );
    } finally {
      setTranslating(false);
    }
  }

  const [review, setReview] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Detect whether the server is in demo mode so we can warn the user.
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setDemoMode(Boolean(d.demo)))
      .catch(() => setDemoMode(null));
  }, []);

  async function runReview() {
    if (!code.trim()) return;
    setReview("");
    setError(null);
    setStreaming(true);
    setSavedAt(null);

    const ctrl = new AbortController();
    abortRef.current?.abort();
    abortRef.current = ctrl;

    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, mode, diagnostics }),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setReview(acc);
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setStreaming(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  async function handleSave() {
    if (!user || !review) return;
    const saved = await saveReview(user.uid, {
      title: filename || "Untitled snippet",
      language,
      mode,
      code,
      review,
    });
    setSavedAt(saved.id);
  }

  const errorCount = diagnostics.filter((d) => d.severity === "error").length;
  const warnCount = diagnostics.filter((d) => d.severity === "warning").length;
  const diagClass =
    errorCount > 0 ? styles.diagErr : warnCount > 0 ? styles.diagWarn : styles.diagOk;
  const diagText =
    errorCount + warnCount === 0
      ? "No issues detected by editor"
      : `${errorCount} error${errorCount === 1 ? "" : "s"}, ${warnCount} warning${warnCount === 1 ? "" : "s"}`;

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Review code with AI</h1>
          <p className={styles.subtitle}>
            Paste or upload code, pick a mode, get an instant streaming review.
          </p>
        </div>
      </header>

      {demoMode && (
        <div className={styles.demoBanner}>
          <strong>Demo mode is on.</strong>
          <span>
            Reviews come from a built-in rule checker + your editor&apos;s language
            service. Set <code>GOOGLE_GENERATIVE_AI_API_KEY</code> in{" "}
            <code>.env.local</code> and <code>DEMO_MODE=false</code> for real Gemini reviews.
          </span>
        </div>
      )}

      <div className={styles.toolbar}>
        <LanguageSelector value={language} onChange={handleLanguageChange} />
        <ModeSelector value={mode} onChange={setMode} />
        <FileUpload
          onFile={({ code, language, filename }) => {
            setCode(code);
            if (language) setLanguage(language);
            setFilename(filename);
          }}
        />
        <span className={styles.diagBadge} title="Live diagnostics from Monaco's language service">
          <span className={`${styles.diagDot} ${diagClass}`} />
          {diagText}
        </span>
        {translating && (
          <span className={`${styles.diagBadge} ${styles.translateBadge}`}>
            <span className={styles.spinner} />
            Translating to {language}…
          </span>
        )}
        <div style={{ flex: 1 }} />
        <button className="btn btn-ghost" onClick={() => setCode("")} disabled={translating}>
          Clear
        </button>
        {streaming ? (
          <button className="btn btn-danger" onClick={stop}>
            Stop
          </button>
        ) : (
          <button
            className="btn"
            onClick={runReview}
            disabled={!code.trim() || translating}
          >
            Review code
          </button>
        )}
      </div>

      {translateNotice && (
        <div className={styles.translateNotice}>
          {translateNotice}
          <button
            className="btn btn-ghost"
            style={{ marginLeft: "auto", padding: "2px 8px", fontSize: 12 }}
            onClick={() => setTranslateNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.pane}>
          <div className={styles.paneHeader}>
            <div className={styles.paneTitle}>{filename || "Editor"}</div>
            <div className={styles.paneActions}>
              <span className="badge">{language}</span>
            </div>
          </div>
          <div className={styles.editorBody}>
            <CodeEditor
              value={code}
              language={language}
              onChange={setCode}
              onDiagnostics={setDiagnostics}
              height="100%"
            />
            {translating && (
              <div className={styles.editorOverlay}>
                <span className={styles.spinner} />
                <span>Translating your code to {language}…</span>
              </div>
            )}
          </div>
        </div>

        <ReviewPanel
          review={review}
          streaming={streaming}
          error={error}
          onApplyImprovedCode={(improved) => setCode(improved)}
        />
      </div>

      <div className={styles.actionsBar}>
        <button className="btn" disabled={!review || streaming} onClick={handleSave}>
          Save to history
        </button>
        {savedAt && (
          <>
            <span className={styles.saveOk}>Saved!</span>
            <button
              className="btn btn-ghost"
              onClick={() => router.push(`/history/${savedAt}`)}
            >
              Open in history →
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <ProtectedRoute>
      <ReviewPageInner />
    </ProtectedRoute>
  );
}
