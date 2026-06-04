"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { deleteReview, listReviews, type Review } from "@/services/reviews";
import styles from "@/styles/History.module.css";

function formatDate(ms: number) {
  return new Date(ms).toLocaleString();
}

function HistoryInner() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const items = await listReviews(user.uid);
      if (!cancelled) {
        setReviews(items);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return reviews;
    return reviews.filter(
      (r) =>
        r.title.toLowerCase().includes(needle) ||
        r.language.toLowerCase().includes(needle) ||
        r.mode.toLowerCase().includes(needle) ||
        r.code.toLowerCase().includes(needle),
    );
  }, [reviews, q]);

  async function handleDelete(id: string) {
    if (!user) return;
    if (!confirm("Delete this review?")) return;
    await deleteReview(user.uid, id);
    setReviews((rs) => rs.filter((r) => r.id !== id));
  }

  return (
    <div className={styles.wrap}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Review history</h1>
          <p className="muted" style={{ margin: 0 }}>
            {loading ? "Loading…" : `${reviews.length} saved review${reviews.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <input
          className={`input ${styles.search}`}
          placeholder="Search by title, language, mode, code…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </header>

      {!loading && reviews.length === 0 ? (
        <div className={`card ${styles.empty}`}>
          You haven&apos;t saved any reviews yet.{" "}
          <Link href="/review" style={{ color: "var(--accent)" }}>
            Run your first review →
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className={`card ${styles.empty}`}>No reviews match your search.</div>
      ) : (
        <div className={styles.list}>
          {filtered.map((r) => (
            <div key={r.id} className={styles.row}>
              <div className={styles.rowMain}>
                <h3 className={styles.rowTitle}>
                  <Link href={`/history/${r.id}`}>{r.title || "Untitled"}</Link>
                </h3>
                <div className={styles.rowMeta}>
                  <span className="badge">{r.language}</span>
                  <span className="badge">{r.mode}</span>
                  <span>{formatDate(r.createdAt)}</span>
                </div>
              </div>
              <div className={styles.rowActions}>
                <Link href={`/history/${r.id}`} className="btn btn-ghost">
                  Open
                </Link>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(r.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <ProtectedRoute>
      <HistoryInner />
    </ProtectedRoute>
  );
}
