// Speak: route metadata only (the page itself is a client component, which cannot export metadata).
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Speak your details" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
