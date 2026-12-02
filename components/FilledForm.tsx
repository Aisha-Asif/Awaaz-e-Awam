"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { Button } from "@/components/Button";
import { canvasToPdfBytes, canvasToPngBlob, downloadBlob, printCanvas, renderFilledForm } from "@/lib/fill-form";
import type { FormTemplate } from "@/lib/types";
import { Ur } from "@/components/Ur";

type Props = {
  template: FormTemplate;
  answers: Record<string, string | null | undefined>;
  showBoxes?: boolean;
  filename?: string;
};

// The template's page image with the answers drawn into its boxes, plus PNG and
// PDF download. Callers pass real answers only (no skip sentinels).
export function FilledForm({ template, answers, showBoxes = false, filename = `${template.id}-filled` }: Props) {
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState<"png" | "pdf" | "print" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Callers often build a fresh answers object each render; key on content so
  // the canvas only redraws when an answer actually changes.
  const answersKey = JSON.stringify(answers);

  // Redraw whenever an answer changes; the latest render wins.
  useEffect(() => {
    let cancelled = false;
    renderFilledForm(template, JSON.parse(answersKey), { showBoxes })
      .then((canvas) => {
        const target = previewRef.current;
        if (cancelled || !target) return;
        target.width = canvas.width;
        target.height = canvas.height;
        target.getContext("2d")?.drawImage(canvas, 0, 0);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not draw the form."));
    return () => {
      cancelled = true;
    };
  }, [template, answersKey, showBoxes]);

  // Re-renders clean (no alignment boxes) and downloads the chosen format.
  const exportAs = async (kind: "png" | "pdf" | "print") => {
    setBusy(kind);
    setError(null);
    try {
      // Export is always clean: never ship the alignment boxes.
      const canvas = await renderFilledForm(template, answers);
      if (kind === "png") {
        downloadBlob(await canvasToPngBlob(canvas), `${filename}.png`);
      } else if (kind === "print") {
        await printCanvas(canvas, template.title);
      } else {
        const bytes = await canvasToPdfBytes(canvas);
        downloadBlob(new Blob([bytes], { type: "application/pdf" }), `${filename}.pdf`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="brand" loading={busy === "pdf"} onClick={() => exportAs("pdf")}>
          <FileText className="w-4 h-4" /> Save as PDF <Ur>پی ڈی ایف</Ur>
        </Button>
        <Button variant="secondary" loading={busy === "png"} onClick={() => exportAs("png")}>
          <Download className="w-4 h-4" /> Save as image <Ur>تصویر</Ur>
        </Button>
        <Button variant="secondary" loading={busy === "print"} onClick={() => exportAs("print")}>
          <Printer className="w-4 h-4" /> Print <Ur>پرنٹ</Ur>
        </Button>
      </div>
      <p className="text-xs text-text-muted font-body">
        The whole form is printed on one A4 page with your answers filled in. Only the form is printed, not this screen.
      </p>
      {error && (
        <p className="text-sm text-alert font-body" role="alert">
          {error}
        </p>
      )}
      <canvas
        ref={previewRef}
        className="w-full h-auto rounded-card border border-ink bg-white"
        aria-label="Preview of the filled form"
      />
    </div>
  );
}
