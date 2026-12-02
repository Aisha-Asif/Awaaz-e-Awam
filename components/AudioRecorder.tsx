"use client";

// AudioRecorder: MediaRecorder-powered voice capture (live waveform, duration, re-record) with an
// audio-file upload fallback. Exposes both the UI component and the underlying useAudioRecorder hook.
import { useRef, useState, useCallback, useEffect } from "react";
import { Mic, RotateCcw, Check, UploadCloud, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/Button";
import { WaveformVisualizer } from "@/components/WaveformVisualizer";

export type RecordingStatus = "idle" | "recording" | "processing" | "success" | "error";

interface UseAudioRecorderOptions {
  onDataAvailable?: (blob: Blob) => void;
  onError?: (error: Error) => void;
  mimeType?: string;
}

interface UseAudioRecorderReturn {
  status: RecordingStatus;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  cancelRecording: () => void;
  audioBlob: Blob | null;
  audioUrl: string | null;
  duration: number;
  error: string | null;
}

// MediaRecorder hook: records a mic Blob, tracks duration, exposes stop/cancel and friendly permission errors.
export function useAudioRecorder({
  onDataAvailable,
  onError,
  mimeType = "audio/webm",
}: UseAudioRecorderOptions = {}): UseAudioRecorderReturn {
  const [status, setStatus] = useState<RecordingStatus>("idle");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetDuration = useCallback(() => {
    setDuration(0);
    startTimeRef.current = 0;
  }, []);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const cleanup = useCallback(() => {
    stopTimer();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  }, [audioUrl, stopTimer]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        onDataAvailable?.(blob);
        setStatus("success");
        stopTimer();
      };

      mediaRecorder.onerror = () => {
        const err = new Error("Recording failed");
        setError("Recording failed. Please try again.");
        onError?.(err);
        setStatus("error");
        cleanup();
      };

      mediaRecorder.start(100);
      setStatus("recording");
      resetDuration();
      startTimer();
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Microphone access denied. Please allow microphone permission or upload an audio file.");
      } else {
        setError("Could not access microphone. Please try uploading an audio file.");
      }
      setStatus("error");
      onError?.(err instanceof Error ? err : new Error("Unknown error"));
    }
  }, [mimeType, onDataAvailable, onError, startTimer, resetDuration, stopTimer, cleanup]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      setStatus("processing");
      mediaRecorderRef.current.stop();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    cleanup();
    setAudioBlob(null);
    setAudioUrl(null);
    resetDuration();
    setStatus("idle");
  }, [cleanup, resetDuration]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    status,
    startRecording,
    stopRecording,
    cancelRecording,
    audioBlob,
    audioUrl,
    duration,
    error,
  };
}

interface AudioRecorderProps {
  onRecordingComplete?: (blob: Blob) => void;
  onError?: (error: Error) => void;
  showUploadFallback?: boolean;
  onUpload?: (file: File) => void;
  disabled?: boolean;
  onRecordingStateChange?: (isRecording: boolean) => void;
}

// A short Urdu word inside a button, with enough line height for Nastaliq but not so much that the button grows.
function Ur({ children }: { children: string }) {
  return (
    <span className="font-urdu leading-[1.9]" lang="ur">
      {children}
    </span>
  );
}

