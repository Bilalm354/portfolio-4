import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container" style={{ paddingBlock: "6rem", display: "grid", gap: "1rem", maxWidth: "var(--measure)" }}>
      <p className="eyebrow">404</p>
      <h1 style={{ fontSize: "2.5rem" }}>Nothing here.</h1>
      <p className="muted">The page you were looking for has moved or never existed.</p>
      <p>
        <Link href="/">Back to the home page</Link>
      </p>
    </section>
  );
}
