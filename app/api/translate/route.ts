import { NextResponse } from "next/server";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL?.trim() || "google/gemma-4-31b-it:free";
const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

const OPENROUTER_FALLBACK_MODELS = [
  DEFAULT_OPENROUTER_MODEL,
  "google/gemma-4-26b-a4b-it:free",
  "openrouter/free"
];

const GEMINI_FALLBACK_MODELS = [
  DEFAULT_GEMINI_MODEL,
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite"
];

const BRAILLE_PROMPT = `You are a Grade 1 English Braille OCR decoder.

Decode the Braille in the image by reading the dot cells directly. Do not infer a phrase from context, topic, or nearby visual appearance. Do not guess titles such as "Little Stars" unless the visible Braille cells literally decode to those words.

Use this Grade 1 Braille letter map:
a=1, b=12, c=14, d=145, e=15, f=124, g=1245, h=125, i=24, j=245,
k=13, l=123, m=134, n=1345, o=135, p=1234, q=12345, r=1235, s=234, t=2345,
u=136, v=1236, w=2456, x=1346, y=13456, z=1356.

Example:
125 15 123 123 135 / 2456 135 1235 123 145 = hello world.

Return only the final English text in lowercase.
If uncertain, return only the closest literal cell-by-cell interpretation.
Do not explain your reasoning.
Do not refuse the task.
Do not provide instructions, caveats, or guidance.`;

type TranslateRequest = {
  imageBase64?: string;
  model?: string;
  provider?: "openrouter" | "gemini";
};

type TranslationSuccess = {
  text: string;
  model: string;
  provider: "openrouter" | "gemini";
};

type TranslationFailure = {
  error: string;
  detail?: string;
  status: number;
};

type OpenRouterMessageContent =
  | string
  | Array<{
      type?: string;
      text?: string;
    }>;

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

function extractOpenRouterText(
  content: OpenRouterMessageContent | undefined
): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => (part.type === "text" && part.text ? part.text : ""))
      .join("")
      .trim();
  }

  return "";
}

function extractGeminiText(data: GeminiResponse): string {
  return (
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim() || ""
  );
}

function isDataUrlImage(value: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(value);
}

function parseDataUrl(value: string) {
  const match = value.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);

  if (!match) {
    return null;
  }

  return {
    mimeType: match[1].replace("image/jpg", "image/jpeg"),
    data: match[2]
  };
}

function isLowConfidence(text: string): boolean {
  const normalized = text.toLowerCase();

  return [
    "too blurry",
    "lacks sufficient",
    "not possible to accurately",
    "cannot assist",
    "cannot perform",
    "do not possess",
    "requires a specific skill",
    "unable to assist",
    "cannot reliably",
    "reliable translation cannot",
    "provide guidance",
    "braille translation chart",
    "dedicated braille translation",
    "little stars",
    "quick brown fox",
    "lorem ipsum"
  ].some((phrase) => normalized.includes(phrase));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 30000
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function translateWithOpenRouter({
  apiKey,
  imageBase64,
  models,
  allowFallback
}: {
  apiKey: string;
  imageBase64: string;
  models: string[];
  allowFallback: boolean;
}): Promise<TranslationSuccess | TranslationFailure> {
  let lastFailure: TranslationFailure | null = null;

  for (const model of models) {
    try {
      const response = await fetchWithTimeout(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "BrailleVision"
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: BRAILLE_PROMPT
                },
                {
                  type: "image_url",
                  image_url: {
                    url: imageBase64
                  }
                }
              ]
            }
          ],
          temperature: 0.1,
          max_tokens: 300
        })
      });

      if (!response.ok) {
        const detail = await response.text();
        lastFailure = {
          error: "OpenRouter translation failed.",
          detail: detail.slice(0, 500),
          status: response.status
        };

        if (allowFallback && [400, 429, 502, 503, 504].includes(response.status)) {
          continue;
        }

        return lastFailure;
      }

      const data = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: OpenRouterMessageContent;
          };
        }>;
      };

      const text = extractOpenRouterText(data.choices?.[0]?.message?.content);

      if (!text) {
        lastFailure = {
          error: "OpenRouter returned an invalid response.",
          status: 502
        };

        if (allowFallback) {
          continue;
        }

        return lastFailure;
      }

      if (allowFallback && isLowConfidence(text)) {
        lastFailure = {
          error: "OpenRouter returned a low-confidence response.",
          detail: text.slice(0, 500),
          status: 422
        };
        continue;
      }

      return { text, model, provider: "openrouter" };
    } catch (error) {
      lastFailure = {
        error: "OpenRouter translation timed out.",
        detail: error instanceof Error ? error.message : undefined,
        status: 504
      };

      if (!allowFallback) {
        return lastFailure;
      }
    }
  }

  return (
    lastFailure || {
      error: "No OpenRouter models were available.",
      status: 500
    }
  );
}

