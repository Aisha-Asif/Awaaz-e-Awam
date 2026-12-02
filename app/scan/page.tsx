"use client";

// Scan flow: photograph/upload a form -> AI reads fields -> review -> per-field interview ->
// completed form (drawn onto a template when one matches); scanned-form history in localStorage.
import { useState, useCallback, useEffect, useRef } from "react";
import { Check, CheckCircle2, ChevronRight, FileText, List, RotateCcw, SkipForward } from "lucide-react";
import { BackLink, PageShell } from "@/components/SiteChrome";
import { ImageCapture } from "@/components/ImageCapture";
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
import { scanForm, getNextQuestion, processAnswer, transcribeAudioFile } from "@/lib/api";
import { SKIP_SENTINEL } from "@/lib/schemas";
import { FilledForm } from "@/components/FilledForm";
import { TEMPLATES } from "@/lib/templates";
import { FormSchema, FormTemplate } from "@/lib/types";
import { Ur } from "@/components/Ur";

// ponytail: form history lives in localStorage only (schemas are JSON-safe,
// MVP has no DB). Capped at 10, deduped by formTitle. Upgrading this to a
// shared/backend store is the point where Supabase earns its place.
const HISTORY_KEY = "awaaz:formHistory";
const HISTORY_MAX = 10;

// Reads saved scanned-form schemas from localStorage (empty list on any failure).
function getFormHistory(): FormSchema[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Persists the history, capped at HISTORY_MAX; best-effort (ignores quota/private-mode errors).
function saveFormHistory(list: FormSchema[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX)));
  } catch {
    // ignore quota/private-mode failures; history is best-effort
  }
}

// Prepends a schema, de-duped by formTitle, capped at HISTORY_MAX.
function addToFormHistory(current: FormSchema[], schema: FormSchema): FormSchema[] {
  const deduped = current.filter((s) => s.formTitle !== schema.formTitle);
  return [schema, ...deduped].slice(0, HISTORY_MAX);
}

