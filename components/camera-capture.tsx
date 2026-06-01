"use client";

import { Camera, ImagePlus, RefreshCcw, RotateCcw, Upload, Video } from "lucide-react";
import { useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useCamera } from "@/hooks/use-camera";

type CameraCaptureProps = {
  onCapture: (imageBase64: string) => void;
  onClear: () => void;
};

export function CameraCapture({ onCapture, onClear }: CameraCaptureProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    videoRef,
    canvasRef,
    capturedImage,
    error,
    isCameraReady,
    isStarting,
    captureImage,
    clearImage,
    setImageFromFile,
    startCamera
  } = useCamera();

  const handleCapture = () => {
    captureImage();
  };

  const handleUseCapturedImage = () => {
    if (capturedImage) {
      onCapture(capturedImage);
    }
  };

  const handleRetake = () => {
    clearImage();
    onClear();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    await setImageFromFile(file);
    onClear();
    event.target.value = "";
  };

  return (
    <section
      aria-labelledby="camera-heading"
      className="grid gap-5 rounded-lg border-2 border-foreground bg-card p-4 shadow-[8px_8px_0_hsl(var(--secondary))] sm:p-6"
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
          Step 1
        </p>
        <h2 id="camera-heading" className="mt-1 text-2xl font-bold">
          Capture Braille
        </h2>
      </div>

      {error ? (
        <Alert title="Camera issue" tone="error">
          {error}
        </Alert>
      ) : null}

      <div className="overflow-hidden rounded-md border-2 border-foreground bg-secondary">
        {capturedImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={capturedImage}
            alt="Captured Braille preview"
            className="aspect-[4/3] w-full object-cover"
          />
        ) : (
          <div className="relative aspect-[4/3] w-full bg-secondary">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              autoPlay
              muted
              playsInline
              aria-label="Live camera preview"
            />
            {!isCameraReady ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-secondary p-6 text-center text-secondary-foreground">
                <Video aria-hidden="true" size={44} />
                <p className="max-w-sm text-xl font-bold leading-7">
                  Start the camera to trigger your browser permission prompt.
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={(event) => void handleFileChange(event)}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {capturedImage ? (
          <>
            <Button type="button" size="lg" onClick={handleUseCapturedImage}>
              <Camera aria-hidden="true" size={24} />
              Translate Image
            </Button>
            <Button type="button" size="lg" variant="outline" onClick={handleRetake}>
              <RotateCcw aria-hidden="true" size={24} />
              Retake or Replace
            </Button>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              className="sm:col-span-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus aria-hidden="true" size={24} />
              Upload Different Image
            </Button>
          </>
        ) : !isCameraReady ? (
          <>
            <Button
              type="button"
              size="lg"
              onClick={() => void startCamera()}
              disabled={isStarting}
            >
              <Video aria-hidden="true" size={24} />
              {isStarting ? "Requesting Permission" : "Start Camera"}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="accent"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" size={24} />
              Upload Image
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="lg"
              onClick={handleCapture}
              disabled={!isCameraReady || isStarting}
            >
              <Camera aria-hidden="true" size={24} />
              {isStarting ? "Starting Camera" : "Capture Image"}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => void startCamera()}
              disabled={isStarting}
            >
              <RefreshCcw aria-hidden="true" size={24} />
              Restart Camera
            </Button>
            <Button
              type="button"
              size="lg"
              variant="accent"
              className="sm:col-span-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" size={24} />
              Upload Image Instead
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
