# INVICTUS

HARI's personal life-management and productivity app — academics (marks,
attendance, timetable), planner, notes, progress analytics, goals, habits,
focus timer, budget and profile, in a premium dark purple/black design.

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

Open `index.html` through any static file server, or use the GitHub Pages
site, then Add to Home Screen on iPhone.
