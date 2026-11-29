"use client";

// Speak flow: record one utterance -> one-shot extraction (template or citizen schema) -> review
// -> per-field interview -> filled form with copy/export.
import { useState, useCallback, useEffect } from "react";
import { Check, CheckCircle2, RotateCcw, Loader2 } from "lucide-react";
import { BackLink, PageShell } from "@/components/SiteChrome";
import { AudioRecorder } from "@/components/AudioRecorder";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { ErrorDialog } from "@/components/ErrorDialog";
import { ConsentNotice } from "@/components/ConsentNotice";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/Card";
import { Button } from "@/components/Button";
import { Progress } from "@/components/Progress";
import { TTSButton } from "@/components/TTS";
import { ResultList } from "@/components/ResultList";
import { FieldInput } from "@/components/FieldInput";
import { FormNotices } from "@/components/FormNotices";
import { effectiveInputMode } from "@/lib/field-model";
import { matchOption, questionSpeech } from "@/lib/options";
import { processSpeech, getNextQuestion, processAnswer, transcribeAudioFile } from "@/lib/api";
import { MOCK_FORM_SCHEMA } from "@/lib/mock-data";
import { FilledForm } from "@/components/FilledForm";
import { TEMPLATES, getTemplate } from "@/lib/templates";
import { FormSchema, ProcessSpeechResponse } from "@/lib/types";

// Spoken on the first screen, for people who cannot read the instructions.
const RECORD_HELP_UR =
  "ہرے مائیک کو دبائیں اور اپنا نام، اپنے والد کا نام اور اپنا پتہ بولیں۔ پھر روکنے کا بٹن دبائیں۔ شناختی کارڈ اور فون نمبر نہ بولیں۔";
const RECORD_HELP_ROMAN =
  "Hare mic ko dabaein aur apna naam, apne walid ka naam aur apna pata bolein. Phir rokne ka button dabaein. Shanakhti card aur phone number na bolein.";

