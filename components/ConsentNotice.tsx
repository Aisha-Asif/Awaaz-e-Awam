"use client";

// ConsentNotice: lightweight, dismissible data-use notice shown before Speak/Scan collect
// data. Copy + placement only — the surface is restyled in WS4 (UI/UX).
import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, X } from "lucide-react";
import { DEMO_WARNING_EN, DEMO_WARNING_UR } from "@/lib/privacy-copy";

export const ConsentNotice = () => {
  // ponytail: session-only dismissal; no persistence until real consent accounting exists.
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div
      role="note"
      className="mb-6 p-4 rounded-card bg-mustard-light border border-mustard/40 border-l-4 border-l-mustard flex items-start gap-3 text-sm"
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mustard text-ink">
        <ShieldAlert className="w-4 h-4" />
      </span>
      <div className="flex-1 text-text font-body pt-1">
        <p>
          Your voice and answers are sent to an AI provider to build the form. {DEMO_WARNING_EN}{" "}
          <Link href="/privacy" className="underline text-brand-hover font-bold hover:text-brand">
            Privacy
          </Link>
        </p>
        <p className="font-urdu text-lg mt-1" dir="rtl">
          {DEMO_WARNING_UR}
        </p>
      </div>
      <button
        type="button"
        aria-label="Dismiss notice"
        onClick={() => setDismissed(true)}
        className="text-text-muted hover:text-text shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

ConsentNotice.displayName = "ConsentNotice";