// Mic button UI around useAudioRecorder, plus upload fallback and a status ring.
export function AudioRecorder({
  onRecordingComplete,
  onError,
  showUploadFallback = true,
  onUpload,
  disabled = false,
  onRecordingStateChange,
}: AudioRecorderProps) {
  const { status, startRecording, stopRecording, audioUrl, duration, error } = useAudioRecorder({
    onDataAvailable: onRecordingComplete,
    onError,
  });

  useEffect(() => {
    onRecordingStateChange?.(status === "recording");
  }, [status, onRecordingStateChange]);

  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith("audio/")) {
        setUploadError("Please select an audio file.");
        return;
      }

      if (file.size > 25 * 1024 * 1024) {
        setUploadError("File size must be less than 25MB.");
        return;
      }

      setUploadError(null);
      onUpload?.(file);
    },
    [onUpload],
  );

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Every label is shown in Urdu first (most users read Urdu, if anything), with English under it.
  const statusLabels: Record<RecordingStatus, { ur: string; en: string }> = {
    idle: { ur: "مائیک دبائیں اور بولیں", en: "Tap the mic and speak" },
    recording: { ur: "روکنے کے لیے دبائیں", en: "Tap to stop" },
    processing: { ur: "سن رہے ہیں...", en: "Processing..." },
    success: { ur: "آواز ریکارڈ ہو گئی", en: "Recorded" },
    error: { ur: "کچھ غلط ہو گیا", en: "Something went wrong" },
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center text-center gap-5 py-2">
      {/* The big circle is itself the button (start / stop): easy to find and hit. Everything is centred under it. */}
      <button
        type="button"
        onClick={status === "recording" ? stopRecording : status === "idle" ? startRecording : undefined}
        disabled={disabled || (status !== "idle" && status !== "recording")}
        aria-label={status === "recording" ? "Stop recording" : "Start recording"}
        className={`relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 disabled:cursor-default ${
          status === "recording"
            ? "bg-alert-light border-[3px] border-alert"
            : status === "processing" || status === "success"
              ? "bg-brand-light border-[3px] border-brand"
              : status === "error"
                ? "bg-alert-light border-[3px] border-alert"
                : "bg-brand hover:bg-brand-hover shadow-[0_0_0_10px_theme(colors.brand-light),0_0_0_11px_rgba(27,122,71,0.18)] hover:scale-[1.03]"
        }`}
      >
        {status === "recording" && (
          <>
            <span className="absolute inset-0 rounded-full border-[3px] border-alert animate-ping opacity-40" />
            <span className="w-8 h-8 bg-alert rounded-lg" />
          </>
        )}
        {status === "processing" && <Loader2 className="h-11 w-11 text-brand animate-spin" />}
        {status === "success" && <Check className="w-12 h-12 text-brand stroke-[2.5]" />}
        {status === "error" && <AlertCircle className="w-11 h-11 text-alert" />}
        {status === "idle" && (
          <>
            <Mic className="w-12 h-12 text-white" />
            <span className="absolute top-2 right-3 w-4 h-4 rounded-full bg-mustard border-[3px] border-white" />
          </>
        )}
      </button>

      {status === "recording" && (
        <p className="text-3xl font-bold tabular-nums text-alert font-display -mb-2" aria-live="polite">
          {formatTime(duration)}
        </p>
      )}
      {status === "recording" && (
        <div className="w-full max-w-xs">
          <WaveformVisualizer active={true} color="alert" />
        </div>
      )}

      <div aria-live="polite">
        <p
          className={`font-urdu text-xl sm:text-2xl leading-[2] ${status === "recording" || status === "error" ? "text-alert" : "text-ink"}`}
          dir="rtl"
          lang="ur"
        >
          {statusLabels[status].ur}
        </p>
        <p className="text-base font-semibold font-body text-text-muted">
          {statusLabels[status].en}
          {status === "success" && (
            <span className="ml-2 tabular-nums font-bold text-brand">{formatTime(duration)}</span>
          )}
        </p>
        {status === "recording" && (
          <p className="mt-1 text-sm text-text-muted font-body">Speak naturally in Urdu · up to about 60 seconds</p>
        )}
      </div>

      {error && (
        <div
          className="w-full p-3.5 bg-alert-light border border-alert/30 rounded-card text-alert text-sm text-center font-body flex items-center justify-center gap-2"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uploadError && (
        <div
          className="w-full p-3.5 bg-alert-light border border-alert/30 rounded-card text-alert text-sm text-center font-body flex items-center justify-center gap-2"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {(status === "success" || status === "error") && (
        <Button size="md" variant="outline" onClick={startRecording} disabled={disabled}>
          <RotateCcw className="w-4 h-4" />
          {status === "error" ? "Try again" : "Record again"} · <Ur>دوبارہ</Ur>
        </Button>
      )}

      {showUploadFallback && status !== "recording" && status !== "processing" && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
            disabled={disabled}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[48px] flex-wrap items-center justify-center gap-x-2.5 gap-y-0 rounded-pill bg-mustard-light px-5 py-2 text-[15px] sm:text-base font-semibold text-mustard-dark whitespace-nowrap hover:bg-mustard/30 disabled:opacity-50 font-body transition-colors"
          >
            <UploadCloud className="w-5 h-5 shrink-0" />
            Or upload a voice note
            <span className="opacity-50" aria-hidden="true">
              ·
            </span>
            <Ur>وائس نوٹ بھیجیں</Ur>
          </button>
        </div>
      )}

      {audioUrl && status === "success" && (
        <div className="w-full pt-1">
          <audio controls className="w-full rounded-card" src={audioUrl} />
        </div>
      )}
    </div>
  );
}
