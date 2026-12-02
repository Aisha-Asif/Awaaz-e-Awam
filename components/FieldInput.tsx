"use client";

// FieldInput: the answer control for one interview question, chosen by the field's input mode.
//   type          -> typed only, with live validation (CNIC, phone, date). No microphone, so the value is never
//                    spoken, transcribed or sent to an AI.
//   choice        -> one button per option (gender, marital status, ...), and the same voice / typing
//                    controls as free text; what is said or typed is matched to an option.
//   voice-or-type -> microphone recorder, on-device speech button, or a text box (names, addresses, ...).
import { useState } from "react";
import { ArrowUp, Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/Button";
import { useAudioRecorder } from "@/components/AudioRecorder";
import { useSpeechRecognition } from "@/components/useSpeechRecognition";
import { effectiveInputMode } from "@/lib/field-model";
import { getFieldValidator } from "@/lib/validation";
import { optionLabel } from "@/lib/options";
import type { FormField, FormFieldType } from "@/lib/types";
import { Ur } from "@/components/Ur";

type Props = {
  // The field being asked about (undefined only briefly while the page loads).
  field: FormField | undefined;
  // True while a request is in flight.
  disabled: boolean;
  // A typed (or on-device spoken) answer as text.
  onSubmitText: (text: string) => void | Promise<void>;
  // A finished microphone recording.
  onVoice: (blob: Blob) => void | Promise<void>;
  // A button choice.
  onChoice: (value: string) => void | Promise<void>;
};

const INPUT_CLASS =
  "w-full px-4 py-3 rounded-card border border-line-strong bg-white text-text placeholder-text-muted/70 focus:border-ink focus:ring-2 focus:ring-leaf/30 focus:outline-none font-body text-lg";

// Example format shown inside the typed box.
const PLACEHOLDERS: Partial<Record<FormFieldType, string>> = {
  cnic: "35202-1234567-1",
  phone: "03001234567",
  date: "DD/MM/YYYY",
};

export function FieldInput({ field, disabled, onSubmitText, onVoice, onChoice }: Props) {
  const mode = field ? effectiveInputMode(field) : "voice-or-type";

  if (field && mode === "type") {
    // key resets the typed text whenever the question changes.
    return <TypedInput key={field.id} field={field} disabled={disabled} onSubmitText={onSubmitText} />;
  }

  if (field && mode === "choice") {
    return (
      <div>
        <p className="block text-sm text-text-muted mb-2 font-body">
          Choose one / <span className="font-urdu">ایک چنیں</span>
        </p>
        <div className="grid grid-cols-2 gap-3">
          {field.options?.map((option) => {
            const ur = optionLabel(option)?.ur;
            return (
              <Button
                key={option}
                variant="secondary"
                size="lg"
                disabled={disabled}
                onClick={() => onChoice(option)}
                className="min-h-[72px] flex-col !gap-0 border-[1.5px] hover:border-ink"
              >
                {ur && (
                  <span className="font-urdu text-2xl font-medium leading-[1.9]" lang="ur">
                    {ur}
                  </span>
                )}
                <span className={ur ? "text-sm text-text-muted font-medium" : ""}>{option}</span>
              </Button>
            );
          })}
        </div>
        <p className="mt-5 mb-2 text-sm text-text-muted font-body">
          Or say it / <span className="font-urdu">یا بول کر بتائیں</span>
        </p>
        <VoiceOrTypeInput key={`voice-${field.id}`} disabled={disabled} onSubmitText={onSubmitText} onVoice={onVoice} />
      </div>
    );
  }

  return (
    <VoiceOrTypeInput key={field?.id ?? "none"} disabled={disabled} onSubmitText={onSubmitText} onVoice={onVoice} />
  );
}

// Typed-only answer: live validation, Enter or the Save button submits.
function TypedInput({
  field,
  disabled,
  onSubmitText,
}: {
  field: FormField;
  disabled: boolean;
  onSubmitText: (text: string) => void | Promise<void>;
}) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();
  const result: { valid: boolean; normalized: string; error?: string } | null = trimmed
    ? getFieldValidator(field.type)(trimmed)
    : null;
  const canSave = !!result?.valid && !disabled;

  const submit = () => {
    if (!canSave) return;
    onSubmitText(trimmed);
    setValue("");
  };

  return (
    <div>
      <div
        className="mb-3 p-3 rounded-card bg-brand-light border border-brand/40 text-sm text-text font-body"
        role="note"
      >
        For your privacy, type this one. Please do not say it out loud.
        <span className="block font-urdu text-lg mt-1" dir="rtl">
          آپ کی رازداری کے لیے اسے ٹائپ کریں، بول کر نہ بتائیں۔
        </span>
      </div>
      <label className="block text-sm font-medium text-text mb-2 font-body" htmlFor={`typed-${field.id}`}>
        Type your answer / <span className="font-urdu">یہاں لکھیں</span>
      </label>
      <input
        id={`typed-${field.id}`}
        type="text"
        inputMode="tel"
        autoComplete="off"
        className={INPUT_CLASS}
        placeholder={PLACEHOLDERS[field.type] ?? ""}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        disabled={disabled}
        autoFocus
      />
      {result && !result.valid && (
        <p className="mt-2 text-sm text-alert font-body" role="alert">
          {result.error}
        </p>
      )}
      <Button className="mt-3 w-full" size="lg" disabled={!canSave} onClick={submit}>
        Save <Ur>محفوظ کریں</Ur>
      </Button>
    </div>
  );
}

