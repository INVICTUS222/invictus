# INVICTUS — Firebase setup for HARI (Step 13 accounts)

Accounts are **not live yet**. The app already has the sign-up / login /
logout / forgot-password screens and the integration code (`auth.js`),
but they stay blocked — honestly labelled "Not connected" — until your
own Firebase project config is added. INVICTUS keeps working fully
local-only in the meantime, and your data on this phone is not moved
anywhere by signing in. Moving local data to the cloud is a separate
step that needs your approval first.

You can do all of this on your iPhone in Safari. It is free (Spark
plan). Take it slowly, one step at a time.

## Safety first

- **Never send anyone your password** — not to Muse, not in a screenshot.
- The Firebase **web config** (apiKey, authDomain, projectId, appId…)
  is safe to share with Muse: it only identifies the project, like an
  address. Security comes from the login system + the rules below.
- Never download or share a **service-account / private key** file.
  INVICTUS never needs one.

## Steps

1. Open **console.firebase.google.com** in Safari and sign in with your
   Google account.
2. Tap **Create a project** (or "Add project"). Name it e.g.
   `invictus-hari`. Google Analytics is optional — you can turn it off.
   Wait for the project to finish creating.
3. On the project home, tap the **web icon `</>`** ("Add app" → Web).
   Nickname it `INVICTUS web`. Do **not** tick Firebase Hosting.
   Tap **Register app**.
4. Firebase shows a `firebaseConfig` code block. **Copy the whole
   block and send it to Muse** (config only — never your password).
   Muse pastes it into `firebase-config.js`, replacing the
   `REPLACE_WITH_HARI_CONFIG` nulls, and bumps the offline cache.
   Then tap **Continue to console**.
5. Turn on email login: left menu **Build → Authentication → Get
   started → Sign-in method → Email/Password → Enable → Save.**
6. Add the website domain: **Authentication → Settings → Authorised
   domains → Add domain →** type `invictus222.github.io` **→ Add.**
   (Without this, login on the published site is refused.)
7. Create the database: **Build → Firestore Database → Create
   database →** choose a location near you (e.g. Mumbai `asia-south1`
   if offered) **→ Start in production mode → Create.**
8. Paste the security rules: **Firestore Database → Rules** tab →
   delete what is there → paste the full contents of
   **`firestore.rules`** from this repo → **Publish.**
   These rules mean: each signed-in user can touch only their own
   `users/{their-id}` document. Nobody else can read it.
9. Tell Muse "Firebase is ready" and approve publishing. Then test on
   your iPhone: Profile → Account → Sign up with your email, log out,
   log in again, and try **Forgot password** to see the reset email.

## What happens after setup

- Sign-up creates your Firebase account plus one small cloud profile
  document at `users/{your-uid}` (email, display name, timestamps —
  **never your password**; Firebase stores passwords securely itself).
- Your existing subjects, tasks, notes etc. **stay in IndexedDB on
  your phone**. Signing in does not upload, move or delete them.
- Cloud sync / migration of that local data is a later, separate step
  and will only happen with your explicit approval and a backup first.
- If anything is missing (config, Email/Password switch, authorised
  domain, rules), the account screen shows a plain-English error and
  the app keeps working local-only. Nothing is faked.
