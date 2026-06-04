# AI Code Reviewer — Complete Project Documentation

A single-file, end-to-end reference for the `ai-code-reviewer` project: what it is, the skills/tech used, how to set it up, how to use it, and a file-by-file walkthrough of every line of meaningful code.

> Audience: anyone reading the codebase for the first time (reviewer, future you, teammate, recruiter).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Skills & Technologies Used](#2-skills--technologies-used)
3. [Architecture (High-Level)](#3-architecture-high-level)
4. [Folder Structure](#4-folder-structure)
5. [Setup & Installation](#5-setup--installation)
6. [Configuring Google Gemini (AI)](#6-configuring-google-gemini-ai)
7. [Configuring Firebase (Auth + Database)](#7-configuring-firebase-auth--database)
8. [How to Use the App (User Guide)](#8-how-to-use-the-app-user-guide)
9. [Routes Reference](#9-routes-reference)
10. [File-by-File Code Explanation](#10-file-by-file-code-explanation)
    - [10.1 Configuration Files](#101-configuration-files)
    - [10.2 `src/app` — App Router Pages & API](#102-srcapp--app-router-pages--api)
    - [10.3 `src/components` — UI Components](#103-srccomponents--ui-components)
    - [10.4 `src/context` — React Contexts](#104-srccontext--react-contexts)
    - [10.5 `src/hooks` — Custom Hooks](#105-srchooks--custom-hooks)
    - [10.6 `src/firebase` — Firebase Initialization](#106-srcfirebase--firebase-initialization)
    - [10.7 `src/services` — Auth & Reviews Layer](#107-srcservices--auth--reviews-layer)
    - [10.8 `src/utils` — Pure Helpers](#108-srcutils--pure-helpers)
    - [10.9 `src/styles` — CSS Modules](#109-srcstyles--css-modules)
11. [Data Flow: A Complete Review Lifecycle](#11-data-flow-a-complete-review-lifecycle)
12. [Demo Mode vs Production Mode](#12-demo-mode-vs-production-mode)
13. [Deploying to Vercel](#13-deploying-to-vercel)
14. [Troubleshooting](#14-troubleshooting)
15. [Future Enhancements](#15-future-enhancements)

---

## 1. Project Overview

**AI Code Reviewer** is a full-stack web app that lets a developer paste or upload a code snippet and instantly receive an AI-powered review. The AI flags **bugs, security issues, performance problems, and best-practice violations** and produces a **refactored, runnable version** of the code. The review is streamed token-by-token into the UI as it's generated.

### Core capabilities

- **Multi-language editor** (JavaScript, TypeScript, JSX, TSX, Python, Java, C++) powered by Monaco (same engine as VS Code).
- **Four review modes** — Beginner Friendly, Senior Developer, Security Expert, Performance Optimization — each backed by a different system prompt.
- **Live streaming AI output** rendered as Markdown.
- **AI code translation** between supported languages when you switch the language picker after editing.
- **User authentication** with email/password (Firebase).
- **Persistent, per-user history** of all saved reviews (Firestore).
- **Search & delete** in history.
- **Dark/Light theme** with persistence (and no flash of wrong theme on load).
- **Demo mode** — the entire app runs with zero configuration: a heuristic rule-checker stands in for the AI, and `localStorage` stands in for Firebase.

### What problem does it solve?

Code review is expensive, slow, and inconsistent. Junior developers wait days for feedback; senior developers spend hours on repetitive comments. This app gives **instant, mode-aware, structured feedback** so reviews focus on the things humans are actually good at (judgment, design discussion).

---

## 2. Skills & Technologies Used

The project is a showcase of a modern full-stack TypeScript skill set:

| Area | Skill / Technology | Where it's used in the project |
| ---- | ------------------ | ------------------------------ |
| **Framework** | Next.js 16 (App Router) | `src/app/**` — file-based routing, server-side Route Handlers, layouts |
| **UI library** | React 19 | Every `.tsx` component (function components, hooks) |
| **Language** | TypeScript (strict mode) | `tsconfig.json` `"strict": true`, every source file is `.ts/.tsx` |
| **Editor component** | `@monaco-editor/react` | `src/components/CodeEditor.tsx` |
| **AI SDK** | Vercel AI SDK (`ai`) | `streamText`, `generateText` in `src/app/api/review/route.ts` & `translate/route.ts` |
| **AI provider** | Google Gemini (`@ai-sdk/google`, `gemini-2.5-flash`) | API routes |
| **Auth** | Firebase Authentication (Email/Password) | `src/services/auth.ts`, `src/firebase/config.ts` |
| **Database** | Cloud Firestore (NoSQL document store) | `src/services/reviews.ts` |
| **Validation** | Zod | Body schemas in `/api/review` and `/api/translate` |
| **State management** | React Context + custom hooks | `AuthContext`, `ThemeContext`, `useAuth`, `useTheme` |
| **Streaming** | `ReadableStream` + `TextDecoder` (Web Streams API) | Client reads `/api/review` response chunk-by-chunk |
| **Styling** | Plain CSS + **CSS Modules** + CSS custom properties (theming) | `src/styles/*.module.css`, `globals.css` |
| **Routing patterns** | Dynamic routes, query params, protected routes | `/history/[id]`, `/login?next=…`, `<ProtectedRoute>` |
| **Tooling** | ESLint (`eslint-config-next`), TurboPack (`next dev`) | `next.config.ts`, `eslint` script |
| **Software design** | Service layer pattern, graceful fallbacks, separation of concerns | `services/` wraps Firebase so UI doesn't import the SDK directly |
| **DX / UX** | No-FOUC theme bootstrapping, abort controllers for cancellable requests, debounced diagnostics | `layout.tsx` inline script, `AbortController` in `/review`, `setTimeout` debounce in `CodeEditor.tsx` |

### What you learn / demonstrate by building this

- Composing a real-world Next.js App Router project with both client and server code.
- Server-side streaming and how to consume a stream on the client.
- Integrating a third-party AI SDK with prompt engineering (system + user prompts).
- Designing a service layer so business logic doesn't leak into UI components.
- Building a fallback "demo mode" so the app is runnable without any third-party credentials.
- Using React Context for cross-cutting concerns (auth, theme).
- Handling user input safely with Zod validation on the server.
- Implementing route protection with redirects that preserve the intended destination.

---

## 3. Architecture (High-Level)

```
┌────────────────────────────────────────────────────────────────────┐
│                          Browser (React)                           │
│                                                                    │
│  <ThemeProvider> ─┐                                                │
│  <AuthProvider>  ─┤   /review                                      │
│                  ─┘   ├── Monaco editor (CodeEditor.tsx)           │
│                       ├── Mode/Language/Upload toolbar             │
│                       └── ReviewPanel (live streamed markdown)     │
│                       │                                            │
│        fetch('/api/review', POST) ──────► stream readable          │
│        save/list/get/delete via services/reviews.ts                │
└──────────────────────────────┬─────────────────────────────────────┘
                               │
┌──────────────────────────────▼─────────────────────────────────────┐
│            Next.js Server (Route Handlers under /api)              │
│                                                                    │
│  /api/review     → Zod validate → streamText(google('gemini-2.5')) │
│  /api/translate  → Zod validate → generateText(google('gemini'))   │
│  /api/status     → returns { demo: true|false }                    │
└──────────────────────────────┬─────────────────────────────────────┘
                               │
                ┌──────────────┴──────────────┐
                ▼                             ▼
        Google Gemini API           Firebase (Auth + Firestore)
        (text generation)           (user identity + reviews collection)
```

Key design choices:

- **Auth runs entirely on the client** (Firebase Web SDK). The Next.js server never touches Firebase Admin — there is no server-side session.
- **AI runs entirely on the server.** The browser never sees the Gemini API key. The browser only sees a Markdown stream.
- **Persistence is dual-implemented.** Every read/write in `services/` checks `isFirebaseConfigured` and uses `localStorage` if not. This is what enables zero-config demo mode.

---

## 4. Folder Structure

```
ai-code-reviewer/
├── PROJECT_DOCUMENTATION.md        ← this file
├── README.md                       ← short README (quick start)
├── package.json                    ← dependencies + npm scripts
├── tsconfig.json                   ← TS strict mode + @/* path alias
├── next.config.ts                  ← Next.js + Turbopack config
├── .env.local.example              ← template for env vars
└── src/
    ├── app/                        ← Next.js App Router (pages + APIs)
    │   ├── layout.tsx              ← Root layout: providers, navbar, footer
    │   ├── globals.css             ← Theme tokens + global styles
    │   ├── page.tsx                ← Landing page (public)
    │   ├── not-found.tsx           ← 404
    │   ├── login/page.tsx          ← /login
    │   ├── signup/page.tsx         ← /signup
    │   ├── dashboard/page.tsx      ← /dashboard (protected)
    │   ├── review/page.tsx         ← /review (protected, editor + AI)
    │   ├── history/page.tsx        ← /history list (protected)
    │   ├── history/[id]/page.tsx   ← /history/:id detail (protected)
    │   └── api/
    │       ├── review/route.ts     ← POST /api/review  (Gemini streaming)
    │       ├── translate/route.ts  ← POST /api/translate (Gemini, no stream)
    │       └── status/route.ts     ← GET  /api/status   (demo-mode flag)
    ├── components/                 ← Reusable UI building blocks
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── CodeEditor.tsx          ← Monaco wrapper (client-only)
    │   ├── LanguageSelector.tsx
    │   ├── ModeSelector.tsx
    │   ├── FileUpload.tsx
    │   ├── ReviewPanel.tsx         ← Markdown + copy + "apply" buttons
    │   ├── Markdown.tsx            ← Tiny streaming-safe MD renderer
    │   └── ProtectedRoute.tsx      ← Redirects unauth'd users to /login
    ├── context/
    │   ├── AuthContext.tsx         ← Subscribes to auth changes
    │   └── ThemeContext.tsx        ← dark/light + persistence
    ├── hooks/                      ← Thin re-exports of contexts
    │   ├── useAuth.ts
    │   └── useTheme.ts
    ├── firebase/
    │   └── config.ts               ← Initializes Firebase if env vars exist
    ├── services/                   ← Domain logic, isolates Firebase
    │   ├── auth.ts                 ← signUp / signIn / signOut / subscribe
    │   └── reviews.ts              ← save / list / get / delete
    ├── utils/                      ← Pure helpers
    │   ├── prompts.ts              ← AI modes + system/user prompt builders
    │   ├── languages.ts            ← Supported languages + extension map
    │   ├── samples.ts              ← Starter code per language
    │   └── heuristicFix.ts         ← Tiny rule-based JS/TS fixer (demo mode)
    └── styles/                     ← CSS Modules, scoped per page/component
        ├── Navbar.module.css
        ├── Footer.module.css
        ├── Auth.module.css
        ├── Review.module.css
        ├── History.module.css
        ├── Dashboard.module.css
        └── Landing.module.css
```

---

## 5. Setup & Installation

### Prerequisites

- **Node.js 18.18+** (Node 20 LTS recommended).
- **npm** (ships with Node) — `yarn`/`pnpm` work too.

### Steps

```bash
# 1. Move into the project directory
cd ai-code-reviewer

# 2. Install dependencies
npm install

# 3. Copy the env template (works as-is in demo mode)
cp .env.local.example .env.local

# 4. Start the dev server
npm run dev
# → http://localhost:3000
```

### Available scripts (from `package.json`)

| Script | What it does |
| ------ | ------------ |
| `npm run dev` | Starts Next.js dev server (Turbopack) on port 3000 |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |

After `npm run dev` you can immediately:

- Sign up / log in (mock auth in `localStorage`)
- Run reviews (demo AI = heuristic rule-checker)
- Save/browse reviews (mock storage in `localStorage`)
- Switch dark / light theme

To unlock the **real** AI and **cloud-synced** history, continue to sections 6 & 7.

---

## 6. Configuring Google Gemini (AI)

1. Open <https://aistudio.google.com/app/apikey> and create a **free API key**.
2. Open `.env.local` and set:

   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
   DEMO_MODE=false
   ```

3. **Restart** the dev server (`Ctrl+C` then `npm run dev`). Env vars are only read at startup.

To use a different LLM provider, swap `@ai-sdk/google` for `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/mistral`, etc. and update the model call in `src/app/api/review/route.ts`:

```ts
import { anthropic } from "@ai-sdk/anthropic";

const result = streamText({
  model: anthropic("claude-3-5-sonnet-latest"),
  system: buildSystemPrompt(mode),
  prompt: buildUserPrompt(language, code),
});
```

---

## 7. Configuring Firebase (Auth + Database)

This is the full end-to-end Firebase setup for this project — every console step, the exact data model the app writes/reads, sample documents, the security rules explained line-by-line, the required index, and how to verify it all works.

### 7.1 Create the Firebase project

1. Go to <https://console.firebase.google.com>.
2. Click **Add project**.
3. Project name: `ai-code-reviewer` (anything unique works).
4. (Optional) Disable Google Analytics — it's not used by this app.
5. Click **Create project** and wait for provisioning to finish.

You'll land on the project's overview page. Two services need to be enabled: **Authentication** and **Firestore**.

### 7.2 Enable Email/Password Authentication

1. Sidebar → **Build → Authentication → Get started**.
2. Tab: **Sign-in method**.
3. Click **Email/Password** in the list of providers.
4. Toggle **Enable** = ON. Leave **Email link (passwordless sign-in)** OFF (not used).
5. Click **Save**.

This is what makes `signUp()` and `signIn()` in `src/services/auth.ts` work. Your users will be created in the **Users** tab of Authentication after they sign up.

### 7.3 Create the Firestore database

1. Sidebar → **Build → Firestore Database → Create database**.
2. Choose **Start in production mode** (we'll write our own rules in 7.6 — `test mode` is open to the world and not safe).
3. Pick a Cloud Firestore **location** close to your users (e.g. `asia-south1` for India, `us-central1` for North America). This choice is **permanent** for the database.
4. Click **Enable**. Firestore takes ~30 seconds to provision.

You now have an empty Firestore database. The app will create a `reviews` collection automatically the first time a user clicks **Save to history**.

### 7.4 Register a Web app and copy the config

1. Sidebar → **Project settings** (the ⚙️ icon next to "Project Overview").
2. Tab: **General**, scroll to **Your apps**.
3. Click the **Web (`</>`)** icon.
4. App nickname: `ai-code-reviewer-web` (any name).
5. Leave **Also set up Firebase Hosting** unchecked.
6. Click **Register app**.

Firebase shows the SDK snippet. The piece you need is the `firebaseConfig` object:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "ai-code-reviewer-xxxxx.firebaseapp.com",
  projectId: "ai-code-reviewer-xxxxx",
  storageBucket: "ai-code-reviewer-xxxxx.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef0123456789",
};
```

### 7.5 Paste the keys into `.env.local`

Copy the template if you haven't already:

```bash
cp .env.local.example .env.local
```

Then fill the six `NEXT_PUBLIC_FIREBASE_*` variables with the values from the console:

```env
DEMO_MODE=false

GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-key-here

NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ai-code-reviewer-xxxxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ai-code-reviewer-xxxxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ai-code-reviewer-xxxxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef0123456789
```

> **Why the `NEXT_PUBLIC_` prefix?** Next.js only exposes env vars to the browser when they start with `NEXT_PUBLIC_`. The Firebase Web SDK runs in the browser and needs these values at runtime. They are **safe to ship** — they only identify the project. Access control is enforced by Firebase Authentication + Firestore Security Rules (next step), not by hiding these keys.

The app's startup logic lives in `src/firebase/config.ts` — it computes `isFirebaseConfigured` from those four essential keys and only initializes the SDK if all are present:

```19:24:ai-code-reviewer/src/firebase/config.ts
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);
```

### 7.6 Add Firestore Security Rules

Firestore rules are **server-enforced** — they're the real security boundary, even though they live in the console.

1. Sidebar → **Build → Firestore Database**.
2. Tab: **Rules**.
3. Replace the contents with:

   ```js
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {

       // Each saved AI review lives in /reviews/{autoId}
       match /reviews/{id} {

         // Read & delete: only the owner (uid stored in the doc)
         allow read, delete: if request.auth != null
           && request.auth.uid == resource.data.uid;

         // Create: only when the doc's uid matches the caller
         allow create: if request.auth != null
           && request.auth.uid == request.resource.data.uid;

         // Update is not used by this app — block it.
         allow update: if false;
       }
     }
   }
   ```

4. Click **Publish**.

**What each clause does:**

| Clause | Meaning |
| ------ | ------- |
| `request.auth != null` | The caller must be signed in (Firebase Auth) |
| `request.auth.uid == resource.data.uid` | For `read`/`delete`: the **existing document's** `uid` field must equal the caller's uid |
| `request.auth.uid == request.resource.data.uid` | For `create`: the **incoming document's** `uid` field must equal the caller's uid (prevents users from creating reviews owned by someone else) |
| `allow update: if false` | The app never edits a saved review — it only saves new ones and deletes old ones |

These rules pair exactly with how `services/reviews.ts` writes data — every document carries a `uid` field, and every query filters on it.

### 7.7 The data model (what the app stores)

The entire database is a **single top-level collection** called `reviews`. Each saved AI review is one document.

```
firestore root
└── reviews (collection)
    ├── {autoId₁} (document)
    │     uid:        "abc123..."        ← Firebase Auth user uid (owner)
    │     title:      "snippet.ts"
    │     language:   "typescript"
    │     mode:       "senior"           ← beginner | senior | security | performance
    │     code:       "function sum…"    ← original snippet text
    │     review:     "## Summary…"      ← AI's markdown response
    │     createdAt:  Timestamp(server)
    │
    ├── {autoId₂} (document)
    │     …
    └── {autoId₃} (document)
          …
```

Field-by-field:

| Field | Type | Source | Purpose |
| ----- | ---- | ------ | ------- |
| `uid` | `string` | Firebase Auth (`user.uid`) | Owner. Used by queries (`where uid==`) and by security rules. |
| `title` | `string` | Editor filename (or `"Untitled snippet"`) | Shown in the history list. |
| `language` | `string` | Monaco language id (`javascript`, `typescript`, `python`, `java`, `cpp`) | Filter/search + syntax in detail view. |
| `mode` | `string` | One of the four AI modes | Used in dashboard stats and search. |
| `code` | `string` | Editor contents at save time | Shown in the history detail view. |
| `review` | `string` | Full markdown returned by the AI | Re-rendered with the `<Markdown>` component on detail view. |
| `createdAt` | `Timestamp` | `serverTimestamp()` (server-assigned) | Sort order for the history list (`orderBy("createdAt", "desc")`). |

There are **no other collections**, **no sub-collections**, and **no user-profile documents** — Firebase Auth stores the user identity (`uid`, `email`, `displayName`), and Firestore stores only reviews owned by that uid.

#### Example document (as JSON)

```json
{
  "uid": "lWxYz9aBcDeFgHiJ12345abcdef",
  "title": "snippet.ts",
  "language": "typescript",
  "mode": "senior",
  "code": "function average(nums: any) {\n  let total = 0;\n  for (let i = 0; i <= nums.length; i++) {\n    total += nums[i];\n  }\n  return total / nums.length;\n}",
  "review": "## Summary\nThe function has an off-by-one bug…\n\n## Bugs & Correctness\n- Line 3: `i <= nums.length` overruns the array…\n\n## Suggestions\n…\n\n## Improved Code\n```typescript\nfunction average(nums: number[]): number {\n  return nums.reduce((a, b) => a + b, 0) / nums.length;\n}\n```",
  "createdAt": { "_seconds": 1733260800, "_nanoseconds": 0 }
}
```

This is exactly what gets written by the code in `src/services/reviews.ts`:

```46:62:ai-code-reviewer/src/services/reviews.ts
export async function saveReview(
  uid: string,
  payload: Omit<Review, "id" | "uid" | "createdAt">,
): Promise<Review> {
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, "reviews"), {
      ...payload,
      uid,
      createdAt: serverTimestamp(),
    });
```

### 7.8 Create the composite index (required for history)

The history page runs this query:

```75:82:ai-code-reviewer/src/services/reviews.ts
export async function listReviews(uid: string): Promise<Review[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, "reviews"),
      where("uid", "==", uid),
      orderBy("createdAt", "desc"),
    );
    const snap = await getDocs(q);
```

Firestore requires a **composite index** any time you combine `where(...)` with `orderBy(...)` on different fields. Two ways to create it:

**Option A — One-click (easiest):**

1. Open the app and visit `/history`.
2. Open DevTools → Console. You'll see an error like:

   ```
   FirebaseError: The query requires an index.
   You can create it here: https://console.firebase.google.com/…/firestore/indexes?create_composite=…
   ```

3. Click the link. The console opens pre-filled with the right collection and fields. Click **Create index**. Wait 1–2 minutes for it to build.

**Option B — Manually in the console:**

1. Sidebar → **Build → Firestore Database → Indexes** tab.
2. Click **Create index**.
3. **Collection ID**: `reviews`
4. **Fields**:
   - `uid` → **Ascending**
   - `createdAt` → **Descending**
5. **Query scope**: Collection.
6. Click **Create**.

While the index is building the query throws `failed-precondition`. Once it shows **Enabled**, refresh `/history` and the list will load.

### 7.9 Restart the dev server

Env vars are only read at startup, so after editing `.env.local`:

```bash
# Stop the running dev server (Ctrl+C), then:
npm run dev
```

### 7.10 Verify everything works (end-to-end smoke test)

1. **Sign up** at `/signup` → in Firebase Console → **Authentication → Users**, your new email should appear with a `User UID`.
2. **Run a review** at `/review` (click **Review code**) → the response should be real Gemini output, not the "Demo mode" notice.
3. **Save to history** → in Firebase Console → **Firestore Database → Data**, a `reviews` collection should appear with one document containing all the fields from section 7.7. Its `uid` field should match the User UID from step 1.
4. **Open `/history`** → your saved review should appear in the list. If you see `failed-precondition` in DevTools, the index from section 7.8 isn't built yet.
5. **Open the detail view** → original code on the left, rendered AI markdown on the right.
6. **Delete** the row → in the console, the document disappears from the `reviews` collection.
7. **Sign out and sign up as a different user** → that user's `/history` is empty. The first user's reviews are not visible. This proves the security rules are doing their job.

### 7.11 Managing data inside the Firebase Console

- **Firestore Database → Data tab** — browse `reviews` documents, click any to edit fields or delete it manually. Useful for support / debugging.
- **Authentication → Users tab** — see all registered users, copy a `User UID`, manually disable or delete an account, or send a password-reset email.
- **Firestore Database → Usage tab** — daily reads / writes / deletes. The free Spark plan gives 50 K reads / 20 K writes / 20 K deletes per day, which is plenty for development.
- **Project settings → Service accounts** — only needed if you later add a server-side Admin SDK. This app does **not** require an Admin SDK because all reads/writes happen from the authenticated browser.

### 7.12 What runs on the client vs server

A common confusion with Firebase + Next.js: **where does each call actually happen?**

| Firebase call | Runs in | File |
| ------------- | ------- | ---- |
| `initializeApp`, `getAuth`, `getFirestore` | Browser (Web SDK) | `src/firebase/config.ts` |
| `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signOut`, `onAuthStateChanged` | Browser | `src/services/auth.ts` |
| `addDoc`, `getDocs`, `getDoc`, `deleteDoc`, `serverTimestamp` | Browser | `src/services/reviews.ts` |

The Next.js Route Handlers (`/api/review`, `/api/translate`, `/api/status`) do **not** touch Firebase at all — they only call Gemini. This keeps the server stateless and means Firestore security rules are the **only** access boundary, which is exactly why those rules in section 7.6 must be correct.

### 7.13 Authorizing your production domain (when deploying)

When you deploy to Vercel (or anywhere else), the login flow will fail with `auth/unauthorized-domain` until you whitelist the live URL:

1. Firebase Console → **Authentication → Settings** tab → **Authorized domains**.
2. Click **Add domain** and add your `*.vercel.app` URL (and any custom domain).
3. `localhost` is already authorized by default.

---

## 8. How to Use the App (User Guide)

1. **Land on `/`** — read the marketing page, click **Get started**.
2. **`/signup`** — enter name, email, password (min 6 chars). On success you're redirected to `/review`.
3. **`/review`** — the main workspace:
   - Pick a **Language** from the dropdown (loads a starter snippet).
   - Pick a **Mode** (Beginner / Senior / Security / Performance).
   - **Edit the code** in the Monaco editor, or click **Upload file** to load `.js`, `.ts`, `.tsx`, `.py`, `.java`, or `.cpp`.
   - The diagnostics badge under the toolbar shows live errors/warnings from Monaco's language service.
   - Click **Review code**. The AI's response streams into the right pane as Markdown.
   - Click **Stop** to abort mid-stream.
   - Click **Apply to editor** to replace the editor with the AI's "Improved Code" block.
   - Click **Copy** to copy the full review to clipboard.
   - Click **Save to history** to persist the review under your account.
   - If you change the **Language** picker after editing, the app calls `/api/translate` to convert your code into the new language (powered by Gemini). In demo mode it falls back to the new language's starter sample.
4. **`/history`** — list of all your saved reviews. Search by title/language/mode/code, delete, or open any to see the detail.
5. **`/history/[id]`** — side-by-side view of the original code and the AI review.
6. **`/dashboard`** — welcome card + total reviews / unique languages / favorite mode + quick-action cards.
7. **Logout** — click **Logout** in the navbar. The session is cleared and you're back on `/`.

The **theme toggle** (☀ / ☾) in the navbar switches dark/light for the whole app, **including** the Monaco editor.

---

## 9. Routes Reference

| Path             | Public | Description                                              |
| ---------------- | :----: | -------------------------------------------------------- |
| `/`              |   ✓   | Marketing landing page                                    |
| `/signup`        |   ✓   | Email/password registration                               |
| `/login`         |   ✓   | Email/password login (supports `?next=` redirect param)   |
| `/dashboard`     |   —   | Welcome card + stats + quick actions                      |
| `/review`        |   —   | Main page — Monaco editor + streamed AI review            |
| `/history`       |   —   | List of saved reviews with search + delete                |
| `/history/[id]`  |   —   | Detail view of a single review (code + AI output)         |
| `/api/review`    |   —   | `POST` — streams the AI review as plain text              |
| `/api/translate` |   —   | `POST` — translates code between languages (JSON)         |
| `/api/status`    |   ✓   | `GET` — returns `{ demo: boolean }`                       |

Protected pages wrap their inner content in `<ProtectedRoute>` which redirects unauthenticated users to `/login?next=<original-path>`.

---

## 10. File-by-File Code Explanation

### 10.1 Configuration Files

#### `package.json`

Declares dependencies and scripts. Key deps:

- `next`, `react`, `react-dom` — the framework.
- `firebase` — Web SDK for Auth + Firestore.
- `ai` + `@ai-sdk/google` — Vercel AI SDK for streaming Gemini responses.
- `@monaco-editor/react` — Monaco editor React wrapper.
- `zod` — runtime validation of API request bodies.

Scripts: `dev`, `build`, `start`, `lint`.

#### `tsconfig.json`

- `"strict": true` — full TypeScript strict mode.
- `"jsx": "react-jsx"` — modern JSX transform (no need to `import React`).
- `"paths": { "@/*": ["src/*"] }` — the `@/` alias that lets you write `import { useAuth } from "@/hooks/useAuth"` instead of long relative paths.

#### `next.config.ts`

Minimal — just pins Turbopack's root to the project directory so dev server hot-reload behaves correctly when the project is inside a parent folder.

#### `.env.local.example`

Documents every environment variable the app understands. Copy it to `.env.local` and fill in real values. The flags:

- `DEMO_MODE` — when `true` (or when the key is missing), the AI endpoint returns a heuristic-driven fake stream.
- `GOOGLE_GENERATIVE_AI_API_KEY` — Gemini API key.
- `NEXT_PUBLIC_FIREBASE_*` — six Firebase Web SDK config values, exposed to the browser via the `NEXT_PUBLIC_` prefix.

---

### 10.2 `src/app` — App Router Pages & API

#### `src/app/layout.tsx`

The **root layout** of every page. It:

- Sets the page `<title>` template and meta description.
- Sets the viewport `themeColor`.
- Includes an **inline `<script>`** in `<head>` that reads `localStorage` for the saved theme **before** React hydrates, then sets `document.documentElement.dataset.theme`. This is the trick that prevents a "flash of wrong theme" (FOUC).
- Wraps the entire app in two providers — `ThemeProvider` (outer) and `AuthProvider` (inner) — so every component can call `useTheme()` and `useAuth()`.
- Renders the persistent `<Navbar />` and `<Footer />` around the `{children}` of each page.

#### `src/app/globals.css`

Defines theme tokens as CSS custom properties:

- `:root, [data-theme="dark"]` → dark palette.
- `[data-theme="light"]` → light palette.

Then defines reusable atoms used everywhere: `.btn`, `.btn-ghost`, `.btn-danger`, `.input`, `.card`, `.badge`, `.muted`, plus `.prose` styles for the AI's Markdown output.

Because the theme is selected by a `data-theme` attribute on `<html>`, every component automatically re-themes when `ThemeContext` flips it.

#### `src/app/page.tsx` — Landing page

Server component (no `"use client"`). Renders the marketing hero, the example review output, and a `FEATURES` grid. Calls-to-action point to `/signup` and `/login`.

#### `src/app/not-found.tsx`

Plain 404 page with a "Back home" button.

#### `src/app/login/page.tsx`

Client component. Reads `?next=` from the URL (so protected pages can send users back where they came from), calls `signIn(email, password)` from `services/auth`, then `router.push(next)` on success. Wrapped in `<Suspense>` because `useSearchParams()` requires it in Next 14+.

#### `src/app/signup/page.tsx`

Same shape as login, but calls `signUp(email, password, name)` and redirects to `/review` on success.

#### `src/app/dashboard/page.tsx`

Wrapped in `<ProtectedRoute>`. Once the user is loaded, calls `listReviews(user.uid)` and computes three stats:

- `totalReviews` — count
- `uniqueLangs` — distinct languages reviewed
- `mostUsedMode` — the mode that appears most often

Renders a welcome hero, three stat tiles, and three quick-action cards linking to `/review`, `/history`, and `/`.

#### `src/app/review/page.tsx` — The main workspace

This is the largest page in the app. Walking through what it does:

1. **State**:
   - `code`, `language`, `mode`, `filename` — what the user is reviewing.
   - `diagnostics` — live errors/warnings from Monaco.
   - `demoMode` — fetched from `/api/status` so a banner can be shown.
   - `translating`, `translateNotice` — UI feedback during AI translation.
   - `review`, `streaming`, `error`, `savedAt` — output state.
   - `abortRef`, `translateAbortRef` — `AbortController` refs so we can cancel in-flight requests.

2. **`handleLanguageChange(next)`** — clever piece:
   - If the editor is empty or still holds an unmodified starter sample, just swap in the new language's sample (no AI call).
   - Otherwise, the user has written real code — POST it to `/api/translate` with `{ code, from, to }` and replace the editor with the result.
   - In demo mode the API returns the new language's starter sample and a flag, so the UI shows a "Demo mode" notice.

3. **`runReview()`** — POSTs `{ code, language, mode, diagnostics }` to `/api/review`, then reads the response body as a `ReadableStream`. It accumulates decoded text into `acc` and calls `setReview(acc)` after every chunk — that's what produces the live-streaming effect.

4. **`stop()`** — calls `abortRef.current?.abort()` to cancel the stream.

5. **`handleSave()`** — calls `saveReview(user.uid, { title, language, mode, code, review })` which goes through `services/reviews.ts`.

6. **Layout** — toolbar (language/mode/upload/diag/translate badges + Clear/Stop/Review buttons) → split view (Monaco editor on the left, `<ReviewPanel>` on the right) → bottom actions bar (Save / Open in history).

The whole inner component is wrapped in `<ProtectedRoute>`.

#### `src/app/history/page.tsx`

Wrapped in `<ProtectedRoute>`. On mount calls `listReviews(user.uid)`. Shows a search box that filters across `title`, `language`, `mode`, and `code` (case-insensitive). Each row has Open / Delete buttons; Delete asks for confirmation, then calls `deleteReview(user.uid, id)` and removes the row from local state optimistically.

#### `src/app/history/[id]/page.tsx`

Dynamic route. Uses the React 19 `use(params)` API to unwrap the async `params` object, then `getReview(user.uid, id)` to fetch the document. Renders the original code as a `<pre>` block and the AI review through the `<Markdown>` renderer in a two-column grid.

#### `src/app/api/review/route.ts` — POST /api/review

The most important server file. Flow:

1. **Parse and validate** the JSON body with Zod. Body shape: `{ code, language, mode, diagnostics? }`. The `mode` enum is dynamically derived from `MODES` in `utils/prompts.ts` so the two stay in sync.
2. **Detect demo mode** — `DEMO_MODE=true` or no Gemini key.
3. **In demo mode**: build a fake review using `applyJsTsHeuristics()` (a tiny rule-based JS/TS fixer) and Monaco's diagnostics. Stream it character-by-character in 18-char chunks with `setTimeout(15)` between chunks — this mimics the look-and-feel of a real LLM stream.
4. **In real mode**: call `streamText({ model: google("gemini-2.5-flash"), system: buildSystemPrompt(mode), prompt: buildUserPrompt(language, code, diagnostics) })`. The `system` prompt forces a strict 4-section Markdown format; `buildUserPrompt` includes the code and any editor diagnostics. Return `result.textStream` as the response body with `Content-Type: text/plain`.
5. **Error handling**: `onError` callback logs streaming errors that happen after the stream has started; the surrounding `try/catch` handles errors thrown before. Both log `statusCode` and `responseBody` so you can debug from the dev terminal.

Marked `export const runtime = "nodejs"` and `dynamic = "force-dynamic"` so it's never statically optimized.

#### `src/app/api/translate/route.ts` — POST /api/translate

Same overall shape as `/api/review` but uses `generateText` (non-streaming) because the editor should update **once** with a complete program rather than character-by-character. Returns `{ code: string, demo: boolean }` as JSON.

Notable: the response is wrapped in instructions that force a single fenced code block, then parsed with a regex `` /```[a-zA-Z0-9+#-]*\s*\n([\s\S]*?)``` /m`` to extract only the code if the model added prose.

In demo mode it returns the target language's starter sample so the UX still feels coherent.

#### `src/app/api/status/route.ts`

Trivial `GET` that returns `{ demo: boolean }`. The `/review` page calls this on mount to decide whether to show the "Demo mode is on" banner.

---

### 10.3 `src/components` — UI Components

#### `Navbar.tsx`

Client component. Renders the brand, navigation links (Home / Review / History / Dashboard), the theme toggle button, and an auth area that shows either:

- **Logged in**: a chip with avatar (first letter of name/email) + display name + **Logout** button.
- **Logged out**: **Login** + **Sign up** buttons.
- **Loading**: nothing (prevents flicker).

Active link is highlighted by comparing `pathname` from `usePathname()`.

#### `Footer.tsx`

Static footer with a "live" dot, app name, and current year. Uses `Footer.module.css` for layout.

#### `CodeEditor.tsx`

The Monaco wrapper. Key points:

- **`dynamic(() => import("@monaco-editor/react"), { ssr: false })`** — Monaco loads its own web workers and only works in the browser. SSR must be disabled.
- Reads the current theme from `useTheme()` and passes `"vs-dark"` or `"light"` to Monaco.
- On mount, subscribes to `monaco.editor.onDidChangeMarkers` to surface the editor's language-service diagnostics back to the parent via `onDiagnostics(diagnostics)`. Markers are **debounced 250 ms** so we don't fire on every keystroke.
- Maps Monaco's numeric severity (`8 = error, 4 = warning, 2 = info, 1 = hint`) to a friendly string.
- Editor options: minimap off, word wrap on, 2-space tabs, 14 px font, smooth scrolling, automatic layout (resizes with container).

The `Diagnostic` type is exported so `/review` can type its state correctly.

#### `LanguageSelector.tsx` and `ModeSelector.tsx`

Small controlled `<select>` components driven by the constants in `utils/languages.ts` and `utils/prompts.ts`. Each option's `title` shows the mode's longer description on hover.

#### `FileUpload.tsx`

A styled `<label>` wrapping a hidden `<input type="file">` that accepts the supported extensions. Uses `FileReader` to read the file as text, derives the Monaco language id from the extension via `languageFromFilename()`, and calls `onFile({ code, language, filename })`. Rejects files >200 KB to keep prompts small.

#### `ReviewPanel.tsx`

Shows the streamed AI Markdown. Features:

- **`extractFirstCodeBlock(md)`** — regex-extracts the first fenced code block from the review. If present and not currently streaming, an **Apply to editor** button appears that replaces the editor contents with that block (the "Improved Code" section).
- **Copy** button — `navigator.clipboard.writeText(review)`.
- Renders body through the `<Markdown>` component when text exists; otherwise shows a placeholder.

#### `Markdown.tsx`

A **tiny, dependency-free Markdown renderer** purpose-built for streaming. Supports headings (`#`–`######`), paragraphs, unordered/ordered lists, `**bold**`, `*italic*`, `` `code` ``, and ```` ``` fenced code blocks ````. HTML is escaped to keep streaming text safe. The output is set via `dangerouslySetInnerHTML` because we've already escaped everything ourselves.

Why a custom renderer? `react-markdown` + `remark` add ~50 KB and a parse-on-every-chunk cost. Since the AI only emits a small subset of Markdown, hand-rolling is both faster and safer.

#### `ProtectedRoute.tsx`

Reads `user`, `loading` from `useAuth()`. While loading, shows "Checking session…". If loading is done and there's no user, redirects to `/login?next=<current-path>` (URL-encoded so login can return the user here). Otherwise renders children.

---

### 10.4 `src/context` — React Contexts

#### `AuthContext.tsx`

Owns `{ user, loading }`. On mount, calls `subscribeAuth((u) => setUser(u))` from `services/auth.ts`. The subscription either listens to Firebase's `onAuthStateChanged` or, in demo mode, listens to a custom `"demo-auth-changed"` window event + the native `"storage"` event (for cross-tab sync). Returns the `unsubscribe` function from the effect so it cleans up on unmount.

#### `ThemeContext.tsx`

Owns `{ theme, toggle, setTheme }`. On mount, reads the saved theme from `localStorage` (defaults to `"dark"`) and sets `document.documentElement.dataset.theme`. `setTheme` also persists to `localStorage`. `toggle` flips between dark and light.

---

### 10.5 `src/hooks` — Custom Hooks

#### `useAuth.ts` & `useTheme.ts`

Both are one-line re-exports of the `useAuth` / `useTheme` from their respective context modules. This indirection lets us swap the implementation later without rewriting every importer.

---

### 10.6 `src/firebase` — Firebase Initialization

#### `firebase/config.ts`

- Imports `initializeApp`, `getApps`, `getAuth`, `getFirestore`.
- Reads the six `NEXT_PUBLIC_FIREBASE_*` env vars into a `firebaseConfig` object.
- Exports `isFirebaseConfigured` — `true` only when the four essential keys are present.
- If configured, initializes the app (using `getApps()[0]` if one already exists — defends against Next.js's hot-reload re-running the module) and creates `auth` and `db` instances.
- Exports `app`, `auth`, `db` (all nullable). Consumers must check `isFirebaseConfigured && auth` before use.

This file is the **single source of truth** for Firebase. Nothing else in the codebase calls `initializeApp` directly.

---

### 10.7 `src/services` — Auth & Reviews Layer

#### `services/auth.ts`

Public API: `signUp`, `signIn`, `signOut`, `subscribeAuth`, plus the `AppUser` type `{ uid, email, displayName }`.

Every function has the same pattern:

```ts
if (isFirebaseConfigured && auth) {
  // call the Firebase SDK
} else {
  // fall back to a localStorage mock
}
```

The mock stores registered users under `ai-code-reviewer:demo-users` and the active session under `ai-code-reviewer:demo-user`. It also dispatches a custom `"demo-auth-changed"` window event so same-tab listeners update immediately (the native `"storage"` event only fires across tabs).

#### `services/reviews.ts`

Public API: `saveReview`, `listReviews`, `getReview`, `deleteReview`, plus the `Review` type.

Schema (in Firestore + in memory):

```ts
{
  id: string;          // Firestore doc id (or UUID in demo mode)
  uid: string;         // owner — also used in queries + security rules
  title: string;       // filename or "Untitled snippet"
  language: string;    // monaco language id
  mode: string;        // beginner | senior | security | performance
  code: string;        // the original snippet
  review: string;      // the full AI markdown response
  createdAt: number;   // ms since epoch
}
```

Important Firestore details:

- `addDoc(collection(db, "reviews"), {...payload, uid, createdAt: serverTimestamp()})` — the server fills in the timestamp.
- `query(collection(db, "reviews"), where("uid", "==", uid), orderBy("createdAt", "desc"))` — requires a composite index (see setup).
- When reading, `createdAt` comes back as a `Timestamp`; we convert via `data.createdAt?.toMillis?.()`.
- `getReview` does an ownership check (`data.uid !== uid → null`) as defense in depth on top of the security rules.

---

### 10.8 `src/utils` — Pure Helpers

#### `utils/prompts.ts`

Defines the four `MODES` as a `const` tuple — both the UI selector **and** the API's Zod enum derive from this single source, so adding a mode in one place makes it available everywhere.

- **`buildSystemPrompt(mode)`** — concatenates a `BASE` prompt (forcing Markdown sections "Summary / Bugs & Correctness / Suggestions / Improved Code") with a mode-specific override (e.g. security tells the model to focus on injection/XSS/CSRF and rank findings by severity).
- **`buildUserPrompt(language, code, diagnostics?)`** — wraps the code in a fenced block, prepends the language, and (if Monaco reported any) appends the top 30 editor diagnostics so the AI is told to "treat them as ground truth and address each one".

#### `utils/languages.ts`

The `LANGUAGES` array maps Monaco language ids to human labels and to the file extensions used for upload. `languageFromFilename(name)` is used by `FileUpload`.

Note: JSX and TSX are mapped to the `javascript` / `typescript` Monaco ids because Monaco doesn't ship dedicated JSX/TSX language services in the React wrapper.

#### `utils/samples.ts`

Starter snippets, one per language id. Each snippet intentionally contains 1–2 real bugs (off-by-one, `var`, loose equality, mutable default arg, etc.) so the AI / heuristic checker has something to flag on first run.

- `getSampleFor(id)` — returns the starter for a language.
- `getFilenameFor(id)` — returns the suggested filename (e.g. `snippet.js`, `Main.java`).
- `isKnownSample(code)` — returns true if `code` matches one of the starters (used to decide whether switching the language picker should auto-swap the sample or trigger AI translation).

#### `utils/heuristicFix.ts`

A tiny rule-based JS/TS fixer used **only in demo mode** so the demo "Improved Code" block is actually different from the input. Rules:

- `var → let`
- `i <= arr.length → i < arr.length` (off-by-one)
- `== / != → === / !==` (skipping already-strict comparisons)

Returns the fixed code plus a list of `{ line, description }` changes for the demo "Bugs" section.

This is **not** a substitute for a real LLM — it just keeps demo mode educational instead of a no-op.

---

### 10.9 `src/styles` — CSS Modules

Each major page/component has a scoped CSS Module:

- `Navbar.module.css` — sticky header layout.
- `Footer.module.css` — footer bar.
- `Auth.module.css` — login/signup card.
- `Review.module.css` — toolbar, split panes, diagnostic badges, translate spinner, save bar.
- `History.module.css` — list rows + detail layout.
- `Dashboard.module.css` — stat tiles + quick-action grid.
- `Landing.module.css` — hero + features grid.

All colors come from CSS custom properties defined in `globals.css`, so the same Module file works in both dark and light mode without changes.

---

## 11. Data Flow: A Complete Review Lifecycle

Tracing a single click of "Review code" through the whole stack:

```
1. User clicks "Review code" in /review
   └─ runReview() in src/app/review/page.tsx
       └─ POST /api/review { code, language, mode, diagnostics }
            (signal: AbortController so "Stop" works)

2. Next.js Route Handler: src/app/api/review/route.ts
   └─ Zod validates the body
   └─ If demo mode → buildDemoStream() using heuristicFix + diagnostics
   └─ Else → streamText({ model: google("gemini-2.5-flash"),
                          system: buildSystemPrompt(mode),
                          prompt: buildUserPrompt(language, code, diagnostics) })
   └─ Returns new Response(result.textStream, { Content-Type: text/plain })

3. Browser receives a ReadableStream
   └─ reader.read() loop
   └─ TextDecoder accumulates into `acc`
   └─ setReview(acc) on every chunk → React re-renders
   └─ <ReviewPanel> passes it to <Markdown>
       └─ Markdown.tsx parses incrementally and renders HTML

4. User clicks "Save to history"
   └─ saveReview(user.uid, { title, language, mode, code, review })
       in src/services/reviews.ts
   └─ If Firestore configured → addDoc(collection(db, "reviews"), {...})
   └─ Else → unshift into localStorage["ai-code-reviewer:reviews"]

5. User opens /history
   └─ listReviews(user.uid)
       └─ Firestore: query(where uid==uid, orderBy createdAt desc)
       └─ Demo: filter local array by uid

6. User clicks a row
   └─ /history/[id] → getReview(user.uid, id) → renders code + Markdown
```

---

## 12. Demo Mode vs Production Mode

The single most important design idea in this codebase is that **every external dependency has a graceful fallback**.

| Feature | Production (configured) | Demo mode |
| ------- | ----------------------- | --------- |
| Auth backend | Firebase Authentication | `localStorage` mock |
| User database | Firestore (`reviews` collection) | `localStorage` array |
| AI review | Gemini via `streamText` | Heuristic rule-checker + Monaco diagnostics, fake-streamed in 18-char chunks |
| Translation | Gemini via `generateText` | Replaces editor with target language's starter sample |
| Banner | hidden | "Demo mode is on" banner on `/review` |

How a function decides:

```ts
if (isFirebaseConfigured && auth) { /* real */ } else { /* mock */ }

const demo = process.env.DEMO_MODE === "true"
          || !process.env.GOOGLE_GENERATIVE_AI_API_KEY;
```

This means a new developer can `git clone` and `npm run dev` and immediately see a working app, then progressively turn on real services one at a time.

---

## 13. Deploying to Vercel

1. Push the repo to GitHub.
2. On <https://vercel.com/new>, import the repo.
3. **Project → Settings → Environment Variables**: add
   - `GOOGLE_GENERATIVE_AI_API_KEY`
   - `DEMO_MODE=false`
   - All six `NEXT_PUBLIC_FIREBASE_*` values
4. Click **Deploy**. Route Handlers, Monaco's web workers, and the streaming response all work out of the box.
5. In **Firebase Console → Authentication → Settings → Authorized domains**, add your `*.vercel.app` (and any custom) domain so Email/Password login works in production.

---

## 14. Troubleshooting

| Symptom | Fix |
| ------- | --- |
| AI always responds with a "Demo mode is on" notice | Set `GOOGLE_GENERATIVE_AI_API_KEY` and `DEMO_MODE=false` in `.env.local`, then restart `npm run dev`. |
| `Firebase: Error (auth/invalid-api-key)` | One of the `NEXT_PUBLIC_FIREBASE_*` vars is wrong — re-copy them from the Firebase console. |
| History query throws `failed-precondition` | Firestore needs the composite index on `uid + createdAt`. Click the one-click link in the browser console. |
| Monaco editor never appears | Hard refresh (`Cmd+Shift+R`). A stale service worker can block Monaco's web workers. |
| Theme flickers on first load (FOUC) | The inline `<script>` in `src/app/layout.tsx` must remain — it sets the theme attribute before React hydrates. |
| `Unauthorized domain` on login in production | Add the deployed domain to Firebase **Authentication → Settings → Authorized domains**. |
| Env var changes don't take effect | Restart the dev server. Next.js reads env vars at startup only. |

---

## 15. Future Enhancements

Ideas for v2:

- GitHub repository review (paste a repo URL → review whole files)
- Multi-file review with project-level context
- Voice explanation of the AI review (text-to-speech)
- AI pair programming with inline ghost suggestions in Monaco
- Team collaboration (shared workspaces, comments on reviews)
- Code version comparison (diff two snippets and ask the AI)
- AI-generated unit tests
- AI documentation generator
- Pull request review automation (GitHub App)
- Cost telemetry per user (so you can charge per review)
- Switch the renderer to `react-markdown` if syntax highlighting in `Improved Code` becomes desirable
- Server-side session via Firebase Admin so SSR can render auth-aware pages without a client flicker

---

_Happy reviewing._