export default function SpeakPage() {
  const [step, setStep] = useState<"record" | "review" | "interview" | "complete">("record");
  const [speechResponse, setSpeechResponse] = useState<ProcessSpeechResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [currentFieldId, setCurrentFieldId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null);
  // "" = the built-in citizen form; otherwise a ready-made template id.
  const [templateId, setTemplateId] = useState("");
  const template = getTemplate(templateId);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState<{
    fieldId: string;
    value: string;
    questionUrdu: string;
  } | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  // /speak?form=<id> preselects that form.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("form");
    if (id && getTemplate(id)) setTemplateId(id);
  }, []);

  useEffect(() => {
    if (!justSaved) return;
    const t = setTimeout(() => setJustSaved(false), 2000);
    return () => clearTimeout(t);
  }, [justSaved]);

  useEffect(() => {
    if (step === "record") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [step]);

  // Sends the clip to /process-speech, seeds answers from the extraction, starts the interview at the first missing field.
  const handleRecordingComplete = useCallback(
    async (audioBlob: Blob) => {
      setLoading(true);
      setError(null);
      try {
        const audioFile = new File([audioBlob], "recording.webm", { type: "audio/webm" });
        const response = await processSpeech(audioFile, template?.id);
        setSpeechResponse(response);

        const schema: FormSchema = template
          ? template.schema
          : { formTitle: "Citizen Information Form", fields: MOCK_FORM_SCHEMA.fields };
        setFormSchema(schema);

        const extractedAnswers: Record<string, string | null> = {};
        for (const [key, value] of Object.entries(response.extracted)) {
          if (value) extractedAnswers[key] = value;
        }
        setAnswers(extractedAnswers);

        const nextQ = await getNextQuestion(schema.fields, extractedAnswers);
        if (nextQ.nextField) {
          setCurrentFieldId(nextQ.nextField);
          setCurrentQuestion(nextQ.questionUrdu);
        }

        setStep("review");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to process speech. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [template],
  );

  // Jumps back to interview mode for one specific field.
  const handleEditField = useCallback(
    (fieldId: string) => {
      setCurrentFieldId(fieldId);
      const field = formSchema?.fields.find((f) => f.id === fieldId);
      setCurrentQuestion(field?.questionUrdu || "");
      setStep("interview");
    },
    [formSchema?.fields],
  );

  // A button choice: saved directly (no AI call), then on to the next question.
  const handleChoiceSelect = useCallback(
    async (value: string) => {
      if (!currentFieldId || !formSchema) return;
      const field = formSchema.fields.find((f) => f.id === currentFieldId);
      if (!field?.options?.includes(value)) return;
      setError(null);
      try {
        const nextAnswers = { ...answers, [currentFieldId]: value };
        setAnswers(nextAnswers);
        setJustSaved(true);
        const nextQ = await getNextQuestion(formSchema.fields, nextAnswers);
        if (nextQ.nextField) {
          setCurrentFieldId(nextQ.nextField);
          setCurrentQuestion(nextQ.questionUrdu);
        } else {
          setStep("complete");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your answer. Please try again.");
      }
    },
    [currentFieldId, formSchema, answers],
  );

  // Extracts one field's answer from a transcript; confirms-or-advances, then asks what's next.
  const handleAnswerSubmit = useCallback(
    async (transcript: string) => {
      if (!currentFieldId || !formSchema) return;

      setLoading(true);
      setError(null);
      try {
        const field = formSchema.fields.find((f) => f.id === currentFieldId);
        if (!field) return;

        // A choice field: match what was said or typed to one of its options here (no AI call).
        if (effectiveInputMode(field) === "choice") {
          const option = matchOption(transcript, field.options ?? []);
          if (option) await handleChoiceSelect(option);
          else setError(`Please say or choose one of: ${(field.options ?? []).join(", ")}.`);
          return;
        }

        const response = await processAnswer(currentFieldId, field.type, transcript, field.label, field.questionUrdu);

        if (response.valid && response.value) {
          if (response.needsConfirmation) {
            setShowConfirmation({
              fieldId: currentFieldId,
              value: response.value,
              questionUrdu: field.questionUrdu,
            });
          } else {
            const nextAnswers = { ...answers, [currentFieldId]: response.value };
            setAnswers(nextAnswers);
            setJustSaved(true);
            const nextQ = await getNextQuestion(formSchema.fields, nextAnswers);
            if (nextQ.nextField) {
              setCurrentFieldId(nextQ.nextField);
              setCurrentQuestion(nextQ.questionUrdu);
            } else {
              setStep("complete");
            }
          }
        } else {
          setError(response.error || "Invalid answer. Please try again.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to process answer. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [currentFieldId, formSchema, answers, handleChoiceSelect],
  );

  // Commits a confirmed value and advances to the next question.
  const handleConfirm = useCallback(
    async (confirmed: boolean) => {
      if (!showConfirmation || !formSchema) return;

      if (confirmed) {
        const nextAnswers = { ...answers, [showConfirmation.fieldId]: showConfirmation.value };
        setAnswers(nextAnswers);
        setJustSaved(true);
        const nextQ = await getNextQuestion(formSchema.fields, nextAnswers);
        if (nextQ.nextField) {
          setCurrentFieldId(nextQ.nextField);
          setCurrentQuestion(nextQ.questionUrdu);
          setStep("interview");
        } else {
          setStep("complete");
        }
      } else {
        setStep("interview");
      }
      setShowConfirmation(null);
    },
    [showConfirmation, formSchema, answers],
  );

  // A recorded answer: transcribe it, then submit the text like a typed answer.
  const handleVoiceAnswer = useCallback(
    async (blob: Blob) => {
      setLoading(true);
      setError(null);
      try {
        const transcript = await transcribeAudioFile(blob);
        await handleAnswerSubmit(transcript);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not transcribe your answer. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [handleAnswerSubmit],
  );

  const getMissingRequiredFields = () => {
    if (!speechResponse || !formSchema) return [];
    return formSchema.fields.filter((f) => f.required && !answers[f.id]).map((f) => f.id);
  };

  const getFilledFields = () => {
    return Object.entries(answers).filter(([, value]) => value !== null);
  };

  if (step === "record") {
    return (
      <PageShell maxWidth={720}>
        <ConsentNotice />
        {template && <FormNotices template={template} variant="intro" />}
        <div className="section-head" style={{ marginBottom: 24 }}>
          <div className="flex items-start gap-4">
            <TTSButton text={RECORD_HELP_UR} fallbackText={RECORD_HELP_ROMAN} autoPlay size="lg" className="mt-2" />
            <div className="min-w-0 flex-1">
              <h2 className="font-urdu font-medium" dir="rtl" lang="ur">
                مائیک دبائیں اور بولیں
              </h2>
              <p>Press the mic. Say your name, your father&apos;s name and your address.</p>
            </div>
          </div>
        </div>

        {TEMPLATES.length > 0 && (
          <label className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4 font-body">
            <span className="text-sm text-text-muted">Form</span>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              disabled={loading || isRecording}
              className="w-full sm:w-auto min-h-[48px] rounded-card border border-line bg-white px-3 py-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-leaf"
            >
              <option value="">Citizen information (basic)</option>
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Live recording banner */}
        {isRecording && (
          <div className="mb-4 p-3.5 rounded-card bg-alert-light border border-alert/40 flex flex-col sm:flex-row items-center sm:justify-between gap-2 text-alert text-sm animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-alert opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-alert"></span>
              </span>
              <span className="font-semibold font-body">Recording your details...</span>
            </div>
            <span className="font-urdu text-base" dir="rtl">
              اپنا نام، ولدیت اور پتہ بولیں
            </span>
          </div>
        )}

        <Card variant="elevated" padding="lg">
          <CardContent>
            <AudioRecorder
              onRecordingComplete={handleRecordingComplete}
              onUpload={handleRecordingComplete}
              onRecordingStateChange={setIsRecording}
              disabled={loading}
            />
          </CardContent>
        </Card>

        {/* Processing Progress Bar */}
        {loading && (
          <div className="mt-4 p-5 rounded-card bg-leaf-light border border-leaf/40 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 text-leaf-hover font-semibold font-body mb-1.5">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Listening to your recording and filling the form...</span>
            </div>
            <p className="text-base text-text-muted font-urdu" dir="rtl">
              آپ کی آواز سے معلومات حاصل کی جا رہی ہے...
            </p>
            <div className="mt-3.5 h-2 w-full max-w-xs bg-paper-card rounded-sm overflow-hidden border border-leaf/40">
              <div className="h-full bg-leaf-hover animate-pulse w-3/4" />
            </div>
          </div>
        )}

        <ErrorDialog message={error} onClose={() => setError(null)} />

        <p className="mt-4 max-w-[560px] text-sm text-text-muted font-body">
          Do not say your CNIC, phone number or date of birth. You type those next.
          <span className="block font-urdu text-lg mt-1" dir="rtl" lang="ur">
            شناختی کارڈ، فون نمبر یا تاریخ پیدائش نہ بولیں۔ انہیں آپ بعد میں ٹائپ کریں گے۔
          </span>
        </p>
      </PageShell>
    );
  }

  if (step === "review") {
    const filledFields = getFilledFields();
    const missingFields = getMissingRequiredFields();

    return (
      <PageShell maxWidth={720}>
        <BackLink onClick={() => setStep("record")}>Record again</BackLink>
        <div className="section-head">
          <h2>Check what we heard</h2>
          <p>Fix anything that is wrong, then answer the questions that are still missing.</p>
        </div>

        {speechResponse && (
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>What you said</CardTitle>
            </CardHeader>
            <CardContent>
              <p
                className="border-l-[3px] border-brand pl-4 text-lg text-text font-body whitespace-pre-wrap"
                dir="auto"
              >
                {speechResponse.transcript}
              </p>
            </CardContent>
          </Card>
        )}

        <Card variant="elevated" padding="lg" className="mt-4">
          <CardHeader>
            <CardTitle>Filled from your recording</CardTitle>
            <CardDescription>
              {filledFields.length} filled. {missingFields.length} required still missing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filledFields.map(([fieldId, value]) => {
              const field = formSchema?.fields.find((f) => f.id === fieldId);
              return (
                <div key={fieldId} className="flex items-center justify-between gap-3 py-3 border-b border-line">
                  <div className="flex-1 min-w-0 break-words">
                    <p className="text-sm text-text-muted font-body">{field?.label || fieldId}</p>
                    <p className="text-lg font-semibold text-text font-body">{value}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleEditField(fieldId)}>
                    Change
                  </Button>
                </div>
              );
            })}

            {missingFields.length > 0 && (
              <div className="pt-5">
                <p className="font-bold text-text mb-1 font-body">Still missing</p>
                <ul>
                  {missingFields.map((fieldId) => {
                    const field = formSchema?.fields.find((f) => f.id === fieldId);
                    return (
                      <li key={fieldId} className="flex items-center justify-between gap-3 py-2.5 border-b border-line">
                        <div>
                          <p className="text-text font-body">{field?.label || fieldId}</p>
                          <p className="text-sm text-brand font-body">Required</p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => handleEditField(fieldId)}>
                          Answer
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardContent>
          <CardFooter>
            {missingFields.length > 0 && (
              <Button size="lg" className="w-full" onClick={() => handleEditField(missingFields[0])}>
                Answer the missing questions
              </Button>
            )}
            {missingFields.length === 0 && (
              <Button size="lg" className="w-full" onClick={() => setStep("complete")}>
                See the filled form
              </Button>
            )}
          </CardFooter>
        </Card>
      </PageShell>
    );
  }

  if (step === "interview") {
    const field = formSchema?.fields.find((f) => f.id === currentFieldId);
    const required = formSchema?.fields.filter((f) => f.required) ?? [];
    const totalRequired = required.length;
    // Only required answers count, so the bar cannot pass 100% because of optional ones.
    const progress = required.filter((f) => answers[f.id]).length;
    const spoken = questionSpeech(field, currentQuestion);

    return (
      <PageShell maxWidth={640}>
        <BackLink onClick={() => setStep("review")}>Review</BackLink>
        <div className="mb-6">
          <Progress
            value={progress}
            max={totalRequired}
            showLabel
            label={`Answered ${progress} of ${totalRequired}`}
            size="lg"
          />
        </div>

        <Card variant="elevated" padding="lg">
          <CardContent className="py-2 sm:py-4">
            {field?.section && <p className="mb-2 text-sm font-semibold text-text-muted font-body">{field.section}</p>}
            <div className="flex items-start gap-4">
              {/* Read each question aloud as soon as it appears: many users cannot read it. */}
              <TTSButton text={spoken.text} fallbackText={spoken.fallback} autoPlay size="lg" className="mt-1.5" />
              <div className="min-w-0 flex-1">
                <h2 className="text-3xl sm:text-4xl font-urdu text-text text-left" dir="auto" lang="ur">
                  {field?.questionUrdu || currentQuestion || field?.label}
                </h2>
                {field?.questionRoman && <p className="mt-1 text-text font-body text-lg">{field.questionRoman}</p>}
                {field?.questionEnglish && (
                  <p className="mt-0.5 text-text-muted font-body text-sm sm:text-base">{field.questionEnglish}</p>
                )}
              </div>
            </div>
            <div className="mt-6 border-t border-line pt-6 space-y-4">
              <FieldInput
                field={field}
                disabled={loading}
                onSubmitText={handleAnswerSubmit}
                onVoice={handleVoiceAnswer}
                onChoice={handleChoiceSelect}
              />
              {currentFieldId && answers[currentFieldId] && (
                <p className="mt-3 text-sm text-leaf font-medium break-words font-body">
                  Answer: <span className="font-semibold">{answers[currentFieldId]}</span>
                </p>
              )}
              {justSaved && (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-leaf font-body" role="status">
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  Answer saved
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <ErrorDialog message={error} onClose={() => setError(null)} />

        {/* Accessible Focus-Trapping Confirmation Modal */}
        <ConfirmationDialog
          isOpen={!!showConfirmation}
          fieldId={showConfirmation?.fieldId || ""}
          value={showConfirmation?.value || ""}
          questionUrdu={showConfirmation?.questionUrdu || ""}
          title="Check this is correct"
          onClose={() => handleConfirm(false)}
          onConfirm={() => handleConfirm(true)}
        />
      </PageShell>
    );
  }

  if (step === "complete") {
    return (
      <PageShell maxWidth={720}>
        <div className="section-head" style={{ marginBottom: 24 }}>
          <CheckCircle2 className="w-9 h-9 mb-3 text-leaf-hover" />
          <h2>Your form is ready</h2>
          <p>Check your answers, then save or print the filled form.</p>
        </div>

        <Card variant="elevated" padding="lg">
          <CardHeader>
            <CardTitle>Your answers</CardTitle>
            <CardDescription>Tap a copy button to copy one answer.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResultList fields={formSchema?.fields ?? []} answers={answers} />
          </CardContent>
        </Card>

        {template && (
          <Card variant="elevated" padding="lg" className="mt-4">
            <CardHeader>
              <CardTitle>Your filled form</CardTitle>
              <CardDescription>Your answers, written into the form.</CardDescription>
            </CardHeader>
            <CardContent>
              <FormNotices template={template} variant="result" answers={answers} />
              <FilledForm template={template} answers={answers} />
            </CardContent>
          </Card>
        )}

        <div className="mt-6 flex">
          <Button
            variant="outline"
            onClick={() => {
              setStep("record");
              setSpeechResponse(null);
              setAnswers({});
              setCurrentFieldId(null);
              setCurrentQuestion(null);
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Start a new form
          </Button>
        </div>
      </PageShell>
    );
  }

  return null;
}
