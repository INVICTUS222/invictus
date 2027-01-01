# INVICTUS — Secure Real-AI Backend Setup

Status: **not connected**. INVICTUS AI today is local generators over
HARI's shared categories only. No cloud answer is simulated.

## Why a backend is required
An API key inside a web app / GitHub repo is public to anyone who
opens the page. The key must live only in a backend secret manager.

## Setup steps (HARI + Muse, in order)
1. HARI creates the Firebase project (see FIREBASE-SETUP.md) and
   sends Muse only the web config — never a password or API key.
2. Create a backend HARI owns (e.g. Firebase Cloud Functions on the
   same project). Store the AI provider key in its secret manager.
3. Backend verifies the Firebase ID token on every request,
   rate-limits per user, caps request size, and logs no private text.
4. The app sends only AI-share-enabled categories, only after HARI's
   explicit consent per connection, over HTTPS.
5. HARI pastes the backend HTTPS URL in INVICTUS Settings → Real AI
   backend, then Muse wires the client call, error states and
   tests with HARI. Until step 5 passes live tests, the UI must keep
   saying "Local only / not connected".

## Blockers
Firebase project/config, backend deployment, provider account/key
(kept in backend secrets), and HARI's explicit consent + budget
decision (free-tier limits first; ₹0 approach preserved).

## AI Study System backend contract (Steps 37-40)

The AI Study System (More → AI Study System) works locally from
HARI's own material with no backend: extractive notes, flashcards
+ spaced repetition, quizzes, written-test estimates, AI Solve
from material, exam/planner generation, browser-TTS podcast,
live tutor where speech APIs exist, and interactive simulations.

Cloud features activate only through the same secure backend URL
(Settings → Real AI backend). The app sends, only after a
permission preview and HARI's confirmation:

`POST {app:"INVICTUS", version:1, task, subject, chapter, mode,
question, material}` where task is one of `study-assistant`,
`solve`, `written-evaluation` (future: `ocr`, `transcribe`,
`youtube-transcript`, `tts-audio`). Expected reply JSON:
`{answer: "..."}`. The backend must verify the Firebase ID token,
rate-limit, cap sizes, keep the provider key in its secret
manager, and log no private text. PDF/Word/PowerPoint extraction,
image OCR, audio transcription, YouTube transcripts and
downloadable generated audio stay honestly "provider required"
until that backend exists and passes live tests.
