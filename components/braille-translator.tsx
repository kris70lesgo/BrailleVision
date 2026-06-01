"use client";

import { Eye, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { CameraCapture } from "@/components/camera-capture";
import { ResultPanel } from "@/components/result-panel";

type TranslateResponse = {
  text?: string;
  error?: string;
  detail?: string;
  model?: string;
  provider?: string;
};

export function BrailleTranslator() {
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [translatedText, setTranslatedText] = useState("");
  const [translationSource, setTranslationSource] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const translateImage = async (image: string) => {
    setImageBase64(image);
    setTranslatedText("");
    setTranslationSource("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ imageBase64: image })
      });

      const data = (await response.json()) as TranslateResponse;

      if (!response.ok) {
        throw new Error(data.error || "API failure. Please try again.");
      }

      if (!data.text?.trim()) {
        throw new Error("Invalid response. No translated text was returned.");
      }

      setTranslatedText(data.text.trim());
      setTranslationSource(
        [data.provider, data.model].filter(Boolean).join(" / ")
      );
    } catch (translateError) {
      setError(
        translateError instanceof Error
          ? translateError.message
          : "Unable to translate the captured image."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearAll = () => {
    setImageBase64(null);
    setTranslatedText("");
    setTranslationSource("");
    setError(null);
  };

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8">
        <header className="grid gap-5 border-b-2 border-foreground pb-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-3 rounded-md border-2 border-foreground bg-accent px-4 py-2 text-sm font-bold text-accent-foreground">
              <Eye aria-hidden="true" size={20} />
              Vision-assisted Braille reader
            </div>
            <h1 className="text-5xl font-bold leading-none text-foreground sm:text-6xl lg:text-7xl">
              BrailleVision
            </h1>
            <p className="mt-4 max-w-3xl text-2xl font-bold leading-tight text-primary">
              Real-time Physical Braille to English Translator
            </p>
          </div>
          <div className="flex max-w-sm items-center gap-3 rounded-md border-2 border-foreground bg-white p-4 text-base font-bold">
            <ShieldCheck className="shrink-0 text-primary" aria-hidden="true" />
            Photos are sent only when you press Translate Image.
          </div>
        </header>

        {error ? (
          <Alert title="Translation issue" tone="error">
            {error}
          </Alert>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <CameraCapture onCapture={translateImage} onClear={clearAll} />
          <ResultPanel
            translatedText={translatedText}
            translationSource={translationSource}
            isLoading={isLoading}
            onClear={clearAll}
          />
        </div>

        <footer className="flex flex-col gap-2 rounded-md border-2 border-foreground bg-secondary p-4 text-secondary-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold">Built for high-contrast, touch-first use.</p>
          <p className="text-sm">
            {imageBase64 ? "Image ready for translation." : "Camera preview active."}
          </p>
        </footer>
      </div>
    </main>
  );
}
