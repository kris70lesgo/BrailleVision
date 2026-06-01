# BrailleVision

BrailleVision is a production-ready Next.js 15 App Router application that captures a photo of physical Braille, sends it to an OpenRouter vision model, translates the Braille into English, and can read the result aloud with the browser Speech Synthesis API.

## Features

- Live camera preview with `navigator.mediaDevices.getUserMedia()`
- Capture, retake, and preview image workflow
- Server-side OpenRouter integration at `/api/translate`
- Gemini API fallback when OpenRouter is unavailable or returns a low-confidence result
- Default model: `google/gemma-4-31b-it:free`
- Base64 image upload to OpenRouter vision chat completions
- Loading, copy, clear, and speech output controls
- Camera permission, missing image, API, and invalid response handling
- Mobile responsive, high-contrast, accessibility-focused UI

## Tech Stack

- Next.js 15 App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-style components
- OpenRouter API
- React hooks
- Browser Speech Synthesis API

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create your local environment file:

```bash
cp .env.example .env.local
```

3. Add your API keys to `.env.local`:

```bash
OPENROUTER_API_KEY=your_openrouter_key_here
OPENROUTER_MODEL=google/gemma-4-31b-it:free
GEMINI_API_KEY=your_gemini_key_here
GEMINI_MODEL=gemini-2.5-flash
```

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000).

Camera access requires a secure context. `localhost` works in modern browsers; production deployments should use HTTPS.

## API Route

`POST /api/translate`

Request body:

```json
{
  "imageBase64": "data:image/jpeg;base64,...",
  "model": "google/gemma-4-31b-it:free",
  "provider": "openrouter"
}
```

The `model` and `provider` fields are optional. Use `"provider": "gemini"` to force Gemini for a request.

## Production Notes

- Keep `OPENROUTER_API_KEY` server-side only.
- Deploy behind HTTPS so camera permissions work reliably.
- Consider adding rate limiting before public launch.
- Use a model with strong vision capability for best Braille recognition quality.

## Future Roadmap

- Real-time video translation
- Multi-language output
- Offline Braille recognition
- Fine-tuned Braille vision model
