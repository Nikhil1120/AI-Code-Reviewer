"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { signOut } from "@/services/auth";
import styles from "@/styles/Navbar.module.css";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/review", label: "Review" },
  { href: "/history", label: "History" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/about", label: "About" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { theme, toggle } = useTheme();

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <header className={styles.nav}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.logo}>AI</span>
          <span>Code Reviewer</span>
        </Link>

        <ul className={styles.links}>
          {PUBLIC_LINKS.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <li key={l.href}>
                <Link href={l.href} className={active ? styles.linkActive : ""}>
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.actions}>
          <button
            className={styles.themeBtn}
            onClick={toggle}
            aria-label="Toggle theme"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>

          {!loading && user ? (
            <>
              <span className={styles.userChip}>
                <span className={styles.avatar}>
                  {(user.displayName || user.email)?.[0]?.toUpperCase() ?? "?"}
                </span>
                {user.displayName || user.email}
              </span>
              <button className="btn btn-ghost" onClick={handleSignOut}>
                Logout
              </button>
            </>
          ) : !loading ? (
            <>
              <Link href="/login" className="btn btn-ghost">
                Login
              </Link>
              <Link href="/signup" className="btn">
                Sign up
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
