"use client";

import { useMemo, useState } from "react";
import Markdown from "@/components/Markdown";
import styles from "@/styles/Review.module.css";

type Props = {
  review: string;
  streaming: boolean;
  error: string | null;
  onApplyImprovedCode?: (code: string) => void;
};

// Extract the first fenced code block from a Markdown string.
// Used to find the "## Improved Code" block so the user can apply it
// back to the editor with one click.
function extractFirstCodeBlock(md: string): string | null {
  const match = /```[a-zA-Z0-9]*\s*\n([\s\S]*?)```/m.exec(md);
  return match ? match[1].replace(/\n$/, "") : null;
}

export default function ReviewPanel({
  review,
  streaming,
  error,
  onApplyImprovedCode,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);

  const improvedCode = useMemo(() => extractFirstCodeBlock(review), [review]);

  async function copy() {
    if (!review) return;
    try {
      await navigator.clipboard.writeText(review);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  function applyToEditor() {
    if (!improvedCode || !onApplyImprovedCode) return;
    onApplyImprovedCode(improvedCode);
    setApplied(true);
    setTimeout(() => setApplied(false), 1500);
  }

  return (
    <div className={styles.pane}>
      <div className={styles.paneHeader}>
        <div className={styles.paneTitle}>
          AI Review {streaming && <span className="badge">streaming…</span>}
        </div>
        <div className={styles.paneActions}>
          {improvedCode && !streaming && onApplyImprovedCode && (
            <button
              className="btn"
              onClick={applyToEditor}
              title="Replace the editor contents with the AI's improved code"
            >
              {applied ? "Applied" : "Apply to editor"}
            </button>
          )}
          <button
            className="btn btn-ghost"
            disabled={!review}
            onClick={copy}
            title="Copy review markdown"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <div className={styles.paneBody}>
        {error ? (
          <div className={styles.empty} style={{ color: "var(--error)" }}>
            {error}
          </div>
        ) : review ? (
          <Markdown source={review} />
        ) : streaming ? (
          <div className={styles.empty}>Thinking…</div>
        ) : (
          <div className={styles.empty}>
            Paste or upload code, choose a mode, then click <b>Review code</b>.
          </div>
        )}
      </div>
    </div>
  );
}
