import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/About.module.css";

export const metadata: Metadata = {
  title: "About the Developer",
  description:
    "AI Code Reviewer was built by Nikhil Thipparthi. Connect on LinkedIn, GitHub, or check the portfolio.",
};

const LINKEDIN = "https://www.linkedin.com/in/nikhil-thipparthi/";
const GITHUB = "https://github.com/Nikhil1120";
const PORTFOLIO = "https://nikhil1120.github.io/Nikhil_Portfolio/";

const SKILLS = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Firebase Auth",
  "Cloud Firestore",
  "Google Gemini",
  "Vercel AI SDK",
  "Monaco Editor",
  "Zod",
  "CSS Modules",
  "Web Streams",
  "Node.js",
];

const HIGHLIGHTS = [
  {
    title: "Full-stack architecture",
    body: "Next.js App Router with client + server components, streaming Route Handlers, and a clean service layer that isolates Firebase from the UI.",
  },
  {
    title: "Real-time AI streaming",
    body: "Gemini responses stream token-by-token from the server via ReadableStream and render live as Markdown in the browser.",
  },
  {
    title: "Graceful demo mode",
    body: "Every external dependency has a localStorage / heuristic fallback so the app works out of the box with zero configuration.",
  },
];

export default function AboutPage() {
  return (
    <div className={styles.wrap}>
      {/* ----- Hero ----- */}
      <section className={styles.hero}>
        <div className={styles.avatar} aria-hidden>
          NT
        </div>
        <div className={styles.heroBody}>
          <span className={styles.eyebrow}>About the Developer</span>
          <h1 className={styles.name}>Nikhil Thipparthi</h1>
          <p className={styles.role}>
            Full-stack developer · AI · Web
          </p>
          <p className={styles.bio}>
            Hi! I&apos;m Nikhil. I designed and built the <strong>AI Code
            Reviewer</strong> — a full-stack platform that lets developers paste
            or upload code and get an instant, mode-aware review (bugs,
            security, performance, beginner-friendly) streamed live from Google
            Gemini. The app pairs a VS Code-class editor with Firebase auth &
            Firestore-backed history and a clean fallback &quot;demo
            mode&quot; so it runs out of the box without any API keys.
          </p>
          <div className={styles.heroCta}>
            <a
              href={LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Connect on LinkedIn
            </a>
            <a
              href={GITHUB}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              GitHub
            </a>
            <a
              href={PORTFOLIO}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              Portfolio →
            </a>
          </div>
        </div>
      </section>

      {/* ----- Contact / Socials ----- */}
      <h2 className={styles.sectionTitle}>Get in touch</h2>
      <p className={styles.sectionSub}>
        The fastest ways to reach me or see more of my work.
      </p>
      <div className={styles.socials}>
        <a
          href={LINKEDIN}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.socialCard} ${styles.socialLinkedin}`}
        >
          <div className={styles.socialHead}>
            <span className={styles.socialIcon} aria-hidden>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.45v6.29ZM5.34 7.43a2.07 2.07 0 1 1 0-4.15 2.07 2.07 0 0 1 0 4.15ZM7.12 20.45H3.56V9h3.56v11.45Z" />
              </svg>
            </span>
            <div>
              <p className={styles.socialTitle}>LinkedIn</p>
              <p className={styles.socialHandle}>in/nikhil-thipparthi</p>
            </div>
          </div>
          <p className={styles.socialDesc}>
            Best for professional outreach, collaboration requests, and
            opportunities.
          </p>
          <span className={styles.socialFoot}>Open profile →</span>
        </a>

        <a
          href={GITHUB}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.socialCard} ${styles.socialGithub}`}
        >
          <div className={styles.socialHead}>
            <span className={styles.socialIcon} aria-hidden>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <path d="M12 .5C5.65.5.5 5.66.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.27.73-1.56-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.67.41.36.78 1.07.78 2.17 0 1.57-.01 2.83-.01 3.22 0 .31.21.67.8.55C20.22 21.39 23.5 17.08 23.5 12 23.5 5.66 18.35.5 12 .5Z" />
              </svg>
            </span>
            <div>
              <p className={styles.socialTitle}>GitHub</p>
              <p className={styles.socialHandle}>@Nikhil1120</p>
            </div>
          </div>
          <p className={styles.socialDesc}>
            Source code, side projects (AI chatbot, email generator, Opticrop)
            and more.
          </p>
          <span className={styles.socialFoot}>Open profile →</span>
        </a>

        <a
          href={PORTFOLIO}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.socialCard} ${styles.socialPortfolio}`}
        >
          <div className={styles.socialHead}>
            <span className={styles.socialIcon} aria-hidden>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
              </svg>
            </span>
            <div>
              <p className={styles.socialTitle}>Portfolio</p>
              <p className={styles.socialHandle}>nikhil1120.github.io</p>
            </div>
          </div>
          <p className={styles.socialDesc}>
            Live site with case studies, the full résumé, and a deeper look at
            each project.
          </p>
          <span className={styles.socialFoot}>Open site →</span>
        </a>
      </div>

      {/* ----- Skills ----- */}
      <h2 className={styles.sectionTitle}>Tech stack used in this project</h2>
      <p className={styles.sectionSub}>
        Every tool below is wired into AI Code Reviewer — not a generic
        résumé list.
      </p>
      <div className={styles.skillsGrid}>
        {SKILLS.map((s) => (
          <div key={s} className={styles.skillChip}>
            <span className={styles.skillDot} aria-hidden />
            {s}
          </div>
        ))}
      </div>

      {/* ----- Project highlights ----- */}
      <h2 className={styles.sectionTitle}>What I built here</h2>
      <p className={styles.sectionSub}>
        Three engineering ideas I&apos;m most proud of in this codebase.
      </p>
      <div className={styles.projectGrid}>
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className={styles.projectCard}>
            <h4>{h.title}</h4>
            <p>{h.body}</p>
          </div>
        ))}
      </div>

      {/* ----- CTA ----- */}
      <div className={styles.ctaCard}>
        <div>
          <h3>Like the project?</h3>
          <p>
            Try a review live, then star the repo or drop me a message — I&apos;d
            love feedback.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/review" className="btn">
            Try the review tool
          </Link>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            Say hi on LinkedIn
          </a>
        </div>
      </div>
    </div>
  );
}
