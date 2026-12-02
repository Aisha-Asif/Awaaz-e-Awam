// Forms page: the list of forms the app can fill in. One ruled row per form: what it is, how many questions it asks,
// what the app leaves blank, and the two ways of filling it (answer questions one at a time, or speak naturally).
// Server-rendered: it only reads the template list.
import Link from "next/link";
import { FileText, MessageSquare, Mic, PenLine } from "lucide-react";
import { PageShell } from "@/components/SiteChrome";
import { TEMPLATES } from "@/lib/templates";
import { Ur } from "@/components/Ur";

export const metadata = { title: "Choose a form" };

export default function FormsPage() {
  return (
    <PageShell maxWidth={860}>
      <div className="section-head">
        <h2 className="font-urdu" dir="rtl" lang="ur">
          فارم چنیں
        </h2>
        <p>Pick a form. Answer its questions and get a filled copy to print or save.</p>
      </div>

      <ul className="m-0 list-none space-y-4 p-0">
        {TEMPLATES.map((t) => {
          const required = t.schema.fields.filter((f) => f.required).length;
          return (
            <li
              key={t.id}
              className="grid gap-5 rounded-card border border-line bg-paper-card p-6 shadow-soft transition-colors hover:border-brand/50 md:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand">
                <FileText className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-xl font-bold text-ink">{t.title}</h3>
                {t.description && <p className="mt-1 max-w-[60ch] text-text-muted font-body">{t.description}</p>}
                <p className="mt-3 flex flex-wrap gap-2 text-xs font-semibold font-body">
                  <span className="rounded-pill bg-brand-light px-2.5 py-1 text-brand-hover">
                    {t.schema.fields.length} questions
                  </span>
                  <span className="rounded-pill bg-mustard-light px-2.5 py-1 text-mustard-dark">
                    {required} required
                  </span>
                </p>
                {t.leaveBlank && t.leaveBlank.length > 0 && (
                  <p className="mt-3 flex max-w-[60ch] gap-2 text-sm text-text-muted font-body">
                    <PenLine className="w-4 h-4 mt-0.5 shrink-0 text-mustard-dark" />
                    <span>
                      <strong className="text-text">You complete by hand:</strong> {t.leaveBlank.join("; ")}.
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1 md:self-start">
                <Link href={`/scan?form=${t.id}`} className="btn btn-brand whitespace-nowrap">
                  <MessageSquare className="w-5 h-5" />
                  Answer questions <Ur>سوال جواب</Ur>
                </Link>
                <Link href={`/speak?form=${t.id}`} className="btn btn-plain whitespace-nowrap">
                  <Mic className="w-5 h-5" />
                  Speak all at once <Ur>ایک ساتھ بولیں</Ur>
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-6 max-w-[60ch] text-sm text-text-muted font-body">
        Forms change, so check the printout against the official form before using it.
      </p>
    </PageShell>
  );
}
