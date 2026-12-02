// ConsentNotice: the data-use notice for Speak and Scan, kept to one short line at the bottom of the page so it does
// not push the main action down. PRIVACY.md promises this notice is shown before any data is collected.
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const ConsentNotice = () => (
  <p role="note" className="mt-6 flex items-start justify-center gap-2 text-center text-sm text-text-muted font-body">
    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
    <span>
      Your voice and photo are sent to an AI service to fill the form. Use made-up details in this demo.{" "}
      <Link href="/privacy" className="font-semibold text-brand-hover underline underline-offset-4 hover:text-brand">
        Privacy
      </Link>
    </span>
  </p>
);

ConsentNotice.displayName = "ConsentNotice";
