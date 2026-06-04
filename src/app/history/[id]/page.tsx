"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import Markdown from "@/components/Markdown";
import { useAuth } from "@/hooks/useAuth";
import { getReview, type Review } from "@/services/reviews";
import styles from "@/styles/History.module.css";

type Props = { params: Promise<{ id: string }> };

function HistoryDetailInner({ id }: { id: string }) {
  const { user } = useAuth();
  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const r = await getReview(user.uid, id);
      if (!cancelled) {
        setReview(r);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  if (loading) return <div className={styles.detail}>Loading…</div>;
  if (!review) {
    return (
      <div className={styles.detail}>
        <Link href="/history" className={styles.back}>
          ← All reviews
        </Link>
        <div className={`card ${styles.empty}`}>Review not found.</div>
      </div>
    );
  }

  return (
    <div className={styles.detail}>
      <Link href="/history" className={styles.back}>
        ← All reviews
      </Link>
      <div className={styles.detailHeader}>
        <div>
          <h1 className={styles.title} style={{ marginBottom: 8 }}>
            {review.title}
          </h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="badge">{review.language}</span>
            <span className="badge">{review.mode}</span>
            <span className="muted" style={{ fontSize: 13 }}>
              {new Date(review.createdAt).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.detailGrid}>
        <div className={styles.pane}>
          <div className={styles.paneHeader}>Original code</div>
          <div className={styles.paneBody}>
            <pre className={styles.codeBlock}>
              <code>{review.code}</code>
            </pre>
          </div>
        </div>

        <div className={styles.pane}>
          <div className={styles.paneHeader}>AI review</div>
          <div className={styles.paneBody}>
            <Markdown source={review.review} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HistoryDetailPage({ params }: Props) {
  const { id } = use(params);
  return (
    <ProtectedRoute>
      <HistoryDetailInner id={id} />
    </ProtectedRoute>
  );
}