export default function ScanPage() {
  const [step, setStep] = useState<"capture" | "fields" | "interview" | "complete">("capture");
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [currentFieldId, setCurrentFieldId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState<{
    fieldId: string;
    value: string;
    questionUrdu: string;
  } | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  // Set when the form came from a ready-made template: the finished interview
  // then draws the answers onto that form instead of just listing them.
  const [template, setTemplate] = useState<FormTemplate | null>(null);
  const [formHistory, setFormHistory] = useState<FormSchema[]>(getFormHistory);
  const [justSaved, setJustSaved] = useState(false);
  const skippedFieldsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!justSaved) return;
    const t = setTimeout(() => setJustSaved(false), 2000);
    return () => clearTimeout(t);
  }, [justSaved]);

  useEffect(() => {
    if (step === "capture") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [step]);

  useEffect(() => {
    skippedFieldsRef.current = new Set();
  }, [formSchema]);

  // Scans the photo into a schema, saves it to history, opens the review screen at the first question.
  const handleImageCapture = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const url = URL.createObjectURL(file);
      setOriginalImage(url);
      const schema = await scanForm(file);
      setTemplate(null);
      setFormSchema(schema);

      setFormHistory((prev) => {
        const next = addToFormHistory(prev, schema);
        saveFormHistory(next);
        return next;
      });

      const initialAnswers: Record<string, string | null> = {};
      schema.fields.forEach((f) => {
        initialAnswers[f.id] = null;
      });
      setAnswers(initialAnswers);

      const nextQ = await getNextQuestion(schema.fields, initialAnswers);
      if (nextQ.nextField) {
        setCurrentFieldId(nextQ.nextField);
        setCurrentQuestion(nextQ.questionUrdu);
      }

      setStep("fields");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan form. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Enters the interview at the first field not yet answered.
  const startInterview = useCallback(async () => {
    if (!formSchema) return;

    const nextQ = await getNextQuestion(formSchema.fields, answers);
    if (nextQ.nextField) {
      setCurrentFieldId(nextQ.nextField);
      setCurrentQuestion(nextQ.questionUrdu);
      setStep("interview");
    } else {
      setStep("complete");
    }
  }, [formSchema, answers]);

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

  // Advance to the next unanswered field without recording the current one.
  const skipCurrentField = useCallback(async () => {
    if (!formSchema || !currentFieldId) return;
    setError(null);
    // ponytail: sentinels are local-only, never stored; every skipped field is
    // remembered so getNextQuestion keeps moving past them instead of looping.
    skippedFieldsRef.current.add(currentFieldId);
    const nextAnswers = { ...answers };
    skippedFieldsRef.current.forEach((id) => {
      nextAnswers[id] = SKIP_SENTINEL;
    });
    const nextQ = await getNextQuestion(formSchema.fields, nextAnswers);
    if (nextQ.nextField) {
      setCurrentFieldId(nextQ.nextField);
      setCurrentQuestion(nextQ.questionUrdu);
      setStep("interview");
    } else {
      setStep("fields");
    }
  }, [formSchema, answers, currentFieldId]);

  const getFilledCount = () => Object.values(answers).filter((v) => v !== null).length;
  const getRequiredCount = () => formSchema?.fields.filter((f) => f.required).length || 0;

  const handleSelectHistory = useCallback((schema: FormSchema) => {
    setTemplate(null);
    setFormSchema(schema);
    const initialAnswers: Record<string, string | null> = {};
    schema.fields.forEach((f) => {
      initialAnswers[f.id] = null;
    });
    setAnswers(initialAnswers);
    setCurrentFieldId(null);
    setCurrentQuestion(null);
    setOriginalImage(null);
    setStep("fields");
  }, []);

  const handleSelectTemplate = useCallback(
    (t: FormTemplate) => {
      handleSelectHistory(t.schema);
      setTemplate(t);
    },
    [handleSelectHistory],
  );

  // Let the user jump straight into the interview for any detected field.
  const handleFieldSelect = useCallback(
    (fieldId: string) => {
      setCurrentFieldId(fieldId);
      const field = formSchema?.fields.find((f) => f.id === fieldId);
      setCurrentQuestion(field?.questionUrdu ?? null);
      setStep("interview");
    },
    [formSchema],
  );

  // /scan?form=<id> opens that form's question list straight away.
  const openedFromLink = useRef(false);
  useEffect(() => {
    if (openedFromLink.current) return;
    openedFromLink.current = true;
    const id = new URLSearchParams(window.location.search).get("form");
    const found = id ? TEMPLATES.find((t) => t.id === id) : undefined;
    if (found) handleSelectTemplate(found);
  }, [handleSelectTemplate]);

  const handleClearHistory = useCallback(() => {
    setFormHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  if (step === "capture") {
    return (
      <PageShell maxWidth={720}>
        <div className="section-head" style={{ marginBottom: 24 }}>
          <h2 className="font-urdu font-medium" dir="rtl" lang="ur">
            فارم کی تصویر لیں
          </h2>
          <p>Take a clear photo of your paper form, or pick a ready-made form below.</p>
        </div>

        <Card variant="elevated" padding="lg">
          <CardContent>
            <ImageCapture onImageCapture={handleImageCapture} disabled={loading} />
          </CardContent>
        </Card>

        <ConsentNotice />
        <ErrorDialog message={error} onClose={() => setError(null)} />

        {TEMPLATES.length > 0 && (
          <Card variant="elevated" padding="lg" className="mt-4">
            <CardHeader>
              <CardTitle>Or pick a ready-made form</CardTitle>
              <CardDescription>No scanning needed. Answer by voice and get the form back filled in.</CardDescription>
            </CardHeader>
            <CardContent>
              {TEMPLATES.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 py-3 border-b border-line last:border-b-0"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="flex-1 pr-2">
                    <p className="font-medium text-text font-body">{t.title}</p>
                    <p className="text-sm text-text-muted font-body">{t.schema.fields.length} questions</p>
                  </div>
                  <Button size="sm" onClick={() => handleSelectTemplate(t)}>
                    Open <Ur>کھولیں</Ur>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {formHistory.length > 0 && (
          <Card variant="elevated" padding="lg" className="mt-4">
            <CardHeader>
              <CardTitle>Forms you scanned before</CardTitle>
              <CardDescription>Saved in this browser only.</CardDescription>
            </CardHeader>
            <CardContent>
              {formHistory.map((schema) => (
                <div
                  key={schema.formTitle}
                  className="flex items-center justify-between gap-3 py-3 border-b border-line last:border-b-0"
                >
                  <div className="flex-1 pr-2">
                    <p className="font-medium text-text font-body">{schema.formTitle}</p>
                    <p className="text-sm text-text-muted font-body">{schema.fields.length} fields</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => handleSelectHistory(schema)}>
                    Open <Ur>کھولیں</Ur>
                  </Button>
                </div>
              ))}
            </CardContent>
            <CardFooter>
              <Button variant="ghost" size="sm" onClick={handleClearHistory}>
                Clear this list <Ur>فہرست صاف کریں</Ur>
              </Button>
            </CardFooter>
          </Card>
        )}
      </PageShell>
    );
  }

  if (step === "fields") {
    return (
      <PageShell maxWidth={720}>
        <BackLink onClick={() => setStep("capture")}>
          Choose another form <Ur>دوسرا فارم چنیں</Ur>
        </BackLink>
        <div className="section-head">
          <h2>{template ? "Questions on this form" : "Fields found on this form"}</h2>
          <p>
            {formSchema?.formTitle}: {formSchema?.fields.length} {template ? "questions" : "fields"}. Tap one to answer
            it, or start from the top.
          </p>
        </div>

        {template && <FormNotices template={template} variant="intro" />}

        {formSchema && (
          <Card variant="elevated" padding="lg">
            <CardContent>
              <ol className="m-0 list-none p-0 space-y-2.5">
                {formSchema.fields.map((field, i) => (
                  <li
                    key={field.id}
                    className={`flex items-center justify-between gap-2 rounded-card border pl-2 pr-2 transition-colors hover:border-brand ${answers[field.id] ? "border-brand/40 bg-brand-light/50" : "border-line bg-paper-card"}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleFieldSelect(field.id)}
                      className="flex-1 min-w-0 min-h-[60px] text-left flex items-center gap-3 cursor-pointer py-2"
                    >
                      <span
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold font-display ${answers[field.id] ? "bg-brand text-white" : "bg-brand-light text-brand"}`}
                      >
                        {answers[field.id] ? <Check className="w-4 h-4" /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-text font-body">{field.label}</span>
                        <span
                          className={`mt-0.5 inline-block rounded-pill px-2 py-px text-xs font-semibold font-body ${field.required ? "bg-brand-light text-brand-hover" : "bg-mustard-light text-mustard-dark"}`}
                        >
                          {field.required ? "Required" : "Optional"}
                        </span>
                      </span>
                      {answers[field.id] && (
                        <span className="ml-auto text-leaf-hover font-semibold text-sm truncate max-w-[10rem]">
                          {answers[field.id]}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-text-muted shrink-0" />
                    </button>
                    <TTSButton
                      text={field.questionUrdu || field.label}
                      fallbackText={field.questionRoman ?? field.questionEnglish}
                      className="shrink-0"
                    />
                  </li>
                ))}
              </ol>
            </CardContent>
            <CardFooter>
              <Button size="lg" className="w-full" onClick={startInterview} disabled={loading}>
                {loading ? "Starting..." : "Start answering"}{" "}
                <Ur>{loading ? "شروع ہو رہا ہے" : "جواب دینا شروع کریں"}</Ur>
              </Button>
            </CardFooter>
          </Card>
        )}
      </PageShell>
    );
  }

  if (step === "interview") {
    const field = formSchema?.fields.find((f) => f.id === currentFieldId);
    const progress = getFilledCount();
    const total = getRequiredCount();

    return (
      <PageShell maxWidth={640}>
        <div className="mb-6">
          <Progress value={progress} max={total} showLabel label="Questions answered" size="lg" />
        </div>

        <Card variant="elevated" padding="lg">
          <CardContent className="py-4">
            {field?.section && <p className="eyebrow mb-3">{field.section}</p>}
            <div className="flex items-start gap-4">
              {/* The Listen button reads the question aloud when tapped (with its options, for a choice). */}
              <TTSButton
                text={questionSpeech(field, currentQuestion).text}
                fallbackText={questionSpeech(field, currentQuestion).fallback}
                size="lg"
                className="mt-1.5"
              />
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
              {justSaved && (
                <p className="flex items-center gap-2 text-sm font-medium text-leaf font-body" role="status">
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  Answer saved <Ur>جواب محفوظ</Ur>
                </p>
              )}
              {currentFieldId && answers[currentFieldId] && (
                <p className="text-sm text-leaf font-medium break-words font-body">
                  Answer: <span className="font-semibold">{answers[currentFieldId]}</span>
                </p>
              )}
              <div className="flex items-center justify-between gap-3 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setStep("fields")}>
                  <List className="w-4 h-4" />
                  All questions <Ur>تمام سوالات</Ur>
                </Button>
                <Button variant="ghost" size="sm" onClick={skipCurrentField} disabled={loading}>
                  Skip for now <Ur>ابھی چھوڑیں</Ur>
                  <SkipForward className="w-4 h-4" />
                </Button>
              </div>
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
      <PageShell maxWidth={960}>
        <div className="section-head" style={{ marginBottom: 24 }}>
          <CheckCircle2 className="w-9 h-9 mb-3 text-leaf-hover" />
          <h2>Your form is ready</h2>
          <p>Check your answers, then save or print the filled form.</p>
        </div>

        <div className="grid gap-4 lg:gap-6 lg:grid-cols-2 items-start">
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>Your answers</CardTitle>
              <CardDescription>Tap a copy button to copy one answer.</CardDescription>
            </CardHeader>
            <CardContent className="lg:max-h-[70vh] lg:overflow-y-auto">
              <ResultList fields={formSchema?.fields ?? []} answers={answers} />
            </CardContent>
          </Card>

          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>{template ? "Your filled form" : "Your original form"}</CardTitle>
              <CardDescription>
                {template ? "Your answers, written into the form." : "Use it to see where each answer goes."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {template && <FormNotices template={template} variant="result" answers={answers} />}
              {template && <FilledForm template={template} answers={answers} />}
              {!template && originalImage && (
                <div
                  className="relative bg-paper-subtle border border-line rounded-card overflow-hidden"
                  style={{ aspectRatio: "4/3" }}
                >
                  <img src={originalImage} alt="Original form" className="w-full h-full object-contain p-4" />
                </div>
              )}
              {!template && !originalImage && (
                <div
                  className="bg-paper-subtle border border-line rounded-card flex items-center justify-center"
                  style={{ aspectRatio: "4/3" }}
                >
                  <p className="text-text-muted font-body">Form image not available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex">
          <Button
            variant="outline"
            onClick={() => {
              setStep("capture");
              setTemplate(null);
              setFormSchema(null);
              setAnswers({});
              setCurrentFieldId(null);
              setCurrentQuestion(null);
              if (originalImage) URL.revokeObjectURL(originalImage);
              setOriginalImage(null);
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Scan another form <Ur>دوسرا فارم</Ur>
          </Button>
        </div>
      </PageShell>
    );
  }

  return null;
}
