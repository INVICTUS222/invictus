# INVICTUS — Firebase setup for HARI (Steps 13/35/36 accounts)

## Status (2027-01-01)

Console setup is **completed** and the config is integrated locally in
Step 36, but this is **not published yet** and live signup/login has
**not** been tested on a phone yet. Do not claim live login works
until HARI approves publishing Steps 35+36 and a real iPhone/Android
sign-up → log out → log in → forgot-password test passes.

Completed in the Firebase console on 2027-01-01 (free Spark plan):

- Project `invictus-e9529` created.
- Web app "INVICTUS web" registered (no Firebase Hosting); its public
  web config is in `firebase-config.js`.
- Authentication → Email/Password enabled (email link disabled).
- Authorised domain `invictus222.github.io` added.
- Firestore Database created: Standard edition, `asia-south1`
  (Mumbai), production mode.
- Owner-only rules from `firestore.rules` published.
- No test user was created.

Your data on this phone is not moved anywhere by signing in. Moving
local data to the cloud is a separate step that needs your approval
first.

## Safety first

- **Never send anyone your password** — not to Muse, not in a screenshot.
- The Firebase **web config** (apiKey, authDomain, projectId, appId…)
  is safe to share with Muse: it only identifies the project, like an
  address. Security comes from the login system + the rules below.
- Never download or share a **service-account / private key** file.
  INVICTUS never needs one.

## Next step (needs HARI's approval)

1. HARI approves publishing Steps 35+36.
2. After publishing, test on iPhone (and Android if possible):
   Profile → Account → Sign up with your email, verify email if asked,
   log out, log in again, and try **Forgot password** to see the
   reset email.
3. Report exactly what worked and any error message shown.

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
