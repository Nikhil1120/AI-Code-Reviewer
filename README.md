# AI Code Reviewer

A full-stack, AI-powered code review platform. Paste or upload code in JavaScript, TypeScript, JSX/TSX, Python, Java or C++ and get a streamed review that flags bugs, security issues, performance problems, and best-practice violations — with refactored code suggestions.

Built with **Next.js (App Router)**, **Monaco Editor**, **Firebase Auth & Firestore**, and the **Vercel AI SDK** with **Google Gemini**.

> Works out of the box with no API keys (demo mode). Drop in a Gemini key + Firebase config to enable real AI and cloud-synced history.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Folder structure](#folder-structure)
4. [Quick start](#quick-start)
5. [Configuring Google Gemini](#configuring-google-gemini)
6. [Configuring Firebase](#configuring-firebase)
7. [How it works](#how-it-works)
8. [Routes](#routes)
9. [API workflow](#api-workflow)
10. [Adding new AI modes / languages](#adding-new-ai-modes--languages)
11. [Deploying to Vercel](#deploying-to-vercel)
12. [Troubleshooting](#troubleshooting)
13. [Future enhancements](#future-enhancements)

---

## Features

**Authentication**
- Email/password sign-up, log-in, log-out
- Protected routes (`/review`, `/history`, `/dashboard`)
- Firebase Auth when configured, automatic localStorage-based mock fallback

**AI code analysis**
- Bugs & correctness issues
- Security vulnerabilities (injection, XSS, secrets, weak crypto, broken auth)
- Performance issues (complexity, allocations, blocking I/O, N+1)
- Best-practice / readability suggestions
- Refactored code in a single fenced code block

**Four AI review modes**
- **Beginner Friendly** — patient, mentor-style explanations
- **Senior Developer** — terse, opinionated, architectural notes
- **Security Expert** — focuses on vulnerabilities, severity-ranked
- **Performance Optimization** — focuses on hot-paths, complexity, async

**Editor**
- Monaco Editor (the same engine that powers VS Code)
- Languages: JavaScript, TypeScript, JSX, TSX, Python, Java, C++
- Live theme switching (dark / light)
- Wraps long lines, smooth scrolling, 2-space tabs

**Persistence**
- Save any review to history
- Per-user history (Firestore when configured, localStorage otherwise)
- Search by title / language / mode / code content
- Delete individual entries
- Detail view shows the original code side-by-side with the AI review

**UX polish**
- Streaming AI responses (token-by-token via Fetch ReadableStream)
- Stop generation mid-stream
- Copy review to clipboard
- File upload (`.js`, `.ts`, `.tsx`, `.py`, `.java`, `.cpp`)
- Responsive layout (works on phones, tablets, laptops)
- Dark / Light theme with no FOUC

---

## Tech stack

| Layer            | Tech                                                |
| ---------------- | --------------------------------------------------- |
| Framework        | Next.js 16 (App Router) + React 19                  |
| Language         | TypeScript                                          |
| Editor           | `@monaco-editor/react`                              |
| AI               | Vercel AI SDK (`ai`) + `@ai-sdk/google` (Gemini)    |
| Auth & DB        | Firebase Auth + Firestore                           |
| Styling          | Plain CSS + CSS Modules + CSS custom properties     |
| Validation       | Zod                                                  |
| Lint             | ESLint (`next/core-web-vitals`, `next/typescript`)  |

---

## Folder structure

```
ai-code-reviewer/
├── README.md
├── package.json
├── tsconfig.json
├── next.config.ts
├── eslint.config.mjs
├── .env.local.example
└── src/
    ├── app/
    │   ├── layout.tsx                  ← Root layout · providers · navbar/footer
    │   ├── globals.css                 ← CSS variables + theme tokens
    │   ├── page.tsx                    ← Landing page (public)
    │   ├── not-found.tsx               ← 404
    │   ├── login/page.tsx              ← /login
    │   ├── signup/page.tsx             ← /signup
    │   ├── dashboard/page.tsx          ← /dashboard (protected)
    │   ├── review/page.tsx             ← /review (protected, editor + AI)
    │   ├── history/page.tsx            ← /history (protected, list + search)
    │   ├── history/[id]/page.tsx       ← /history/[id] (protected, detail)
    │   └── api/
    │       └── review/route.ts         ← POST /api/review (Gemini streaming)
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── CodeEditor.tsx              ← Monaco wrapper (client only)
    │   ├── LanguageSelector.tsx
    │   ├── ModeSelector.tsx
    │   ├── FileUpload.tsx
    │   ├── ReviewPanel.tsx             ← Markdown + copy button
    │   ├── Markdown.tsx                ← Tiny streaming-safe markdown renderer
    │   └── ProtectedRoute.tsx          ← Redirects to /login if signed out
    ├── context/
    │   ├── AuthContext.tsx             ← Subscribes to Firebase/demo auth
    │   └── ThemeContext.tsx            ← dark/light + persistence
    ├── hooks/
    │   ├── useAuth.ts
    │   └── useTheme.ts
    ├── firebase/
    │   └── config.ts                   ← Initializes Firebase if env vars exist
    ├── services/
    │   ├── auth.ts                     ← signUp / signIn / signOut / subscribe
    │   └── reviews.ts                  ← save / list / get / delete reviews
    ├── utils/
    │   ├── languages.ts                ← Supported langs + filename → langId
    │   └── prompts.ts                  ← AI mode system prompts
    └── styles/
        ├── Navbar.module.css
        ├── Footer.module.css
        ├── Auth.module.css
        ├── Review.module.css
        ├── History.module.css
        ├── Dashboard.module.css
        └── Landing.module.css
```

---

## Quick start

```bash
cd ai-code-reviewer
npm install
cp .env.local.example .env.local        # works as-is, DEMO_MODE=true by default
npm run dev                             # http://localhost:3000
```

What you can do immediately in demo mode:

- Sign up / log in (stored in your browser's `localStorage`)
- Run reviews (the AI returns a canned, streamed response)
- Save & browse reviews (stored in `localStorage`)
- Toggle dark / light mode

Then turn on real AI + cloud storage by following the next two sections.

---

## Configuring Google Gemini

1. Visit <https://aistudio.google.com/app/apikey> and create a free API key.
2. Edit `.env.local`:
   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
   DEMO_MODE=false
   ```
3. Restart `npm run dev`.

Want a different provider? Replace `@ai-sdk/google` with one of:

- `@ai-sdk/anthropic` (Claude)
- `@ai-sdk/openai` (GPT)
- `@ai-sdk/mistral`, `@ai-sdk/groq`, …

…and change the model in `src/app/api/review/route.ts`:

```ts
import { anthropic } from "@ai-sdk/anthropic";
// …
const result = streamText({
  model: anthropic("claude-3-5-sonnet-latest"),
  system: buildSystemPrompt(mode),
  prompt: buildUserPrompt(language, code),
});
```

---

## Configuring Firebase

1. Create a project at <https://console.firebase.google.com>.
2. **Authentication → Sign-in method**: enable **Email/Password**.
3. **Firestore Database**: create a database in production mode.
4. **Project settings → General → Your apps**: register a **Web app** and copy the `firebaseConfig` values.
5. Paste them into `.env.local`:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   ```
6. Add a Firestore index for the history query:
   - **Collection**: `reviews`
   - **Fields**: `uid` (ascending) + `createdAt` (descending)
   - Firestore will prompt you with a one-click link the first time the query runs.

7. Recommended Firestore security rules (production):

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /reviews/{id} {
         allow read, delete: if request.auth != null && request.auth.uid == resource.data.uid;
         allow create:       if request.auth != null && request.auth.uid == request.resource.data.uid;
       }
     }
   }
   ```

Restart `npm run dev`. The app will detect the config and switch from demo storage to Firebase automatically.

---

## How it works

```
┌─────────────────────────────────────────────────────────────┐
│                       Browser (React)                       │
│                                                             │
│   AuthProvider ──┐                                          │
│   ThemeProvider ─┤   /review → Monaco Editor + ModeSelect   │
│                  │   ↓                                      │
│                  │   fetch('/api/review', { method:'POST' })│
│                  │   ←─── streams text via ReadableStream   │
│   ReviewPanel ←──┘   live, token-by-token Markdown render   │
└───────────────────────────────────┬─────────────────────────┘
                                    │
┌───────────────────────────────────▼─────────────────────────┐
│                Next.js Server (Route Handler)               │
│                  src/app/api/review/route.ts                │
│   - Validates body with Zod                                 │
│   - Selects system prompt by AI mode                        │
│   - Calls streamText() from the Vercel AI SDK               │
│   - Returns `result.textStream` to the client               │
└───────────────────────────────────┬─────────────────────────┘
                                    │
                                    ▼
                       Google Gemini (or Claude / GPT)
```

Saved reviews follow a parallel path:

```
ReviewPanel → user clicks "Save to history"
            → services/reviews.ts → Firestore (or localStorage)
            ←   /history & /history/[id] read the same store
```

---

## Routes

| Path                 | Public | Description                                              |
| -------------------- | :----: | -------------------------------------------------------- |
| `/`                  |   ✓    | Marketing landing page                                   |
| `/signup`            |   ✓    | Email/password registration                              |
| `/login`             |   ✓    | Email/password login                                     |
| `/dashboard`         |        | Welcome card + stats + quick actions                     |
| `/review`            |        | Main page — Monaco editor + streamed AI review           |
| `/history`           |        | List of saved reviews with search + delete               |
| `/history/[id]`      |        | Detail view of a single review (code + AI output)        |
| `/api/review`        |        | POST endpoint — streams the AI review                    |

Protected pages use `<ProtectedRoute>` which redirects unauthenticated users to `/login?next=…`.

---

## API workflow

```
POST /api/review
Content-Type: application/json

{
  "code":     "...",
  "language": "javascript",
  "mode":     "security"   // beginner | senior | security | performance
}
```

Response: `text/plain` streamed Markdown. The client reads it via:

```ts
const res = await fetch("/api/review", { … });
const reader = res.body!.getReader();
const decoder = new TextDecoder();
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  appendToUi(decoder.decode(value, { stream: true }));
}
```

---

## Adding new AI modes / languages

**New mode** — add an entry to `MODES` in `src/utils/prompts.ts` and a system-prompt override in `MODE_OVERRIDES`. The `ModeSelector` and `/api/review` Zod schema both read from the same `MODES` constant, so the new option appears in the UI and is accepted by the API automatically.

**New language** — add an entry to `LANGUAGES` in `src/utils/languages.ts`. Make sure the `id` matches a Monaco language id (e.g. `go`, `rust`, `ruby`, `php`).

---

## Deploying to Vercel

1. Push this folder to a Git repository.
2. Import the repo on <https://vercel.com/new>.
3. Set environment variables in **Project → Settings → Environment Variables**:
   - `GOOGLE_GENERATIVE_AI_API_KEY`
   - `DEMO_MODE=false`
   - All six `NEXT_PUBLIC_FIREBASE_*` values
4. Click **Deploy**. Route Handlers + Monaco bundle work without further configuration.

Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains** so Email/Password login works in production.

---

## Troubleshooting

| Symptom                                                       | Fix                                                                                                  |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| AI replies always say "(demo mode)…"                          | `GOOGLE_GENERATIVE_AI_API_KEY` missing or `DEMO_MODE=true`. Update `.env.local` and restart.         |
| `Firebase: Error (auth/invalid-api-key)`                      | One of the `NEXT_PUBLIC_FIREBASE_*` vars is wrong. Re-copy them from the Firebase console.           |
| History query fails with `failed-precondition`                | Firestore needs a composite index. Click the link in the browser console to create it (one-click).  |
| Monaco editor doesn't render                                  | Hard-refresh — Monaco's web workers are blocked by stale service workers occasionally.               |
| Theme flickers on first load                                  | Make sure you didn't remove the inline `<script>` in `src/app/layout.tsx` — it sets the theme early. |
| Build warns about `middleware` being deprecated               | The project doesn't ship middleware. If you add one, name it `proxy.ts` in Next 16.                  |

---

## Future enhancements

Ideas for v2 (already mentioned in the spec):

- GitHub repository review (paste a repo URL → review whole files)
- Multi-file review with project-level context
- Voice explanation of the AI review (TTS)
- AI pair programming (inline ghost suggestions)
- Team collaboration (shared workspaces)
- Code version comparison (diff two snippets and ask the AI)
- AI-generated unit tests
- AI documentation generator
- Pull request review automation (GitHub App)

---

Happy reviewing. Open an issue or PR with feedback.
