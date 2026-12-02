<div align="center">

<br/>

<!-- Logo / Wordmark -->
<h1>
  <span>Awaaz-e-Awam</span>
  &nbsp;·&nbsp;
  <span>آواز عوام</span>
</h1>

**Multi-Dialect Urdu Voice-to-Form Assistant**

_Your voice. Your forms._

<br/>

[![Next.js](https://img.shields.io/badge/Next.js_14-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev/)
[![CI](https://img.shields.io/github/actions/workflow/status/Aisha-Asif/Awaaz-e-Awam/ci.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI)](https://github.com/Aisha-Asif/Awaaz-e-Awam/actions/workflows/ci.yml)

<br/>

> Built for the **Bano Qabil Hackathon** — an initiative to make technology accessible to every Pakistani citizen, in their own language.

<br/>

---

</div>

## The Problem

Government and institutional forms in Pakistan are written in a vocabulary that most citizens do not use in everyday conversation.

A form says **"Father's Name"**. A citizen says **"mere abu ka naam Ahmed hai."**

That single mismatch — repeated across dozens of fields, across millions of citizens — locks out people who are perfectly capable of providing the information, but not fluent in the bureaucratic dialect required to fill the box.

Low-literacy citizens, elderly Pakistanis, rural communities, and anyone navigating a form in a second language face this wall every day. There is no system that meets them where they are — **speaking naturally, in Urdu, the way they actually talk.**

Awaaz-e-Awam is that system.

---

## The Solution

> _"Show me the form. Just talk to it."_

Awaaz-e-Awam turns any government form into a plain Urdu conversation. You do not need to understand the structure of the form, the vocabulary it uses, or even how to read it. You speak — and the form fills itself.

The application offers **two complete user flows:**

### 🎙 Mode A — Speak Naturally

Say everything at once, in a single natural utterance. The AI listens, understands your Urdu (or Roman Urdu, or a mix of both), maps your words to the correct form fields, and asks a single plain question for anything it did not catch.

```
"Mera naam Ali Raza hai. Mere walid ka naam Ahmed Raza hai. Main Lahore mein rehta hoon."

→  Full Name:    Ali Raza
→  Father's Name: Ahmed Raza
→  City:          Lahore
→  CNIC:          [will ask next]
```

### 📷 Mode B — Scan a Form

Photograph any paper form using your camera or upload an image. The AI reads the form, identifies every field, and then **interviews you** — one plain Urdu question at a time — until every required field is filled. It then shows you exactly where to write each answer on the physical paper.

```
📷  Upload form image
→   AI detects: Full Name, Father's Name, CNIC, DOB, Phone, City...
→   "Aap ka poora naam kya hai?"
→   User speaks → answer extracted, validated, confirmed
→   Next field → repeat
→   ✅  All fields complete. Copy answers. Write on form.
```

---

## Features

| Feature                               | Description                                                                                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 🎙 **Browser Audio Recording**         | Live recording via `MediaRecorder` API with automatic audio-upload fallback if microphone permission is denied                           |
| 📷 **Form Image Scanning**            | Camera capture or file upload; Gemini Vision reads any printed form and returns a typed field schema                                     |
| 🗣️ **Multi-Dialect Urdu NLU**         | Understands standard Urdu, Roman Urdu, and Urdu-English code-switching — the way Pakistanis actually speak                               |
| 🤖 **AI-Powered Urdu Interview**      | Asks one plain Urdu question per missing field — never a wall of ten blanks at once                                                      |
| ✅ **Smart Deterministic Validation** | CNIC (13-digit normalization), Pakistani phone formats, and date parsing are handled by application code — not guessed by an LLM         |
| 🔁 **Sensitive Field Confirmation**   | CNIC, phone number, and date of birth are always read back to the user before being accepted                                             |
| 🗺️ **Physical Form Guidance**         | Validated answers are displayed beside the original scanned form image so the user knows exactly where to write                          |
| 📋 **Copy & JSON Export**             | One-tap copy of all answers as plain text, or the raw structured JSON for downstream use                                                 |
| 🔊 **Text-to-Speech**                 | Questions and answers are read aloud in-browser via the Web Speech `SpeechSynthesis` API with Urdu voice detection and graceful fallback |
| 🔒 **Server-side API Security**       | Gemini API key lives only in server-side Next.js routes — never exposed to the browser                                                   |

---

## Technology Stack

```
┌─────────────────────────────────────────────┐
│                   Frontend                  │
│      Next.js 14 · React · TypeScript        │
│      Tailwind CSS · Custom CSS Variables    │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│              Next.js API Routes             │
│  /api/scan-form      /api/process-speech    │
│  /api/process-answer /api/next-question     │
│  /api/transcribe                             │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│              AI Services  (lib/)            │
│   Form Vision Agent · Answer Extraction     │
│   Agent · Interview Logic · Validation      │
│   Zod Schemas · Custom CNIC/Phone/Date      │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│              Google Gemini API              │
│   Vision (form reading) · Language (NLU)   │
│   Speech-to-Text (audio transcription)      │
└─────────────────────────────────────────────┘
```

### Agent Architecture

The AI layer is split into two cleanly separated, independently testable agents:

**Form Vision Agent** — receives a form image, returns a typed `FormSchema` with field labels, IDs, types, required flags, and generated Urdu questions.

**Answer Extraction Agent** — receives a target field and a user transcript, returns a structured, validated answer with a `needsConfirmation` flag for sensitive fields.

Interview sequencing — which field to ask next, when the form is complete — is handled by **deterministic application logic**, not by an LLM. This keeps the flow predictable, fast, and testable.

---

## Project Structure

```
awaaz-e-awam/
├── app/
│   ├── api/
│   │   ├── next-question/     # Deterministic interview sequencing
│   │   ├── process-answer/    # Answer extraction via Gemini
│   │   ├── process-speech/    # Full utterance → structured fields
│   │   ├── scan-form/         # Form image → FormSchema
│   │   └── transcribe/        # Audio blob → transcript
│   ├── scan/                  # Scan Mode page
│   ├── speak/                 # Speak Mode page
│   ├── globals.css            # Design tokens & global styles
│   └── layout.tsx
│
├── components/
│   ├── AudioRecorder.tsx        # MediaRecorder + upload fallback UI
│   ├── Button.tsx               # Reusable button variants
│   ├── Card.tsx                 # Reusable card primitives
│   ├── ConfirmationDialog.tsx   # Sensitive-field confirmation modal
│   ├── ImageCapture.tsx         # Camera + file upload for form scanning
│   ├── Progress.tsx             # Interview progress indicator
│   ├── TTS.tsx                  # Browser SpeechSynthesis utilities/UI
│   ├── WaveformVisualizer.tsx   # Live recording waveform animation
│   └── useSpeechRecognition.ts  # On-device Web Speech recognition hook
│
└── lib/
    ├── ai.ts                  # AI provider router (Gemini/DeepSeek)
    ├── api.ts                 # Frontend API client helpers
    ├── deepseek.ts            # DeepSeek text/vision client
    ├── gemini.ts              # Gemini text/vision client
    ├── gemini-shared.ts       # Shared Gemini retry/error helpers
    ├── gemini-stt.ts          # Gemini speech-to-text client
    ├── mock-data.ts           # Demo schema + mock API responses
    ├── prompts.ts             # Prompt templates
    ├── schemas.ts             # Zod request/response sanitizers
    ├── types.ts               # Shared TypeScript types
    └── validation.ts          # Deterministic field validators
```

---

## API Contract

The frontend and backend communicate through a strict, documented API contract. Every endpoint accepts and returns typed JSON — the frontend never calls Gemini directly.

| Endpoint              | Method | Purpose                                                                 |
| --------------------- | ------ | ----------------------------------------------------------------------- |
| `/api/scan-form`      | `POST` | Image → `FormSchema` (field list with Urdu questions)                   |
| `/api/process-speech` | `POST` | Audio → transcript + extracted fields + missing field list              |
| `/api/process-answer` | `POST` | Transcript → structured answer for a specific field                     |
| `/api/next-question`  | `POST` | Current answers → next unanswered field (required first, then optional) |
| `/api/transcribe`     | `POST` | Audio blob → transcript string                                          |

`/api/generate-question` is documented in `API_CONTRACT.md` as an optional endpoint and is not implemented in this repository.

---

## Data Schema

The core citizen form schema supported out of the box:

```typescript
type CitizenForm = {
  fullName: string | null; // required
  fatherName: string | null; // required
  cnic: string | null; // required — validated to 13 digits
  dateOfBirth: string | null; // required — normalized to YYYY-MM-DD
  phone: string | null; // required — normalized Pakistani format
  city: string | null; // required
  gender: string | null; // optional
  address: string | null; // optional
  district: string | null; // optional
};
```

CNIC normalization supports `35202-1234567-1` and `3520212345671`. Phone validation accepts `03001234567` and `923001234567`, normalizing to `03XXXXXXXXX`.

---

## Forms

The app fills in ready-made forms. Open `/forms` for the list, or start from `/scan?form=<id>` (answer questions one at a
time) or `/speak?form=<id>` (describe the form out loud first).

| Form                                         | Source file (in `forms/`)                          | Notes                                                                                 |
| -------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| NADRA Attester Form, Smart ID                | `public/templates/nadra-attester-smartid.png`      | Original form. An applicant section and an attester section.                          |
| Birth Registration Application               | `birth registration certificate.jpeg`              | Enlarged from a 484 x 633 JPEG. Writes the English side; the Urdu blanks stay empty.  |
| Citizen Confirmation Undertaking (Notarized) | `citizen confirmation.jpeg`                        | Enlarged from a 625 x 788 JPEG. A sworn statement: it must be signed before a notary. |
| Computerized Nikah Registration Application  | `NADRA-Marriage-Registration-Certificate-Form.pdf` | A one-page scan. Every detail is written in both the English and the Urdu block.      |

The two guides in `forms/` (`Birth_Death_Public_Guide_Punjab.pdf`, `digital_ID_Citizen_Guide.pdf`) are reading material,
and the sample family registration certificates are documents NADRA _issues_, so none of these are fillable forms.

**How a form is filled**

- One person fills in one form. There are no accounts, so nothing is carried from one form to the next: a new form means
  new answers.
- Questions are asked one at a time, in Urdu, with a large Listen button that reads the question aloud when tapped
  (many users cannot read). Nothing plays on its own. The clearest voice the device has is used (natural / online voices first).
  If the device has no Urdu voice, the Roman Urdu version of the question is read with an English voice instead; if
  nothing can be read, the button says so. Choice questions also read their options out ("... مرد، یا عورت"). Your own
  answers are read back only by a voice that runs on the device, never by an online voice (those send the text to
  Google or Microsoft). Names and addresses can be spoken or typed.
- A rejected answer or a failed step opens a popup with a short Urdu message and a Listen button, instead of a line at the
  bottom of the page.
- **CNIC, phone numbers and dates are typed only.** They are checked by the app's own code, read back for confirmation,
  and never spoken, transcribed or sent to an AI.
- Choices (gender, marital status, yes/no, place of birth) are buttons, and can also be said or typed.
- At the end the whole form, with the answers written in, can be downloaded as PNG or PDF (one A4 page) or printed.

**Left blank on purpose.** Signatures, thumb impressions, stamps, notary areas, dates of signing and the "for office use"
boxes are never filled in. They are listed in the app (before filling and on the result screen) so the person completes
them by hand. Nothing about them is written on the form.

> **This app does not submit anything to NADRA or to any office.** It prepares a filled copy to print or save. Forms
> change, so check the printout against the official form before using it.

### Adding a new form

1. Put a clear image of the blank form in `public/templates/` (PNG; about 1200 px wide or more prints well).
2. Write `lib/templates/<id>.json`: the title, description, notes, a `leaveBlank` list, and one entry per field (id,
   English and Urdu label, type, required, section, options, and the Urdu question). See an existing file for the shape.
3. Run `npm run dev` and open `/calibrate`. Pick the image, paste the field list, choose Area / + Mirror / Tick for each
   field and drag on the image. Copy the exported boxes into the template file. (Use "+ Mirror" when a detail is printed in
   two places, and a Tick box per option for tick-box choices.)
4. Register the file in `lib/templates/index.ts`.
5. Check it at `/fill?form=<id>&demo=1` (use "Show boxes"), then run `npm test`. The template tests fail if a box
   overlaps another, leaves the page, or the image size does not match the template.

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Google AI Studio](https://aistudio.google.com/) API key (free tier)

### Installation

```bash
# Clone the repository
git clone https://github.com/Aisha-Asif/Awaaz-e-Awam.git
cd Awaaz-e-Awam

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Add your Gemini API key to .env.local:
# GEMINI_API_KEY=your_key_here
# No key yet? Put AI_MODE=mock in .env.local: the whole app then works offline with simple built-in extraction.
# Restart `npm run dev` after changing .env.local.

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Security note:** Never use `NEXT_PUBLIC_GEMINI_API_KEY`. The API key must only exist server-side. The `.env*` pattern is in `.gitignore` — do not commit it.

### Testing

```bash
npm test                  # vitest unit suites (tests/)
node tests/test-apis.mjs  # server-backed e2e (needs `npm run dev` with AI_MODE=mock)
```

CI runs `typecheck` → `lint` → `format:check` → `test` on every push and pull request.

---

## Demo

### Demo A — Scan Mode

1. Open the app and select **Scan a Form**
2. Upload or photograph a form (use the included demo citizen form)
3. Watch Gemini identify all 9 fields automatically
4. Answer each question by speaking in Urdu — _"Mera naam Ali Raza hai"_
5. Confirm your CNIC when read back
6. See all answers laid out beside the original form, ready to copy

### Demo B — Speak Mode

1. Select **Speak Naturally**
2. Record a single utterance: _"Mera naam Ali Raza hai, mere walid ka naam Ahmed Raza hai, main Lahore mein rehta hoon"_
3. Watch the AI extract three fields simultaneously
4. Answer the remaining fields (CNIC, phone, DOB) one question at a time
5. Copy the completed form or export as JSON

---

## Design System

The visual design is white and green, with mustard as a small accent that pops. The colours are defined once, in
`tailwind.config.js`; the lighter and darker tints there are derived from these.

| Token     | Value     | Role                                                             |
| --------- | --------- | ---------------------------------------------------------------- |
| `paper`   | `#F5F9F6` | Near-white page ground; cards and the form are pure white        |
| `ink`     | `#0E2A1C` | Deep green-black — headings and body text                        |
| `brand`   | `#1B7A47` | Green — the main action on every screen (mic, save), links       |
| `leaf`    | `#2E9C5E` | Lighter green — success ticks, progress                          |
| `mustard` | `#E3A82B` | Mustard — accent: badges, highlights, warnings, one CTA per page |
| `alert`   | `#B42318` | Red — errors and recording                                       |

The interface is built for people who read very little: every screen has one main action, shown as a large icon button
with an Urdu label; questions can be read aloud with the Listen button; and buttons are at least 44px tall.

Typography pairs **Lora** (serif, headings) with **Work Sans** (sans-serif, body) and **Noto Nastaliq Urdu** for Urdu script — ensuring the language of the product matches the language of its users.

---

## Validation Rules

All validation is deterministic application code — no LLM is asked to guess whether an identifier has the correct format.

**CNIC** — accepts `XXXXX-XXXXXXX-X` and 13-digit raw. Normalized to 13 digits internally. Requires confirmation before acceptance.

**Phone** — accepts `03XXXXXXXXX` and `92XXXXXXXXXX`. Normalized to `03XXXXXXXXX`. Requires confirmation.

**Date of Birth** — accepts day-first numeric input (`DD/MM/YYYY`, `DD-MM-YYYY`, `DD MM YYYY`) and normalizes to `YYYY-MM-DD`. Requires confirmation.

**Unknown answers** are never guessed — the field is set to `null` and the question is re-asked.

---

## Privacy

> This application is a demonstration. Please do not enter real CNIC numbers, phone numbers, or other personal identity information.

During the build phase:

- No audio is persisted to disk by default
- No user accounts or session storage are created
- No real government APIs are called
- Synthetic demo data is used throughout

Typed-only CNIC, phone and date fields never leave the device through speech or an AI call, and the filled form is
drawn in the browser and never uploaded.

See [PRIVACY.md](./PRIVACY.md) for the full data-handling policy. The app enforces the compliance
boundary via `DATA_PATH` (`demo` vs `sensitive`) — the sensitive path fails closed and never routes
real data to Gemini/DeepSeek. The in-app page is at `/privacy`.

---

## What's Next

The MVP demonstrates the core idea. Here is where it goes next:

**Near-term**

- Pre-loaded schemas for NADRA, FBR, and BISP forms — no scan required
- Sindhi and Punjabi language support
- Offline PWA mode for 2G/no-connectivity environments

**Mid-term**

- Reliable bounding-box field highlighting on scanned form images
- WhatsApp / SMS interface — deliver the interview through channels Pakistanis already use daily
- Session history so users can return to a partially completed form

**Long-term**

- Direct e-submission to government e-portals on the user's behalf
- Fine-tuned language model on regional Pakistani dialects
- Full accessibility layer — screen-reader optimised flow and braille-compatible output

---

## Contributors

Built during the **Bano Qabil Hackathon** build phase by:

<br/>

<table align="center">
  <tr>
    <td align="center">
      <b>Taha Nauman</b><br/>
      <sub>AI/Backend · Gemini Integration · API Design · Validation</sub>
    </td>
    <td align="center">
      <b>Afaf Shahid</b><br/>
      <sub>Frontend · UI/UX · Component Architecture · Voice I/O</sub>
    </td>
    <td align="center">
      <b>Aisha Asif</b><br/>
      <sub>Full-Stack · Interview Logic · Integration · Testing</sub>
    </td>
  </tr>
</table>

<br/>

---

## License

This project was built for the **Bano Qabil Hackathon**. All rights reserved by the contributors.

---

<div align="center">

<br/>

**Awaaz-e-Awam — آواز عوام**

_A person should be able to complete a difficult form by simply talking to it._

_The technology exists to serve that experience._

<br/>

</div>
