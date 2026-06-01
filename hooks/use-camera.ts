"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type UseCameraResult = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  capturedImage: string | null;
  error: string | null;
  isCameraReady: boolean;
  isStarting: boolean;
  captureImage: () => void;
  clearImage: () => void;
  setImageFromFile: (file: File) => Promise<void>;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
};

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support camera access.");
      return;
    }

    setIsStarting(true);
    setError(null);

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraReady(true);
    } catch (cameraError) {
      const message =
        cameraError instanceof DOMException &&
        (cameraError.name === "NotAllowedError" ||
          cameraError.name === "PermissionDeniedError")
          ? "Camera permission was denied. Enable camera access and try again."
          : "Unable to start the camera. Check your device and browser permissions.";

      setError(message);
      setIsCameraReady(false);
    } finally {
      setIsStarting(false);
    }
  }, [stopCamera]);

  const captureImage = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !isCameraReady) {
      setError("Camera is not ready yet.");
      return;
    }

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      setError("Camera preview is unavailable. Please try again.");
      return;
    }

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) {
      setError("Could not capture from the camera.");
      return;
    }

    context.drawImage(video, 0, 0, width, height);
    setCapturedImage(canvas.toDataURL("image/jpeg", 0.92));
    setError(null);
  }, [isCameraReady]);

  const clearImage = useCallback(() => {
    setCapturedImage(null);
    setError(null);
  }, []);

  const setImageFromFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }

    const reader = new FileReader();

    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
          return;
        }

        reject(new Error("Could not read the uploaded image."));
      };
      reader.onerror = () => reject(new Error("Could not read the uploaded image."));
      reader.readAsDataURL(file);
    });

    setCapturedImage(dataUrl);
    setError(null);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return {
    videoRef,
    canvasRef,
    capturedImage,
    error,
    isCameraReady,
    isStarting,
    captureImage,
    clearImage,
    setImageFromFile,
    startCamera,
    stopCamera
  };
}
