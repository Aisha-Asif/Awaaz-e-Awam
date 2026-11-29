// Privacy page: the privacy policy, laid out like a formal policy page (sticky contents on the left, one long readable
// column on the right). Server-rendered. Every statement here is backed by PRIVACY.md, which stays the source of truth.
import { ReactNode } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { PrivacyToc } from "@/components/PrivacyToc";
import { DEMO_WARNING_EN, DEMO_WARNING_UR } from "@/lib/privacy-copy";

export const metadata = { title: "Privacy Policy" };

const LAST_UPDATED = "29 November 2026";

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <p>
          Awaaz-e-Awam only works with the information you give it while you fill a form. There are no accounts, and we
          do not ask for your name, email or phone number to use the app.
        </p>
        <p>Depending on how you use the app, this can include:</p>
        <ul>
          <li>
            <strong>Your voice.</strong> When you press the microphone, a recording of what you say.
          </li>
          <li>
            <strong>A photo of a form.</strong> When you use Scan, the picture you take or choose.
          </li>
          <li>
            <strong>Your answers.</strong> The text of your answers, whether spoken or typed.
          </li>
          <li>
            <strong>Numbers you type.</strong> CNIC numbers, phone numbers and dates, which are always typed and never
            spoken.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use-information",
    title: "How we use information",
    body: (
      <>
        <p>We use your information for one purpose: to fill in the form you are working on. Specifically, to:</p>
        <ul>
          <li>turn your spoken answers into text;</li>
          <li>read the fields on a form you photographed;</li>
          <li>work out which answer belongs in which box;</li>
          <li>draw your answers onto the form so you can save or print it.</li>
        </ul>
        <p>
          One person fills one form. Your answers are not kept afterwards and are not reused for anyone else&apos;s
          form.
        </p>
      </>
    ),
  },
  {
    id: "information-that-leaves-your-device",
    title: "Information that leaves your device",
    body: (
      <>
        <p>
          When you use Speak or Scan, your recording or photo, and the text taken from it, is sent to an AI service that
          runs on our server. That service builds the form for you. The app does not store the recording or the photo.
        </p>
        <p>
          If you scan a form, a list of the forms you scanned is saved in your own browser so you can open them again.
          It is not sent to us, and you can clear it by clearing your browser&apos;s site data.
        </p>
      </>
    ),
  },
  {
    id: "numbers-you-type",
    title: "CNIC, phone numbers and dates",
    body: (
      <>
        <p>
          Your CNIC, phone number and dates are always <strong>typed, never spoken</strong>. For these questions the app
          shows a typing box with no microphone, and checks what you type as you go.
        </p>
        <p>
          These numbers are checked by the app&apos;s own code and are <strong>not sent to any AI service</strong>. If
          something that looks like a CNIC or phone number appears in a spoken answer, it is removed from the text
          before that text reaches the AI.
        </p>
        <p>
          Choice questions, such as gender, marital status or yes/no, are also matched by the app&apos;s own code rather
          than by an AI service.
        </p>
      </>
    ),
  },
  {
    id: "your-filled-form",
    title: "Your filled form",
    body: (
      <>
        <p>
          The finished form is drawn in your browser, and you save or print it from there. It is{" "}
          <strong>not uploaded</strong>, and nothing is stored on our server.
        </p>
        <p>
          Signatures, thumb impressions, stamps, notary areas and &ldquo;for office use&rdquo; boxes are never filled
          in. The app lists them on screen so you know to complete them by hand.
        </p>
        <p>
          Awaaz-e-Awam does not submit anything to NADRA or to any other office. You decide what to do with the form.
        </p>
      </>
    ),
  },
  {
    id: "service-providers",
    title: "Service providers",
    body: (
      <>
        <p>We use the following AI services to understand speech and read forms:</p>
        <ul>
          <li>
            <strong>Google Gemini</strong> is used in demo mode. On its free tier, content may be used by Google to
            improve its products and may be reviewed by people. Its terms do not allow personal information to be
            submitted, which is why demo mode is for made-up details only.
          </li>
          <li>
            <strong>Groq</strong> is the only service allowed for real citizen data. It does not train on data unless
            permitted, offers zero data retention, and keeps logs for about 30 days.
          </li>
          <li>
            <strong>DeepSeek</strong> may be used for text in demo mode only.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "demo-and-sensitive-modes",
    title: "Demo mode and sensitive mode",
    body: (
      <>
        <p>The app runs in one of two modes:</p>
        <ul>
          <li>
            <strong>Demo mode</strong> (the default) is for sample or made-up details only. Text and images may be sent
            to Gemini or DeepSeek. Please do not enter real CNIC, phone or identity information.
          </li>
          <li>
            <strong>Sensitive mode</strong> is for real citizen data. It refuses to send anything to Gemini or DeepSeek
            and only allows services approved for personal data. If no approved service is available, it does not send
            the data at all.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "keeping-information-secure",
    title: "Keeping your information secure",
    body: (
      <>
        <p>
          The keys that connect the app to AI services are kept on the server only. They are never sent to your browser
          and are never stored in the app&apos;s code repository.
        </p>
        <p>
          Before Speak or Scan collect anything, the app shows a notice explaining what will be sent and linking to this
          page.
        </p>
      </>
    ),
  },
  {
    id: "data-retention",
    title: "How long we keep information",
    body: (
      <p>
        We do not keep your recordings, photos, answers or filled forms on our server. The only thing kept is the list
        of scanned forms in your own browser, described above. Our AI service providers may keep logs for a limited time
        under their own terms.
      </p>
    ),
  },
  {
    id: "your-choices",
    title: "Your choices",
    body: (
      <ul>
        <li>You can type any answer instead of speaking it.</li>
        <li>You can skip optional questions.</li>
        <li>You can use a ready-made form instead of uploading a photo.</li>
        <li>You can clear your browser&apos;s site data to remove the list of forms you scanned.</li>
      </ul>
    ),
  },
  {
    id: "known-limitations",
    title: "Known limitations",
    body: (
      <>
        <p>We want to be open about what is not finished yet:</p>
        <ul>
          <li>
            Spoken answers are currently turned into text by Gemini, and the mode check does not yet cover speech. Do
            not speak real personal details until this is fixed.
          </li>
          <li>Sensitive mode has no approved AI service yet, so it currently refuses every AI request.</li>
        </ul>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this page when the way the app handles information changes, for example when new channels such as
        WhatsApp are added. The date at the top of the page shows when it was last changed.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        Awaaz-e-Awam is built by A²T. If you have a question about this policy or how your information is handled,
        please contact the A²T team.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="page-glow">
      <SiteHeader />

      <header className="policy-hero">
        <div className="wrap">
          <p className="eyebrow">Privacy &amp; Terms</p>
          <h1>Awaaz-e-Awam Privacy Policy</h1>
          <p className="policy-updated">Last updated {LAST_UPDATED}</p>
        </div>
      </header>

      <main className="wrap policy-layout">
        <PrivacyToc items={SECTIONS.map(({ id, title }) => ({ id, title }))} />

        <article className="policy">
          <section id="introduction" className="policy-intro">
            <p className="policy-lead">
              Awaaz-e-Awam helps you fill government forms by speaking Urdu. When you use it, you trust us with your
              information. This Privacy Policy explains what information the app uses, why, and what you can do about
              it.
            </p>
            <div className="policy-callout" role="note">
              <span className="policy-callout-icon">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <p className="font-semibold text-text">{DEMO_WARNING_EN}</p>
                <p className="font-urdu text-lg mt-1" dir="rtl" lang="ur">
                  {DEMO_WARNING_UR}
                </p>
              </div>
            </div>
          </section>

          {SECTIONS.map(({ id, title, body }) => (
            <section key={id} id={id} className="policy-section">
              <h2>{title}</h2>
              {body}
            </section>
          ))}

          <p className="policy-foot">
            Want to start? <Link href="/speak">Fill a form by speaking</Link> or{" "}
            <Link href="/forms">choose a ready-made form</Link>.
          </p>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
