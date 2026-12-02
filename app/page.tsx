// Home: hero with the two things a person can do (speak, scan) beside a form sheet that fills itself once on load,
// then how it works, the privacy promises, the forms, and a closing call to action.
// Icons and Urdu come first so the page works for someone who reads very little.
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Keyboard,
  MessageCircleQuestion,
  Mic,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { TTSButton } from "@/components/TTS";
import { TEMPLATES } from "@/lib/templates";
import { Ur } from "@/components/Ur";

const HELP_UR = "بولنے کے لیے ہرے بٹن دبائیں۔ فارم کی تصویر لینے کے لیے دوسرا بٹن دبائیں۔";
const HELP_ROMAN = "Bolne ke liye hare button dabaein. Form ki tasveer lene ke liye doosra button dabaein.";

const STEPS = [
  { icon: Mic, ur: "بولیں", en: "Speak" },
  { icon: MessageCircleQuestion, ur: "جواب دیں", en: "Answer one question at a time" },
  { icon: CheckCircle2, ur: "فارم تیار", en: "Your form is ready" },
];

// What the app promises about your data. Each line is a fact from the privacy page, not marketing.
const PROMISES = [
  {
    title: "Numbers are typed, never spoken",
    body: "Your CNIC, phone number and dates are checked on your phone and never sent to an AI.",
  },
  {
    title: "Nothing is kept on a server",
    body: "Your recording and photo are not stored. The filled form is made in your browser.",
  },
  {
    title: "You sign it yourself",
    body: "Signatures, thumb impressions and office boxes are left blank for you to complete by hand.",
  },
];

const EXAMPLE_ROWS = [
  ["Name", "Fatima Bibi"],
  ["Father", "Muhammad Aslam"],
  ["City", "Lahore"],
];

const HERO_CHECKS = ["No reading or writing needed", "Works on any phone", "Free to use"];

export default function HomePage() {
  return (
    <>
      <div className="hero-bg">
        <SiteHeader />

        <section className="home">
          <div className="wrap home-grid">
            <div>
              <p className="eyebrow">
                <span className="dot" aria-hidden="true" />
                Urdu voice form assistant
              </p>
              <p className="home-urdu urdu" lang="ur">
                بولیں، فارم خود بھر جائے گا
              </p>
              <h1>
                Talk to the form.
                <br />
                It <span className="hl">fills itself.</span>
              </h1>
              <p className="home-sub">
                Speak in Urdu. Awaaz-e-Awam asks one question at a time and fills the form for you.
              </p>

              <div className="actions">
                <Link href="/speak" className="action speak">
                  <span className="action-icon">
                    <Mic className="w-7 h-7" />
                  </span>
                  <span className="action-text">
                    <span className="action-ur urdu" lang="ur">
                      بولیں
                    </span>
                    <span className="action-en">Speak</span>
                  </span>
                  <ArrowRight className="action-arrow w-5 h-5" aria-hidden="true" />
                </Link>
                <Link href="/scan" className="action scan">
                  <span className="action-icon">
                    <Camera className="w-7 h-7" />
                  </span>
                  <span className="action-text">
                    <span className="action-ur urdu" lang="ur">
                      تصویر لیں
                    </span>
                    <span className="action-en">Scan a form</span>
                  </span>
                  <ArrowRight className="action-arrow w-5 h-5" aria-hidden="true" />
                </Link>
              </div>

              <ul className="hero-checks">
                {HERO_CHECKS.map((c) => (
                  <li key={c}>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>

              <div className="home-links">
                <Link href="/forms" className="forms-link">
                  <span className="forms-icon" aria-hidden="true">
                    <FileText className="w-5 h-5" />
                  </span>
                  <span>
                    Choose a form /{" "}
                    <span className="urdu" lang="ur">
                      فارم چنیں
                    </span>
                  </span>
                </Link>
                <TTSButton text={HELP_UR} fallbackText={HELP_ROMAN} size="lg" />
              </div>
            </div>

            <div className="sheet-stage" aria-hidden="true">
              <div className="sheet">
                <div className="sheet-top">
                  <i />
                  <i />
                  <i />
                  <span>Birth registration form</span>
                </div>
                <div className="sheet-heard">
                  <div className="sheet-who">
                    <span>
                      <Mic className="w-4 h-4" />
                      You speak
                    </span>
                    <span className="wave">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <p className="urdu" lang="ur">
                    میرا نام فاطمہ بی بی ہے، والد کا نام محمد اسلم ہے، میں لاہور میں رہتی ہوں۔
                  </p>
                </div>
                <dl className="sheet-fields">
                  {EXAMPLE_ROWS.map(([label, value], i) => (
                    <div key={label} className="sheet-row" style={{ "--i": i } as React.CSSProperties}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                      <CheckCircle2 className="tick w-5 h-5" />
                    </div>
                  ))}
                </dl>
              </div>
              <div className="float-chip chip-a">
                <span className="chip-icon">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span>
                  <strong>3 fields</strong>
                  <small>filled by voice</small>
                </span>
              </div>
              <div className="float-chip chip-b">
                <span className="chip-icon mustard">
                  <Keyboard className="w-4 h-4" />
                </span>
                <span>
                  <strong>CNIC typed</strong>
                  <small>never spoken</small>
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section className="band" aria-labelledby="how">
          <div className="wrap">
            <div className="band-head">
              <p className="eyebrow">How it works</p>
              <h2 id="how">
                Three steps to a <span className="hl">filled form</span>
              </h2>
            </div>
            <ol className="steps">
              {STEPS.map(({ icon: Icon, ur, en }, i) => (
                <li key={en} className="step">
                  <span className="step-icon">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className="step-num">0{i + 1}</span>
                  <span>
                    <span className="step-ur urdu block" lang="ur">
                      {ur}
                    </span>
                    <span className="step-en block">{en}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="band" aria-labelledby="promises">
          <div className="wrap">
            <div className="band-head">
              <p className="eyebrow">Privacy first</p>
              <h2 id="promises">
                What we <span className="hl">promise</span>
              </h2>
              <p className="lead">How your details are handled.</p>
            </div>
            <ul className="promise-list">
              {PROMISES.map(({ title, body }) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </li>
              ))}
            </ul>
            <p className="band-foot">
              <Link href="/privacy" className="more-link">
                Read the privacy details <Ur>رازداری کی تفصیل</Ur>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </p>
          </div>
        </section>

        <section className="band" aria-labelledby="forms">
          <div className="wrap">
            <div className="band-head">
              <p className="eyebrow">Ready-made forms</p>
              <h2 id="forms">
                Forms you can <span className="hl">fill</span>
              </h2>
              <p className="lead">Answer the questions and get a filled copy to print or save.</p>
            </div>
            <ul className="form-list">
              {TEMPLATES.map((t) => (
                <li key={t.id}>
                  <Link href={`/scan?form=${t.id}`}>
                    <span className="form-icon">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="form-title">{t.title}</span>
                    <small>
                      {t.schema.fields.length} questions
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="band-foot">
              <Link href="/forms" className="more-link">
                See what each form needs <Ur>فارم کی تفصیل</Ur>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </p>
          </div>
        </section>

        <section className="wrap">
          <div className="cta-band">
            <p className="urdu" lang="ur">
              آپ کی آواز، آپ کا فارم
            </p>
            <h2>
              Your voice. <span className="hl-mustard">Your form.</span>
            </h2>
            <p className="cta-sub">Start speaking in Urdu and get a filled form to print or save.</p>
            <Link href="/speak" className="btn btn-mustard">
              Start speaking <Ur>بولنا شروع کریں</Ur>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
