/*
 * Step 36 — Firebase web configuration for HARI's INVICTUS project.
 *
 * Console setup completed 2027-01-01: project invictus-e9529, Web app
 * "INVICTUS web", Email/Password sign-in enabled, authorised domain
 * invictus222.github.io, Firestore (asia-south1, production mode) with
 * the owner-only rules from firestore.rules published.
 *
 * Safety rules:
 * - Only the public Firebase *web* config identifiers belong here
 *   (apiKey, authDomain, projectId, appId, and the optional fields).
 *   These identify the project; they are not a password.
 * - NEVER put a password, a private key, a service-account key, or any
 *   other secret in this file or anywhere else in INVICTUS.
 * - Security comes from Firebase Authentication plus the owner-only
 *   Firestore rules in firestore.rules — not from hiding this config.
 * - Signing in does not move local IndexedDB data to the cloud; cloud
 *   sync/migration is a separate step needing HARI's approval first.
 */
globalThis.INVICTUS_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDzgVDfTz3YA6jtrHsD54uaYg1bQUeWAJ0",
  authDomain: "invictus-e9529.firebaseapp.com",
  projectId: "invictus-e9529",
  storageBucket: "invictus-e9529.firebasestorage.app",
  messagingSenderId: "594050279226",
  appId: "1:594050279226:web:4675b74ab3e7eeff879203",
  measurementId: "G-P9BF5D8QZD",
};
