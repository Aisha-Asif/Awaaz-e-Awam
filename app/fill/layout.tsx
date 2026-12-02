// Fill: route metadata only (the page itself is a client component, which cannot export metadata).
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Type into a form" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
