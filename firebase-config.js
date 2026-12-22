/*
 * Step 13 — Firebase web configuration placeholder.
 *
 * REPLACE_WITH_HARI_CONFIG
 *
 * This file intentionally contains NO real Firebase project values yet.
 * HARI: after creating your own Firebase project (see FIREBASE-SETUP.md),
 * the real web-app config object goes here in place of the nulls below.
 *
 * Safety rules:
 * - Only the public Firebase *web* config identifiers belong here
 *   (apiKey, authDomain, projectId, appId, and the optional fields).
 *   These identify the project; they are not a password.
 * - NEVER put a password, a private key, a service-account key, or any
 *   other secret in this file or anywhere else in INVICTUS.
 * - Security comes from Firebase Authentication plus the owner-only
 *   Firestore rules in firestore.rules — not from hiding this config.
 * - While every value below is null, INVICTUS stays fully local-only:
 *   the account screen explains that setup is needed, no account or
 *   session is created, and the Firebase SDK is never even downloaded.
 * - After pasting a real config, bump the service-worker cache version
 *   in service-worker.js so phones pick the new file up promptly.
 */
globalThis.INVICTUS_FIREBASE_CONFIG = {
  apiKey: null, // REPLACE_WITH_HARI_CONFIG
  authDomain: null, // REPLACE_WITH_HARI_CONFIG
  projectId: null, // REPLACE_WITH_HARI_CONFIG
  storageBucket: null, // REPLACE_WITH_HARI_CONFIG (optional)
  messagingSenderId: null, // REPLACE_WITH_HARI_CONFIG (optional)
  appId: null, // REPLACE_WITH_HARI_CONFIG
  measurementId: null, // REPLACE_WITH_HARI_CONFIG (optional)
};