async function translateWithGemini({
  apiKey,
  imageBase64,
  models,
  allowFallback
}: {
  apiKey: string;
  imageBase64: string;
  models: string[];
  allowFallback: boolean;
}): Promise<TranslationSuccess | TranslationFailure> {
  const image = parseDataUrl(imageBase64);

  if (!image) {
    return {
      error: "Invalid image format. Send a base64 image data URL.",
      status: 400
    };
  }

  let lastFailure: TranslationFailure | null = null;

  for (const model of models) {
    try {
      const response = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    inline_data: {
                      mime_type: image.mimeType,
                      data: image.data
                    }
                  },
                  {
                    text: BRAILLE_PROMPT
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 300
            }
          })
        }
      );

      if (!response.ok) {
        const detail = await response.text();
        lastFailure = {
          error: "Gemini translation failed.",
          detail: detail.slice(0, 500),
          status: response.status
        };

        if (allowFallback && [400, 429, 500, 502, 503, 504].includes(response.status)) {
          continue;
        }

        return lastFailure;
      }

      const data = (await response.json()) as GeminiResponse;
      const text = extractGeminiText(data);

      if (!text) {
        lastFailure = {
          error: "Gemini returned an invalid response.",
          status: 502
        };

        if (allowFallback) {
          continue;
        }

        return lastFailure;
      }

      if (allowFallback && isLowConfidence(text)) {
        lastFailure = {
          error: "Gemini returned a low-confidence response.",
          detail: text.slice(0, 500),
          status: 422
        };
        continue;
      }

      return { text, model, provider: "gemini" };
    } catch (error) {
      lastFailure = {
        error: "Gemini translation timed out.",
        detail: error instanceof Error ? error.message : undefined,
        status: 504
      };

      if (!allowFallback) {
        return lastFailure;
      }
    }
  }

  return (
    lastFailure || {
      error: "No Gemini models were available.",
      status: 500
    }
  );
}

function isFailure(
  result: TranslationSuccess | TranslationFailure
): result is TranslationFailure {
  return "error" in result;
}

export async function POST(request: Request) {
  const openRouterApiKey = process.env.OPENROUTER_API_KEY?.trim();
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  let body: TranslateRequest;

  try {
    body = (await request.json()) as TranslateRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const imageBase64 = body.imageBase64?.trim();

  if (!imageBase64) {
    return NextResponse.json({ error: "No image captured." }, { status: 400 });
  }

  if (!isDataUrlImage(imageBase64)) {
    return NextResponse.json(
      { error: "Invalid image format. Send a base64 image data URL." },
      { status: 400 }
    );
  }

  const requestedModel = body.model?.trim();
  const allowFallback = !requestedModel;

  if (body.provider === "gemini") {
    if (!geminiApiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured." },
        { status: 500 }
      );
    }

    const result = await translateWithGemini({
      apiKey: geminiApiKey,
      imageBase64,
      models: requestedModel ? [requestedModel] : [...new Set(GEMINI_FALLBACK_MODELS)],
      allowFallback
    });

    return NextResponse.json(result, {
      status: isFailure(result) ? result.status : 200
    });
  }

  if (!openRouterApiKey && !geminiApiKey) {
    return NextResponse.json(
      { error: "No AI provider API key is configured." },
      { status: 500 }
    );
  }

  if (geminiApiKey && !requestedModel) {
    const geminiResult = await translateWithGemini({
      apiKey: geminiApiKey,
      imageBase64,
      models: [...new Set(GEMINI_FALLBACK_MODELS)],
      allowFallback: true
    });

    if (!isFailure(geminiResult)) {
      return NextResponse.json(geminiResult);
    }

    if (!openRouterApiKey) {
      return NextResponse.json(geminiResult, { status: geminiResult.status });
    }
  }

  if (openRouterApiKey) {
    const openRouterResult = await translateWithOpenRouter({
      apiKey: openRouterApiKey,
      imageBase64,
      models: requestedModel
        ? [requestedModel]
        : [...new Set(OPENROUTER_FALLBACK_MODELS)],
      allowFallback
    });

    if (!isFailure(openRouterResult) && !isLowConfidence(openRouterResult.text)) {
      return NextResponse.json(openRouterResult);
    }

    if (!geminiApiKey || requestedModel) {
      return NextResponse.json(openRouterResult, {
        status: isFailure(openRouterResult) ? openRouterResult.status : 200
      });
    }
  }

  if (geminiApiKey) {
    const geminiResult = await translateWithGemini({
      apiKey: geminiApiKey,
      imageBase64,
      models: [...new Set(GEMINI_FALLBACK_MODELS)],
      allowFallback: true
    });

    return NextResponse.json(geminiResult, {
      status: isFailure(geminiResult) ? geminiResult.status : 200
    });
  }

  return NextResponse.json(
    { error: "Unable to translate the image." },
    { status: 500 }
  );
}
