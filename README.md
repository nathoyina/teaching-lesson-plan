# Classroom Slides

A browser-based tool for teachers to plan lessons as slide-style HTML for physical classrooms. It follows **Engage → Explore → Apply**, uses Singapore **Primary / Secondary** levels, and stores data **locally in this browser** (no accounts in this version).

## Local development

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

`npm run build` outputs static files to `dist/` suitable for any static host.

## Export for the classroom

Open a lesson in the editor and use **Export student HTML**. The file is the **student slide deck** (all slides you added under “Student slides”), not the Engage / Explore / Apply lesson plan. It is a **single self-contained HTML** document with embedded styles. **Insert image** on a slide embeds pictures (as data in the file), similar to pasting pictures in PowerPoint — no separate image files to carry. Copy the HTML to a USB drive or school machine and open it in a browser. Use **arrow keys** or **space** to move between slides. Very large images increase file size and browser storage use (about **5 MB per image** max).

The **lesson plan** (three phases) stays in the app for your planning; only **student slides** are exported and shown in **Present** mode.

## Data

Profile and lessons are saved in **localStorage** under the key `teaching-lesson-plan:v1`. Clearing site data will remove them—use exported HTML as a backup.

## AI drafts (Google Gemini)

The lesson editor can **generate** Engage / Explore / Apply content with **Gemini**. Configure under **Profile → AI**.

**Recommended (local dev):** turn on **Use dev server proxy** and keep your API key out of the browser:

1. Install [`@chainlink/env-enc`](https://www.npmjs.com/package/@chainlink/env-enc) (already a dev dependency).
2. Run `npx env-enc set-pw` once per terminal session (or set `ENV_ENC_PASSWORD` if you use that flow).
3. Run `npx env-enc set` and add `GEMINI_API_KEY` with your key from [Google AI Studio](https://aistudio.google.com/apikey).
4. Start the app with `npm run dev`. Vite loads `.env.enc` via `envEnc.config()` and injects the key into the `/gemini-api` proxy.

Alternatively, add `GEMINI_API_KEY=` to **`.env.local`** (gitignored) for plain local env without encryption.

**Production:** static hosting has no proxy—use a small backend to call Gemini, or paste a key in Profile (stored in localStorage; not ideal for shared machines).
