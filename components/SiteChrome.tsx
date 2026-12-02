// SiteChrome: the header, back link, footer and page frame shared by every page.
import Link from "next/link";
import { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Mic, ShieldAlert } from "lucide-react";
import { NavLinks } from "@/components/NavLinks";
import { DEMO_WARNING_EN } from "@/lib/privacy-copy";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="navbar">
        <Link href="/" className="wordmark" aria-label="Awaaz-e-Awam home">
          <span className="logo-mark" aria-hidden="true">
            <Mic className="w-5 h-5" />
          </span>
          <span className="lat">Awaaz-e-Awam</span>
          <span className="urd urdu" lang="ur">
            آواز عوام
          </span>
        </Link>
        <NavLinks />
        <div className="nav-end">
          <Link href="/privacy" className="demo-badge" title={DEMO_WARNING_EN}>
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              Demo<span className="demo-more">: fake data</span>
            </span>
          </Link>
          <Link href="/speak" className="nav-cta">
            Start speaking
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}

// A step back inside a flow (to the previous step), or a link to `href`.
export function BackLink({
  href = "/",
  onClick,
  children = "Home",
}: {
  href?: string;
  onClick?: () => void;
  children?: ReactNode;
}) {
  const content = (
    <>
      <ArrowLeft className="w-5 h-5" />
      {children}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="back-link">
      {content}
    </button>
  ) : (
    <Link href={href} className="back-link">
      {content}
    </Link>
  );
}

// The frame of every inner page: header, one left-aligned column, footer.
export function PageShell({ maxWidth, children }: { maxWidth: number; children: ReactNode }) {
  return (
    <div className="page-glow">
      <SiteHeader />
      <main className="section">
        <div className="wrap" style={{ maxWidth }}>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

const FOOTER_LINKS = [
  { href: "/speak", label: "Speak" },
  { href: "/scan", label: "Scan a form" },
  { href: "/forms", label: "All forms" },
  { href: "/privacy", label: "Privacy" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap foot-grid">
        <div>
          <p className="foot-brand">
            <span className="logo-mark" aria-hidden="true">
              <Mic className="w-4 h-4" />
            </span>
            <span>Awaaz-e-Awam</span>
            <span className="urdu" lang="ur">
              آواز عوام
            </span>
          </p>
          <p className="foot-line">Fill government forms by speaking Urdu.</p>
        </div>
        <nav aria-label="Footer" className="foot-links">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="wrap foot-legal">
        <span>
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          {DEMO_WARNING_EN}
        </span>
        <span>This app does not submit anything to NADRA or any office.</span>
        <span>© {new Date().getFullYear()} A²T. All rights reserved.</span>
      </div>
    </footer>
  );
}
