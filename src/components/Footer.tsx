import styles from "@/styles/Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span>
          <span className={styles.dot} />
          AI Code Reviewer · built with Next.js, Firebase, Monaco & Gemini
        </span>
        <span>v1.0 · {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
