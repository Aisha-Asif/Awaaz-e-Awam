// POST /api/process-speech: transcribes an audio clip (or takes a transcript), extracts as many
// fields as possible in one shot, and reports which required fields are still missing.
import { NextRequest, NextResponse } from "next/server";
import { extractSpeech } from "@/lib/ai";
import { transcribeAudio } from "@/lib/ai";
import { MOCK_FORM_SCHEMA } from "@/lib/mock-data";
import { getTemplate, isSpeakable } from "@/lib/templates";
import { inputModeOf } from "@/lib/field-model";
import { redactPrivateNumbers } from "@/lib/redact";
import { matchOption } from "@/lib/options";

export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MiB

const FORM_TITLES: Record<string, string> = {
  citizen: "Citizen Information Form",
};

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Could not read the request." }, { status: 400 });
  }

  // Prefer the raw audio file: transcribed via Gemini STT (DeepSeek has no
  // audio-STT endpoint). Fall back to a text `transcript` field for testing /
  // browser-STT paths.
  let transcript: string | null = null;

  const audio = formData.get("audio");
  if (audio && typeof audio !== "string" && typeof audio.arrayBuffer === "function") {
    if (audio.size === 0) {
      return NextResponse.json({ error: "The audio is empty." }, { status: 400 });
    }
    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: "The audio is too large." }, { status: 413 });
    }
    try {
      const mimeType = (audio as File).type || "audio/webm";
      const buffer = Buffer.from(await audio.arrayBuffer());
      transcript = await transcribeAudio(mimeType, buffer);
    } catch (err) {
      // Log the reason on the server only (the message never contains the user's answers).
      console.error("[process-speech transcribe]", err instanceof Error ? err.message : err);
      return NextResponse.json({ error: "Could not transcribe the audio. Please try again." }, { status: 500 });
    }
  }

  if (!transcript) {
    const rawTranscript = formData.get("transcript");
    transcript = typeof rawTranscript === "string" ? rawTranscript.trim() || null : null;
  }
  if (!transcript) {
    return NextResponse.json({ error: "No audio or transcript was provided." }, { status: 400 });
  }

  const formType = (formData.get("formType") as string | null) || "citizen";
  const templateId = (formData.get("templateId") as string | null) || null;
  const template = templateId ? getTemplate(templateId) : undefined;
  if (templateId && !template) {
    return NextResponse.json({ error: "Unknown form." }, { status: 400 });
  }
  const schema = template ? template.schema : MOCK_FORM_SCHEMA;

  // The person speaking is the applicant, so the one-shot extraction only covers
  // their fields; anyone else's (the attester) is asked about in the interview.
  // Typed-only fields (CNIC, phone, date) are never taken from speech: they are asked for, typed, in the interview.
  // A form that names speech sections (several people on one form) only takes speech for those sections.
  const speakable = schema.fields.filter((f) => isSpeakable(template, f) && inputModeOf(f) !== "type");

  // The prompt only receives ids, so for a template spell out what each id means.
  // "presentCity" vs "permanentCity" is otherwise a guess.
  const formLabel = template
    ? `${template.title}. Field meanings: ${speakable.map((f) => `${f.id} = ${f.label}`).join("; ")}`
    : (FORM_TITLES[formType] ?? formType);

  // Safety net: strip anything that looks like a CNIC or phone number before the text reaches the AI.
  const safeTranscript = redactPrivateNumbers(transcript);

  try {
    const result = await extractSpeech(
      safeTranscript,
      formLabel,
      speakable.map((f) => f.id),
    );

    const extracted: Record<string, string | null> = {};
    for (const field of schema.fields) {
      // Only speakable fields may be filled from speech; typed-only fields stay empty for the interview.
      const value = speakable.some((f) => f.id === field.id) ? (result.extracted[field.id] ?? null) : null;
      const text = value && value.trim() !== "" ? value.trim() : null;
      // A choice field only keeps a value that is one of its options, so the right box gets ticked. Anything else is
      // dropped and the interview asks the question again.
      extracted[field.id] = text && field.options?.length ? matchOption(text, field.options) : text;
    }

    const missingFields = schema.fields.filter((f) => f.required && !extracted[f.id]).map((f) => f.id);

    const followUpQuestion =
      missingFields.length > 0 ? (schema.fields.find((f) => f.id === missingFields[0])?.questionUrdu ?? null) : null;

    return NextResponse.json({
      transcript: redactPrivateNumbers(result.transcript || safeTranscript),
      extracted,
      validation: {
        valid: missingFields.length === 0,
        missingFields,
        invalidFields: [],
      },
      followUpQuestion,
    });
  } catch (err) {
    // Log the reason on the server only (the message never contains the user's answers).
    console.error("[process-speech]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not process this response. Please try again." }, { status: 500 });
  }
}
