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

  const statusLabels: Record<RecordingStatus, string> = {
    idle: "Tap the mic and speak",
    recording: "Tap to stop",
    processing: "Processing...",
    success: "Recorded",
    error: "Error",
  };

  const statusColors: Record<RecordingStatus, string> = {
    idle: "text-text-muted",
    recording: "text-alert",
    processing: "text-leaf",
    success: "text-leaf",
    error: "text-alert",
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      <div
        className={`flex items-center justify-center gap-4 py-2 ${
          status === "recording" ? "flex-col sm:flex-row sm:flex-wrap" : "flex-row"
        }`}
      >
        {/* The big circle is itself a button (start / stop): easier to find and hit than the text button below. */}
        <button
          type="button"
          onClick={status === "recording" ? stopRecording : status === "idle" ? startRecording : undefined}
          disabled={disabled || (status !== "idle" && status !== "recording")}
          aria-label={status === "recording" ? "Stop recording" : "Start recording"}
          className={`w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 relative disabled:cursor-default ${
            status === "recording"
              ? "bg-alert/10 border-[3px] border-alert"
              : status === "processing"
                ? "bg-leaf/10 border-[3px] border-leaf-hover"
                : status === "success"
                  ? "bg-leaf/10 border-[3px] border-leaf-hover"
                  : status === "error"
                    ? "bg-alert/10 border-[3px] border-alert"
                    : "bg-brand border-[3px] border-brand hover:bg-brand-hover"
          }`}
        >
          {status === "recording" && <span className="w-6 h-6 bg-alert rounded-md animate-pulse" />}
          {status === "processing" && <Loader2 className="h-9 w-9 text-leaf animate-spin" />}
          {status === "success" && <Check className="w-9 h-9 text-leaf stroke-[2.5]" />}
          {status === "error" && <AlertCircle className="w-9 h-9 text-alert" />}
          {status === "idle" && <Mic className="w-11 h-11 text-white" />}
        </button>

        {status !== "recording" && (
          <p className={`min-w-0 flex-1 text-base sm:text-lg font-semibold font-body ${statusColors[status]}`}>
            {statusLabels[status]}
            {status === "success" && (
              <span className="ml-2.5 text-sm tabular-nums font-bold text-leaf-hover">{formatTime(duration)}</span>
            )}
          </p>
        )}

        {status === "recording" && (
          <div className="w-full max-w-sm mt-3 space-y-3 animate-in fade-in duration-200">
            {/* Live animated waveform visualizer */}
            <WaveformVisualizer active={true} color="alert" />

            {/* Audio Recording Progress Bar */}
            <div className="bg-paper-card p-3.5 rounded-card border border-line-strong">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="flex items-center gap-2 text-alert font-medium">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-alert opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-alert"></span>
                  </span>
                  <span>Recording Voice / آواز سن رہے ہیں...</span>
                </span>
                <span className="tabular-nums text-sm font-bold text-alert">{formatTime(duration)}</span>
              </div>

              {/* Progress bar */}
              <div
                className="w-full h-2 bg-paper-card border border-line-strong/60 rounded-sm overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.min(100, Math.round((duration / 60) * 100))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Recording progress"
              >
                <div
                  className="h-full bg-brand transition-all duration-300 relative"
                  style={{ width: `${Math.min(100, Math.max(6, (duration / 60) * 100))}%` }}
                ></div>
              </div>

              <div className="flex justify-between items-center text-[11px] text-text-muted mt-2 font-body">
                <span>Speak naturally in Urdu / Roman Urdu</span>
                <span className="tabular-nums">{duration}s / ~60s</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          className="p-3.5 bg-alert-light border border-alert/30 rounded-card text-alert text-sm text-center font-body flex items-center justify-center gap-2"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uploadError && (
        <div
          className="p-3.5 bg-alert-light border border-alert/30 rounded-card text-alert text-sm text-center font-body flex items-center justify-center gap-2"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {(status === "success" || status === "error") && (
        <div className="flex">
          <Button size="md" variant="outline" onClick={startRecording} disabled={disabled}>
            <RotateCcw className="w-4 h-4" />
            {status === "error" ? "Try again" : "Record again"} / <Ur>دوبارہ</Ur>
          </Button>
        </div>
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
            className="inline-flex min-h-[44px] items-center gap-2 text-sm text-text-muted underline underline-offset-4 hover:text-text disabled:opacity-50 font-body"
          >
            <UploadCloud className="w-4 h-4" />
            Or upload a voice note
          </button>
        </div>
      )}

      {audioUrl && status === "success" && (
        <div className="pt-2">
          <audio controls className="w-full rounded-card" src={audioUrl} />
        </div>
      )}
    </div>
  );
}