// Free-text answer: one input bar, like a search box. Tap the mic to speak (tap again to stop and send), or type and
// press the arrow. The mic is the big button because speaking is the main way to answer; the text box is never focused
// by itself, so the phone keyboard does not open and cover the question.
function VoiceOrTypeInput({
  disabled,
  onSubmitText,
  onVoice,
}: {
  disabled: boolean;
  onSubmitText: (text: string) => void | Promise<void>;
  onVoice: (blob: Blob) => void | Promise<void>;
}) {
  // Stopping a recording hands the audio straight to onVoice.
  const {
    status,
    startRecording,
    stopRecording,
    duration,
    error: micError,
  } = useAudioRecorder({
    onDataAvailable: onVoice,
  });
  const speech = useSpeechRecognition("ur-PK");
  // The typed answer. It is kept if the answer is rejected so it can be corrected, and cleared when the question changes
  // (this component is keyed by the field id).
  const [typed, setTyped] = useState("");
  const recording = status === "recording";
  const busy = disabled || status === "processing";
  const hasText = typed.trim().length > 0;

  const send = () => {
    if (hasText && !busy) onSubmitText(typed.trim());
  };

  const error = micError ?? speech.error;

  return (
    <div>
      <div
        className={`flex items-center gap-2 rounded-pill border bg-white py-1.5 pl-5 pr-1.5 transition-colors ${
          recording ? "border-alert" : "border-line-strong focus-within:border-ink"
        }`}
      >
        {recording ? (
          <p className="flex min-h-[48px] flex-1 items-center gap-3 text-alert font-body" role="status">
            <span className="wave live" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="font-semibold">Listening</span>
            <span className="tabular-nums text-text-muted">
              {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, "0")}
            </span>
          </p>
        ) : (
          <input
            type="text"
            enterKeyHint="send"
            autoComplete="off"
            aria-label="Type your answer"
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-lg text-text placeholder:text-text-muted focus:outline-none font-body"
            placeholder="Speak or type your answer"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                send();
              }
            }}
            disabled={busy}
          />
        )}

        {hasText && !recording ? (
          <button
            type="button"
            onClick={send}
            disabled={busy}
            aria-label="Save answer"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
          >
            <ArrowUp className="h-6 w-6" />
          </button>
        ) : (
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={busy}
            aria-label={recording ? "Stop and send" : "Speak your answer"}
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50 ${
              recording ? "bg-alert hover:bg-alert-hover" : "bg-brand hover:bg-brand-hover"
            }`}
          >
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : recording ? (
              <Square className="h-5 w-5 fill-current" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>
        )}
      </div>

      {speech.supported && !recording && (
        <button
          type="button"
          className="mt-1 ml-5 min-h-[44px] text-sm text-text-muted underline underline-offset-4 hover:text-text disabled:opacity-50 font-body"
          disabled={busy || speech.listening}
          onClick={() => (speech.listening ? speech.stop() : speech.start((text) => onSubmitText(text)))}
        >
          {speech.listening ? "Listening..." : "Use this phone's voice typing"}
        </button>
      )}

      {error && (
        <p className="mt-2 px-5 text-sm text-alert font-body" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
