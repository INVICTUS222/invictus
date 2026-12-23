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
