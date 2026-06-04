import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container" style={{ textAlign: "center", padding: "80px 16px" }}>
      <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>404 · Page not found</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link href="/" className="btn">
        Back home
      </Link>
    </div>
  );
}
