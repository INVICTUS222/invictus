# INVICTUS

HARI's personal life-management and productivity app — customisable
dashboard, academics (typed/weighted marks, subject details/archive,
attendance incl. leave, timetable with breaks/room/teacher), planner
with recurring tasks and tiny local attachments, safe rich-text notes,
progress analytics, goals, healthy achievements, habits, focus timer,
budget and profile, in a premium dark purple/black design.

- Vanilla HTML, CSS and JavaScript. No framework, no build step.
- Local-first: all data stays on the device in IndexedDB.
- Accounts (Step 13): sign-up / login / logout / forgot-password UI and
  Firebase Auth + Firestore integration code are ready, but no Firebase
  project is connected yet (`firebase-config.js` is an all-null
  placeholder), so accounts are honestly blocked and the app remains
  fully local-only. See `FIREBASE-SETUP.md` and `firestore.rules`.
  Signing in never moves local data to the cloud by itself.
- Installable PWA (manifest + service worker) with offline app shell.
- Export/import backup with preview, confirmation and rollback in Profile.
- INVICTUS AI is local generators over HARI's shared categories only.
  Real cloud AI needs HARI's own secure backend — see
  `AI-BACKEND-SETUP.md`. No API key ever goes in this app or repo.

Open `index.html` through any static file server, or use the GitHub Pages
site, then Add to Home Screen on iPhone.
