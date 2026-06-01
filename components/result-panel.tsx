"use client";

import { Check, Clipboard, Loader2, Trash2, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/use-speech";

type ResultPanelProps = {
  translatedText: string;
  translationSource: string;
  isLoading: boolean;
  onClear: () => void;
};

export function ResultPanel({
  translatedText,
  translationSource,
  isLoading,
  onClear
}: ResultPanelProps) {
  const [copied, setCopied] = useState(false);
  const { isSpeaking, isSupported, speak, stop } = useSpeech();

  const hasText = translatedText.trim().length > 0;

  const handleCopy = async () => {
    if (!hasText) {
      return;
    }

    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      stop();
      return;
    }

    speak(translatedText);
  };

  return (
    <section
      aria-labelledby="result-heading"
      aria-live="polite"
      className="grid gap-5 rounded-lg border-2 border-foreground bg-card p-4 shadow-[8px_8px_0_hsl(var(--primary))] sm:p-6"
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
          Step 2
        </p>
        <h2 id="result-heading" className="mt-1 text-2xl font-bold">
          English Translation
        </h2>
      </div>

      <div className="min-h-48 rounded-md border-2 border-foreground bg-white p-5 text-xl leading-9 text-foreground">
        {isLoading ? (
          <div className="flex min-h-36 items-center gap-3 font-bold text-primary">
            <Loader2 className="animate-spin" aria-hidden="true" size={26} />
            Translating Braille
          </div>
        ) : hasText ? (
          <div className="grid gap-3">
            <p>{translatedText}</p>
            {translationSource ? (
              <p className="text-sm font-bold text-muted-foreground">
                API: {translationSource}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground">
            Capture a clear, close photo of Braille dots to begin.
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Button
          type="button"
          variant="accent"
          size="lg"
          onClick={handleSpeak}
          disabled={!hasText || !isSupported || isLoading}
        >
          {isSpeaking ? (
            <VolumeX aria-hidden="true" size={24} />
          ) : (
            <Volume2 aria-hidden="true" size={24} />
          )}
          {isSpeaking ? "Stop" : "Speak"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => void handleCopy()}
          disabled={!hasText || isLoading}
        >
          {copied ? (
            <Check aria-hidden="true" size={24} />
          ) : (
            <Clipboard aria-hidden="true" size={24} />
          )}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => {
            stop();
            onClear();
          }}
          disabled={isLoading && !hasText}
        >
          <Trash2 aria-hidden="true" size={24} />
          Clear
        </Button>
      </div>
    </section>
  );
}
