"use client";

// Fill demo page: hand-typed answers on a form's field list, drawn live onto the form preview. Pick any available form.
// Synthetic data only.
import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/Button";
import { PageShell } from "@/components/SiteChrome";
import { FilledForm } from "@/components/FilledForm";
import { TEMPLATES } from "@/lib/templates";
import type { FormField, FormTemplate } from "@/lib/types";
import { getFieldValidator } from "@/lib/validation";

// Synthetic data only: never real identity details.
const DEMO: Record<string, string> = {
  fullName: "Ali Raza",
  fatherName: "Ahmed Raza",
  motherName: "Fatima Bibi",
  gender: "Male",
  maritalStatus: "Single",
  dateOfBirth: "12/04/1998",
  districtOfBirth: "Lahore",
  religion: "Islam",
  presentAddress: "House 12, Street 4, Model Town",
  presentCity: "Lahore",
  presentTehsil: "Model Town",
  presentDistrict: "Lahore",
  permanentAddress: "House 12, Street 4, Model Town",
  permanentCity: "Lahore",
  permanentTehsil: "Model Town",
  permanentDistrict: "Lahore",
  attesterName: "Imran Khan",
  attesterOffice: "Union Council 5",
  attesterDesignation: "Chairman",
  attesterCnic: "3520112345671",
  attesterMobile: "03001234567",
};

// A made-up answer for any field, so every form can be previewed filled in. Never real identity details.
function demoValue(field: FormField): string {
  if (DEMO[field.id]) return DEMO[field.id];
  if (field.options?.length) return field.options[0];
  switch (field.type) {
    case "cnic":
      return "3520112345671";
    case "phone":
      return "03001234567";
    case "date":
      return "12/04/1998";
    case "number":
      return "28";
    case "address":
      return "House 12, Street 4, Model Town, Lahore";
    default:
      return /name|wakeel|witness/i.test(field.id) ? "Ali Raza" : "Lahore";
  }
}

const INPUT =
  "w-full min-h-[44px] rounded-card border border-line-strong bg-white px-3 py-2 text-text focus:outline-none focus:border-ink focus:ring-2 focus:ring-leaf/30";

function demoAnswers(template: FormTemplate): Record<string, string> {
  return Object.fromEntries(template.schema.fields.map((f) => [f.id, demoValue(f)]));
}

export default function FillPage() {
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showBoxes, setShowBoxes] = useState(false);

  const sections = useMemo(() => {
    const map = new Map<string, typeof template.schema.fields>();
    for (const f of template.schema.fields) {
      const key = f.section ?? "Fields";
      map.set(key, [...(map.get(key) ?? []), f]);
    }
    return Array.from(map.entries());
  }, [template]);

  // Inline per-input validation error for cnic/phone/date; null when valid or not a validated type.
  const fieldError = (type: string, value: string): string | null => {
    if (!value.trim() || !["cnic", "phone", "date"].includes(type)) return null;
    const r: { valid: boolean; error?: string } = getFieldValidator(type)(value);
    return r.valid ? null : (r.error ?? "Invalid value.");
  };

  // /fill?form=<id>&demo=1 opens that form pre-filled, handy for screenshots and demos.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const found = TEMPLATES.find((t) => t.id === params.get("form"));
    if (found) setTemplateId(found.id);
    if (params.get("demo") === "1") setAnswers(demoAnswers(found ?? TEMPLATES[0]));
  }, []);

  const switchForm = (id: string) => {
    setTemplateId(id);
    setAnswers({});
  };

  const set = (id: string, value: string) => setAnswers((a) => ({ ...a, [id]: value }));

  return (
    <PageShell maxWidth={1080}>
      <div className="section-head">
        <h2>{template.title}</h2>
        <p>Type answers on the left and watch them appear on the form. Use made-up details only.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] items-start">
        <div className="rounded-card border border-line-strong bg-paper-card">
          <div className="p-4 sm:p-5 border-b border-line">
            <label className="block text-sm font-semibold text-text">
              Form
              <select value={templateId} onChange={(e) => switchForm(e.target.value)} className={`mt-1 ${INPUT}`}>
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setAnswers(demoAnswers(template))}>
                Fill with sample data
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAnswers({})}>
                Clear
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowBoxes((s) => !s)} aria-pressed={showBoxes}>
                <Eye className="w-4 h-4" /> {showBoxes ? "Hide" : "Show"} boxes
              </Button>
            </div>
          </div>

          {sections.map(([name, fields]) => (
            <fieldset key={name} className="m-0 p-4 sm:p-5 border-0 border-b border-line last:border-b-0">
              <legend className="float-left w-full mb-3 font-bold text-text">{name}</legend>
              <div className="clear-both flex flex-col gap-3">
                {fields.map((f) => {
                  const value = answers[f.id] ?? "";
                  const err = fieldError(f.type, value);
                  return (
                    <label key={f.id} className="block">
                      <span className="text-sm text-text-muted">
                        {f.label}
                        {f.required && <span className="text-brand"> *</span>}
                      </span>
                      <input
                        value={value}
                        onChange={(e) => set(f.id, e.target.value)}
                        placeholder={f.type === "date" ? "DD/MM/YYYY" : undefined}
                        aria-invalid={!!err}
                        className={`mt-1 ${INPUT} ${err ? "border-alert" : ""}`}
                      />
                      {err && <span className="mt-1 block text-sm text-alert">{err}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="lg:sticky lg:top-4">
          <FilledForm template={template} answers={answers} showBoxes={showBoxes} />
        </div>
      </div>
    </PageShell>
  );
}
