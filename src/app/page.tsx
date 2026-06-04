import Link from "next/link";
import styles from "@/styles/Landing.module.css";

const FEATURES = [
  {
    title: "VS Code-class editor",
    body: "Monaco-powered editor with syntax highlighting for JavaScript, TypeScript, JSX/TSX, Python, Java and C++.",
  },
  {
    title: "AI review, streamed",
    body: "Google Gemini analyzes your code and the review tokens stream into the UI live.",
  },
  {
    title: "Four review modes",
    body: "Beginner Friendly, Senior Developer, Security Expert and Performance Optimization.",
  },
  {
    title: "Saved & searchable history",
    body: "Reviews persist to Firestore (or localStorage in demo mode) and you can search across all of them.",
  },
  {
    title: "File uploads",
    body: "Drop .js, .ts, .tsx, .py, .java or .cpp files straight into the editor.",
  },
  {
    title: "Dark / Light theme",
    body: "Theme switches the entire UI, including the Monaco editor.",
  },
];

export default function HomePage() {
  return (
    <div className={styles.wrap}>
      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>AI · Code Review · Streaming</span>
          <h1 className={styles.title}>
            Ship better code with an AI reviewer on tap.
          </h1>
          <p className={styles.lead}>
            Paste or upload a snippet, pick a review mode (security, performance,
            senior, beginner) and watch Gemini walk through your code line by line.
          </p>
          <div className={styles.cta}>
            <Link href="/signup" className="btn">
              Get started
            </Link>
            <Link href="/login" className="btn btn-ghost">
              I already have an account
            </Link>
          </div>
        </div>

        <div className={styles.demoCard}>
          <h3>Example review output</h3>
          <pre className={styles.demoCode}>{`## Summary
Mostly idiomatic JS, but \`sum()\` has an off-by-one
bug and \`var\` should be \`let\`.

## Bugs & Correctness
- Line 4: \`i <= nums.length\` overruns the array.
- Line 4: \`var\` leaks to function scope; use \`let\`.

## Suggestions
- Prefer \`Array.prototype.reduce\` for sums.
- Add a guard for non-array input.

## Improved Code
\`\`\`js
const sum = (nums) =>
  Array.isArray(nums)
    ? nums.reduce((a, b) => a + b, 0)
    : 0;
\`\`\``}</pre>
        </div>
      </section>

      <section className={styles.features}>
        <h2 className={styles.featuresTitle}>What&apos;s inside</h2>
        <div className={styles.featuresGrid}>
          {FEATURES.map((f) => (
            <div key={f.title} className={styles.featureCard}>
              <h4>{f.title}</h4>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
