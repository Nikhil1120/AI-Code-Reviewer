"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { listReviews, type Review } from "@/services/reviews";
import styles from "@/styles/Dashboard.module.css";

function DashboardInner() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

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

  const totalReviews = reviews.length;
  const uniqueLangs = new Set(reviews.map((r) => r.language)).size;
  const mostUsedMode = (() => {
    if (!reviews.length) return "—";
    const counts: Record<string, number> = {};
    for (const r of reviews) counts[r.mode] = (counts[r.mode] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  })();

  return (
    <div className={styles.wrap}>
      <section className={styles.hero}>
        <h1 className={styles.helloTitle}>
          Welcome{user?.displayName ? `, ${user.displayName}` : ""}.
        </h1>
        <p className={styles.helloSub}>
          Run an AI-powered review or jump back into your history.
        </p>
      </section>

      <section className={styles.stats}>
        <div className={styles.stat}>
          <p className={styles.statValue}>{loading ? "…" : totalReviews}</p>
          <p className={styles.statLabel}>Total reviews</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statValue}>{loading ? "…" : uniqueLangs}</p>
          <p className={styles.statLabel}>Languages reviewed</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statValue} style={{ textTransform: "capitalize" }}>
            {loading ? "…" : mostUsedMode}
          </p>
          <p className={styles.statLabel}>Favorite mode</p>
        </div>
      </section>

      <section className={styles.quick}>
        <Link href="/review" className={styles.quickCard}>
          <span className="badge">/review</span>
          <span className={styles.quickTitle}>New review</span>
          <span className={styles.quickDesc}>
            Paste code, choose a mode, get an instant streaming review.
          </span>
        </Link>
        <Link href="/history" className={styles.quickCard}>
          <span className="badge">/history</span>
          <span className={styles.quickTitle}>Browse history</span>
          <span className={styles.quickDesc}>
            Search, open, or delete any of your saved reviews.
          </span>
        </Link>
        <Link href="/" className={styles.quickCard}>
          <span className="badge">/</span>
          <span className={styles.quickTitle}>What this app does</span>
          <span className={styles.quickDesc}>
            Re-read the project overview and supported features.
          </span>
        </Link>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardInner />
    </ProtectedRoute>
  );
}
