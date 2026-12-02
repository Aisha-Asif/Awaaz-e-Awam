"use client";

// ImageCapture: photograph or upload a form — rear camera via getUserMedia, still capture to a File,
// preview with replace/retake.
import { useRef, useState, useCallback, useEffect } from "react";
import { Camera, UploadCloud, X, RotateCcw, Check, AlertCircle, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Ur } from "@/components/Ur";

interface ImageCaptureProps {
  onImageCapture: (file: File) => void;
  onError?: (error: Error) => void;
  disabled?: boolean;
  maxSizeMB?: number;
}

export function ImageCapture({ onImageCapture, onError, disabled = false, maxSizeMB = 10 }: ImageCaptureProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stops all camera tracks and closes the live view.
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  // Requests the rear camera and opens the live view.
  const startCamera = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      streamRef.current = stream;
      // Set camera open FIRST so the video element renders
      setIsCameraOpen(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Camera access denied. Please allow camera permission or upload an image file.");
      } else {
        setError("Could not access camera. Please try uploading an image file.");
      }
      onError?.(err instanceof Error ? err : new Error("Unknown error"));
    }
  }, [onError]);

  // Attach stream to video element once it's mounted
  useEffect(() => {
    if (isCameraOpen && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isCameraOpen]);

  // Validates an uploaded image, then sets the preview + file.
  const handleFileSelect = useCallback(
    (selectedFile: File) => {
      setError(null);

      if (!selectedFile.type.startsWith("image/")) {
        setError("Please select a valid image.");
        return;
      }

      if (selectedFile.size > maxSizeMB * 1024 * 1024) {
        setError(`File size must be less than ${maxSizeMB}MB.`);
        return;
      }

      const url = URL.createObjectURL(selectedFile);
      setPreview(url);
      setFile(selectedFile);
    },
    [maxSizeMB],
  );

  // Grabs one video frame, emits it as a JPEG File, and closes the camera.
  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      setError("Camera not available. Please try again.");
      return;
    }

    setIsCapturing(true);
    setError(null);

    // Check if video is ready
    if (video.readyState < 2) {
      setError("Camera is not ready yet. Please wait a moment and try again.");
      setIsCapturing(false);
      return;
    }

    // Validate video dimensions
    if (video.videoWidth <= 0 || video.videoHeight <= 0) {
      setError("Camera is not ready yet. Please wait a moment and try again.");
      setIsCapturing(false);
      return;
    }

    // Create canvas dynamically if ref is null
    let canvas = canvasRef.current;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvasRef.current = canvas;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      setError("Unable to capture the image. Please try again.");
      setIsCapturing(false);
      return;
    }

    // Set canvas dimensions to video dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw the current video frame
    try {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
    } catch {
      setError("Unable to capture the image. Please try again.");
      setIsCapturing(false);
      return;
    }

    // Convert canvas to blob
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          setError("Unable to create the captured image. Please try again.");
          setIsCapturing(false);
          return;
        }

        const capturedFile = new File([blob], `form-${Date.now()}.jpg`, { type: "image/jpeg" });

        // Stop camera AFTER capturing the image
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        setIsCameraOpen(false);

        // Set the captured image
        handleFileSelect(capturedFile);
        setIsCapturing(false);
      },
      "image/jpeg",
      0.9,
    );
  }, [handleFileSelect]);

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = event.target.files?.[0];
      if (selectedFile) {
        handleFileSelect(selectedFile);
      }
    },
    [handleFileSelect],
  );

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const removeImage = useCallback(() => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setFile(null);
  }, [preview]);

  const submitImage = useCallback(() => {
    if (file) {
      onImageCapture(file);
    }
  }, [file, onImageCapture]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files?.[0];
      if (droppedFile) {
        handleFileSelect(droppedFile);
      }
    },
    [handleFileSelect],
  );

  return (
    <div className="w-full space-y-4">
      {isCameraOpen && (
        <div className="rounded-card border border-line-strong overflow-hidden bg-ink-2">
          <div className="relative aspect-[4/3]">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
            {/* Viewfinder guide brackets */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6 sm:p-10">
              <div className="w-full h-full border-2 border-dashed border-white/60 rounded-card relative">
                <span className="absolute top-2 left-3 text-xs font-semibold text-white/90 bg-black/40 px-2 py-0.5 rounded">
                  Fit the whole form inside the frame
                </span>
              </div>
            </div>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-auto bg-ink/85 px-3 py-2 rounded-card">
              <Button
                variant="ghost"
                size="sm"
                onClick={stopCamera}
                disabled={isCapturing}
                className="text-on-ink hover:text-white"
              >
                Cancel <Ur>منسوخ</Ur>
              </Button>
              <Button variant="leaf" size="md" onClick={capturePhoto} disabled={isCapturing} className="px-6">
                <Camera className="w-4 h-4" />
                {isCapturing ? "Taking photo..." : "Take photo"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {!isCameraOpen && !preview && (
        <div className="space-y-4">
          <div className="grid gap-3">
            <button
              type="button"
              onClick={startCamera}
              disabled={disabled}
              className="flex w-full items-center gap-4 min-h-[80px] pl-3 pr-6 py-3 rounded-pill bg-brand text-white text-left shadow-soft hover:bg-brand-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Camera className="w-7 h-7" />
              </span>
              <span className="flex flex-col">
                <span className="font-urdu text-xl leading-[1.9]" lang="ur">
                  کیمرہ کھولیں
                </span>
                <span className="font-semibold">Take a photo</span>
              </span>
            </button>

            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleUploadClick();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleUploadClick}
              className={`flex w-full items-center gap-4 min-h-[76px] px-5 py-3 rounded-card border-[1.5px] border-dashed text-left cursor-pointer transition-colors ${
                isDragging ? "border-brand bg-brand-light" : "border-line-strong bg-paper-card hover:border-ink"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                className="hidden"
                disabled={disabled}
              />
              <UploadCloud className="w-7 h-7 shrink-0 text-brand" />
              <span className="flex flex-col">
                <span className="font-semibold text-text">Choose a photo from your phone</span>
                <span className="text-sm text-text-muted">Or drop an image here</span>
              </span>
            </div>
          </div>

          <div className="text-sm text-text-muted font-body flex items-start gap-2.5">
            <ImageIcon className="w-4 h-4 text-leaf-hover shrink-0 mt-0.5" />
            <span>Lay the form flat in good light, and make sure every box and heading is in the photo.</span>
          </div>
        </div>
      )}

      {preview && !isCameraOpen && (
        <div className="rounded-card border border-line-strong overflow-hidden bg-paper-card">
          <div className="relative aspect-[4/3] bg-paper-subtle flex items-center justify-center">
            <img src={preview} alt="Form preview" className="w-full h-full object-contain p-3" />
            <div className="absolute top-3 right-3 flex gap-2">
              <button
                type="button"
                onClick={removeImage}
                className="bg-ink/80 text-white p-2 rounded-full hover:bg-ink transition-colors"
                title="Remove image"
                aria-label="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  startCamera();
                }}
                className="bg-ink/80 text-white p-2 rounded-full hover:bg-ink transition-colors"
                title="Retake photo"
                aria-label="Retake photo"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="p-4 bg-paper-card border-t border-line flex items-center justify-between gap-3">
            <Button variant="outline" size="sm" onClick={removeImage}>
              Choose another photo <Ur>دوسری تصویر</Ur>
            </Button>
            <Button variant="leaf" size="md" onClick={submitImage} disabled={disabled}>
              <Check className="w-4 h-4" />
              Read this form <Ur>فارم پڑھیں</Ur>
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          className="p-3.5 bg-alert-light border border-alert/30 rounded-card text-alert text-sm text-center font-body flex items-center justify-center gap-2"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
