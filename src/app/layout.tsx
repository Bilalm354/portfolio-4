import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { profile } from "@/content/profile";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const serif = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const description = `${profile.name}, ${profile.role.toLowerCase()}. ${profile.headline}.`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: { default: `${profile.name} · ${profile.role}`, template: `%s · ${profile.name}` },
  description,
  openGraph: { title: profile.name, description, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1733" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <nav className="container nav" aria-label="Main">
            <Link href="/" className="nav-name">
              {profile.name}
            </Link>
            <div className="nav-right">
              <ul className="nav-links">
                <li>
                  <Link href="/#experience">Experience</Link>
                </li>
                <li>
                  <Link href="/#projects">Projects</Link>
                </li>
                <li>
                  <Link href="/#contact">Contact</Link>
                </li>
                <li className="nav-gallery">
                  <Link href="/gallery">Gallery</Link>
                </li>
              </ul>
              <ThemeToggle />
            </div>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <p>© {profile.name}</p>
            <p className="muted">
              <Link href="/how-it-works">How this site works</Link> ·{" "}
              <a href="https://github.com/bilalm354/portfolio-4">Source</a> ·{" "}
              <a href={`mailto:${profile.email}?subject=${encodeURIComponent("Feedback on your site")}`}>Feedback</a>
            </p>
          </div>
        </footer>
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
