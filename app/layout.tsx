// Root layout: site metadata, fonts preconnect, and the base <html>/<body>.
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Awaaz-e-Awam: fill forms by speaking Urdu", template: "%s · Awaaz-e-Awam" },
  description: "Speak in Urdu and Awaaz-e-Awam fills government forms for you, ready to print or save.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
