"use client";

// NavLinks: the site's main destinations, with the current page marked. Icons come first so the links work for
// someone who reads very little.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, FileText, Mic, ShieldCheck } from "lucide-react";

const LINKS = [
  { href: "/speak", label: "Speak", ur: "بولیں", icon: Mic },
  { href: "/scan", label: "Scan", ur: "تصویر", icon: Camera },
  { href: "/forms", label: "Forms", ur: "فارم", icon: FileText },
  { href: "/privacy", label: "Privacy", ur: "رازداری", icon: ShieldCheck },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="site-nav">
      {LINKS.map(({ href, label, ur, icon: Icon }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} className="nav-link" aria-current={current ? "page" : undefined}>
            <Icon className="nav-icon w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            {label}
            <span className="nav-ur font-urdu" lang="ur">
              {ur}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
