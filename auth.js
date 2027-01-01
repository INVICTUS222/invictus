/*
 * Step 13/35/36/40 — Accounts + Firebase integration.
 *
 * HARI's Firebase project invictus-e9529 is connected via the public
 * web config in firebase-config.js (public config only, no secret).
 * This code dynamically loads the Firebase JS SDK 11.6.0 (modular
 * build from the official gstatic CDN) and provides sign-up / login /
 * logout / forgot-password / email verification / account deletion
 * plus an owner-only Firestore document at users/{uid}. If the config
 * were ever removed, every function reports "not connected", nothing
 * is sent, and INVICTUS stays fully usable local-only.
 *
 * Password safety rules encoded here:
 * - Passwords are only ever passed straight to Firebase Auth in memory.
 * - They are never saved to IndexedDB/localStorage, never logged, never
 *   put in state, backups/exports, error messages or return values.
 * - Validation results deliberately return the email only, never the
 *   password, so callers cannot accidentally persist it.
 * - Existing local IndexedDB data is NOT moved to the cloud by signing
 *   in. Any cloud migration needs HARI's separate approval later.
 */

const AUTH_FIREBASE_SDK_VERSION = '11.6.0';
const AUTH_FIREBASE_CDN =
  `https://www.gstatic.com/firebasejs/${AUTH_FIREBASE_SDK_VERSION}`;

const AUTH_REQUIRED_CONFIG_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];
const AUTH_OPTIONAL_CONFIG_KEYS = [
  'storageBucket', 'messagingSenderId', 'measurementId',
];

const AUTH_NOT_CONNECTED_MESSAGE =
  'Accounts are not connected yet. Firebase setup is still needed ' +
  '(see the setup steps), so no account was created and nothing was ' +
  'sent anywhere. INVICTUS keeps working fully on this device.';

// A config value counts only if it is a real-looking non-empty string.
// Nulls, blanks and the REPLACE_WITH_HARI_CONFIG placeholder (or any
// YOUR_... / xxx style filler) mean "not configured".
function authConfigValueReady(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!text || /\s/.test(text)) return false;
  if (/replace_with|your[_-]|placeholder|example|xxxx/i.test(text)) return false;
  return true;
}

// Inspect a config object without trusting it. Returns which required
// keys are missing; never echoes the values themselves.
function authConfigStatus(config) {
  const source = config && typeof config === 'object' ? config : {};
  const missing = AUTH_REQUIRED_CONFIG_KEYS.filter(
    (key) => !authConfigValueReady(source[key])
  );
  // Light shape checks so an obviously wrong paste is caught early.
  if (!missing.includes('authDomain') &&
      !String(source.authDomain).includes('.')) {
    missing.push('authDomain');
  }
  if (!missing.includes('projectId') &&
      !/^[a-z0-9][a-z0-9-]*$/i.test(String(source.projectId).trim())) {
    missing.push('projectId');
  }
  return {
    configured: missing.length === 0,
    missing,
    sdkVersion: AUTH_FIREBASE_SDK_VERSION,
  };
}

function authNormaliseEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function authValidateEmail(email) {
  const value = authNormaliseEmail(email);
  if (!value) return 'Enter your email address.';
  if (value.length > 254) return 'That email address is too long.';
  // Deliberately simple shape check; Firebase does the real verification.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return 'Enter a valid email address, like name@example.com.';
  }
  return '';
}

// Sign-up passwords need 8+ characters with a letter and a number
// (stricter than Firebase's 6-character minimum). Login only checks
// "not empty", so an existing shorter password is never locked out by
// this screen. The password itself is never returned or stored.
function authValidatePassword(password, mode) {
  const value = typeof password === 'string' ? password : '';
  if (!value) return 'Enter your password.';
  if (value.length > 128) return 'Password is too long (128 characters maximum).';
  if (mode === 'signup') {
    if (value.length < 8) {
      return 'Use at least 8 characters for your new password.';
    }
    if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
      return 'Use at least one letter and one number in your password.';
    }
  }
  return '';
}

// Real password-strength scoring for the sign-up meter. Scores
// length and character variety only; the password is never stored,
// returned in validation results, or logged.
function authPasswordStrength(password) {
  const value = typeof password === 'string' ? password : '';
  const checks = {
    length8: value.length >= 8,
    length12: value.length >= 12,
    letter: /[A-Za-z]/.test(value),
    number: /[0-9]/.test(value),
    mixedCase: /[a-z]/.test(value) && /[A-Z]/.test(value),
    symbol: /[^A-Za-z0-9]/.test(value),
  };
  let score = 0;
  if (checks.length8) score += 1;
  if (checks.length12) score += 1;
  if (checks.letter && checks.number) score += 1;
  if (checks.mixedCase || checks.symbol) score += 1;
  if (!value) score = 0;
  const labels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score], percent: score * 25, checks };
}

// Validate one account form. mode: 'login' | 'signup' | 'forgot'.
// Returns { ok, errors, email } — note there is NO password in the
// result, by design, so it can never be saved by accident.
function authValidateInput(input) {
  const source = input && typeof input === 'object' ? input : {};
  const mode = ['login', 'signup', 'forgot'].includes(source.mode)
    ? source.mode : 'login';
  const email = authNormaliseEmail(source.email);
  const errors = [];

  const emailError = authValidateEmail(email);
  if (emailError) errors.push(emailError);

  if (mode !== 'forgot') {
    const passwordError = authValidatePassword(source.password, mode);
    if (passwordError) errors.push(passwordError);
  }
  if (mode === 'signup') {
    const confirm = typeof source.confirmPassword === 'string'
      ? source.confirmPassword : '';
    if (!confirm) errors.push('Type your password again to confirm it.');
    else if (confirm !== source.password) {
      errors.push('The two passwords do not match. Type them again.');
    }
    const name = typeof source.name === 'string' ? source.name.trim() : '';
    if (!name) errors.push('Enter your full name.');
    else if (name.length > 80) {
      errors.push('Your name must be 80 characters or fewer.');
    }
    if (source.termsAccepted !== true) {
      errors.push('Please accept the Terms and Privacy Policy to create your account.');
    }
  }
  return { ok: errors.length === 0, errors, email, mode };
}

// Plain-English messages for Firebase Auth error codes. Unknown codes
// are shown as-is; the raw error (which never contains the password)
// is not dressed up as something it is not.
function authErrorMessage(error) {
  const code = String(error?.code || '');
  const messages = {
    AUTH_NOT_CONFIGURED: AUTH_NOT_CONNECTED_MESSAGE,
    'auth/invalid-email': 'That email address does not look valid.',
    'auth/missing-password': 'Enter your password.',
    'auth/weak-password':
      'That password is too weak. Use at least 8 characters with a letter and a number.',
    'auth/email-already-in-use':
      'An account with this email already exists. Try logging in instead.',
    'auth/invalid-credential':
      'Email or password is incorrect. Check both and try again.',
    'auth/wrong-password':
      'Email or password is incorrect. Check both and try again.',
    'auth/user-not-found':
      'Email or password is incorrect. Check both and try again.',
    'auth/user-disabled':
      'This account has been disabled. Contact the account owner for help.',
    'auth/too-many-requests':
      'Too many attempts. Wait a few minutes, then try again.',
    'auth/network-request-failed':
      'No internet connection reached Firebase. Check your connection and try again — your local data is safe either way.',
    'auth/operation-not-allowed':
      'Email/password sign-in is not switched on in Firebase yet. Enable it in Firebase Authentication settings.',
    'auth/unauthorized-domain':
      'This website domain is not authorised in Firebase yet. Add invictus222.github.io under Authentication settings.',
    'auth/no-current-user': 'Log in first, then try again.',
    'auth/requires-recent-login':
      'For safety, log in again before doing that.',
    'permission-denied':
      'Firestore refused the write. Check that the owner-only rules from firestore.rules are published.',
  };
  if (messages[code]) return messages[code];
  if (code) return `Account action failed (${code}). Your local data was not changed.`;
  return 'Account action failed. Your local data was not changed.';
}

// Only safe, displayable fields leave this module — never tokens.
function authUserSummary(user) {
  if (!user || typeof user !== 'object' || !user.uid) return null;
  return {
    uid: String(user.uid),
    email: authNormaliseEmail(user.email),
    displayName: typeof user.displayName === 'string'
      ? user.displayName.trim().slice(0, 80) : '',
    emailVerified: user.emailVerified === true,
  };
}

function authUserDocPath(uid) {
  return `users/${String(uid || '')}`;
}

// What the Profile account card should show, derived from real state:
// 'not-connected' (no config) | 'signed-out' | 'signed-in', plus busy.
function authUiState({ configured, user, busy } = {}) {
  if (!configured) {
    return {
      status: 'not-connected',
      chip: 'Not connected',
      heading: 'Account — setup needed',
      canSubmit: false,
    };
  }
  if (user) {
    return {
      status: 'signed-in',
      chip: 'Signed in',
      heading: 'Account',
      canSubmit: !busy,
    };
  }
  return {
    status: 'signed-out',
    chip: 'Signed out',
    heading: 'Account',
    canSubmit: !busy,
  };
}

function authNotConfiguredError() {
  const error = new Error(AUTH_NOT_CONNECTED_MESSAGE);
  error.code = 'AUTH_NOT_CONFIGURED';
  return error;
}

// Default SDK loader: dynamic import of the official modular build.
// Only ever called after a real config is present, so local-only use
// downloads nothing and works fully offline.
async function authLoadFirebaseSdk() {
  const [appModule, authModule, firestoreModule] = await Promise.all([
    import(`${AUTH_FIREBASE_CDN}/firebase-app.js`),
    import(`${AUTH_FIREBASE_CDN}/firebase-auth.js`),
    import(`${AUTH_FIREBASE_CDN}/firebase-firestore.js`),
  ]);
  return { app: appModule, auth: authModule, firestore: firestoreModule };
}

/*
 * Create an auth client. Options are injectable for tests:
 * - getConfig(): returns the config object (default: the global from
 *   firebase-config.js, read at call time so a later config is seen).
 * - loadSdk(): returns { app, auth, firestore } SDK modules (default:
 *   the real dynamic-import loader above). Tests pass a fake SDK, so
 *   no network and no real Firebase project are ever touched in tests.
 */
function createInvictusAuth(options = {}) {
  const getConfig = typeof options.getConfig === 'function'
    ? options.getConfig
    : () => globalThis.INVICTUS_FIREBASE_CONFIG;
  const loadSdk = typeof options.loadSdk === 'function'
    ? options.loadSdk : authLoadFirebaseSdk;

  let sdkPromise = null;
  let services = null;

  function configStatus() {
    return authConfigStatus(getConfig());
  }

  function isConfigured() {
    return configStatus().configured;
  }

  // Load + initialise Firebase exactly once. Throws AUTH_NOT_CONFIGURED
  // BEFORE any download when the placeholder config is still in place.
  async function ensureServices() {
    if (services) return services;
    const status = configStatus();
    if (!status.configured) throw authNotConfiguredError();
    if (!sdkPromise) {
      sdkPromise = (async () => {
        const sdk = await loadSdk();
        const raw = getConfig() || {};
        const config = {};
        for (const key of [...AUTH_REQUIRED_CONFIG_KEYS,
          ...AUTH_OPTIONAL_CONFIG_KEYS]) {
          if (authConfigValueReady(raw[key])) config[key] = raw[key].trim();
        }
        let app;
        try { app = sdk.app.getApp('invictus'); }
        catch (ignored) { app = sdk.app.initializeApp(config, 'invictus'); }
        if (app.options?.projectId && app.options.projectId !== config.projectId) {
          const e = new Error('Firebase app project mismatch.'); e.code='AUTH_CONFIG_MISMATCH'; throw e;
        }
        const auth = sdk.auth.getAuth(app);
        // Persistence is deliberately NOT forced here: Step 40
        // Remember-me chooses LOCAL vs SESSION at sign-in time, and
        // forcing LOCAL on init could upgrade a session-only login.
        return { sdk, app, auth, db: sdk.firestore.getFirestore(app) };
      })();
      // A failed load (e.g. offline) must not poison later retries.
      sdkPromise.catch(() => { sdkPromise = null; });
    }
    services = await sdkPromise;
    return services;
  }

  // Create/update the owner-only profile document users/{uid}. Stores
  // identity fields only — never a password or token, and never the
  // local IndexedDB records (cloud migration needs separate approval).
  async function ensureUserDoc(user) {
    const { sdk, db } = await ensureServices();
    const summary = authUserSummary(user);
    if (!summary) throw new Error('No signed-in user for profile document.');
    const ref = sdk.firestore.doc(db, 'users', summary.uid);
    const snapshot = await sdk.firestore.getDoc(ref);
    const now = typeof sdk.firestore.serverTimestamp === 'function'
      ? sdk.firestore.serverTimestamp() : new Date().toISOString();
    if (snapshot.exists()) {
      await sdk.firestore.setDoc(ref, {
        uid: summary.uid,
        email: summary.email,
        displayName: summary.displayName,
        updatedAt: now,
      }, { merge: true });
      return 'updated';
    }
    await sdk.firestore.setDoc(ref, {
      uid: summary.uid,
      email: summary.email,
      displayName: summary.displayName,
      schemaVersion: 1,
      localDataMigration: 'not-started',
      createdAt: now,
      updatedAt: now,
    });
    return 'created';
  }

  // The account itself may succeed while the profile document fails
  // (e.g. rules not published yet). Report both facts honestly instead
  // of pretending the whole sign-up failed or fully succeeded.
  async function withUserDoc(user) {
    const summary = authUserSummary(user);
    try {
      const profileDoc = await ensureUserDoc(user);
      return { user: summary, profileDoc, warning: '' };
    } catch (error) {
      return {
        user: summary,
        profileDoc: 'failed',
        warning: 'Your account works, but the cloud profile document ' +
          `could not be saved yet: ${authErrorMessage(error)}`,
      };
    }
  }

  async function signUp({ name, email, password, confirmPassword, termsAccepted } = {}) {
    const check = authValidateInput({
      mode: 'signup', name, email, password, confirmPassword, termsAccepted,
    });
    if (!check.ok) {
      const error = new Error(check.errors.join(' '));
      error.code = 'AUTH_VALIDATION';
      error.errors = check.errors;
      throw error;
    }
    const { sdk, auth } = await ensureServices();
    if (typeof sdk.auth.setPersistence === 'function' &&
        sdk.auth.browserLocalPersistence) {
      await sdk.auth.setPersistence(auth, sdk.auth.browserLocalPersistence);
    }
    const credential = await sdk.auth.createUserWithEmailAndPassword(
      auth, check.email, password
    );
    // Step 27: send verification email so the address is proven yours.
    let verificationSent = false;
    if (typeof sdk.auth.sendEmailVerification === 'function') {
      try {
        await sdk.auth.sendEmailVerification(credential.user);
        verificationSent = true;
      } catch (ignored) { /* account exists; user can retry later */ }
    }
    const displayName = typeof name === 'string' ? name.trim() : '';
    if (displayName && typeof sdk.auth.updateProfile === 'function') {
      try {
        await sdk.auth.updateProfile(credential.user, { displayName });
      } catch (ignored) {
        // Name is cosmetic; the account itself is already created.
      }
    }
    const result = await withUserDoc(credential.user);
    return { ...result, verificationSent };
  }

  async function signIn({ email, password, rememberMe = true } = {}) {
    const check = authValidateInput({ mode: 'login', email, password });
    if (!check.ok) {
      const error = new Error(check.errors.join(' '));
      error.code = 'AUTH_VALIDATION';
      error.errors = check.errors;
      throw error;
    }
    const { sdk, auth } = await ensureServices();
    // Remember me: LOCAL survives browser restart; SESSION ends when
    // the tab/browser session ends. Applied BEFORE sign-in, as
    // Firebase requires. A persistence failure is surfaced honestly
    // instead of silently signing in with the wrong lifetime.
    const persistence = rememberMe
      ? sdk.auth.browserLocalPersistence
      : sdk.auth.browserSessionPersistence;
    if (typeof sdk.auth.setPersistence === 'function' && persistence) {
      await sdk.auth.setPersistence(auth, persistence);
    }
    const credential = await sdk.auth.signInWithEmailAndPassword(
      auth, check.email, password
    );
    return withUserDoc(credential.user);
  }

  async function signOut() {
    const { sdk, auth } = await ensureServices();
    await sdk.auth.signOut(auth);
    return { user: null };
  }

  async function resetPassword({ email } = {}) {
    const check = authValidateInput({ mode: 'forgot', email });
    if (!check.ok) {
      const error = new Error(check.errors.join(' '));
      error.code = 'AUTH_VALIDATION';
      error.errors = check.errors;
      throw error;
    }
    const { sdk, auth } = await ensureServices();
    try { await sdk.auth.sendPasswordResetEmail(auth, check.email); }
    catch (error) {
      // Anti-enumeration: unknown email looks identical to success.
      if (error?.code !== 'auth/user-not-found') throw error;
    }
    return { email: check.email };
  }

  /*
   * Subscribe to session changes. Callback receives
   * (userSummaryOrNull, { configured }). With the placeholder config
   * it fires once immediately with (null, { configured: false }),
   * downloads nothing, and returns a no-op unsubscribe. With a real
   * config it wires Firebase's onAuthStateChanged; the returned
   * unsubscribe also cancels a still-pending setup.
   */
  async function resendVerification() {
    const { sdk, auth } = await ensureServices();
    const user = auth.currentUser;
    if (!user) { const e=new Error('Log in first.'); e.code='auth/no-current-user'; throw e; }
    if (user.emailVerified) return { alreadyVerified: true };
    await sdk.auth.sendEmailVerification(user);
    return { sent: true, email: authNormaliseEmail(user.email) };
  }

  // Account deletion: re-authenticate with current password, delete the
  // owner-only Firestore profile doc, then delete the Auth user. Local
  // IndexedDB data is NOT deleted (separate explicit reset in Settings).
  async function deleteAccount({ password } = {}) {
    if (!password) { const e=new Error('Enter your current password to delete the account.'); e.code='AUTH_VALIDATION'; throw e; }
    const { sdk, auth, db } = await ensureServices();
    const user = auth.currentUser;
    if (!user) { const e=new Error('Log in first.'); e.code='auth/no-current-user'; throw e; }
    const credential = sdk.auth.EmailAuthProvider.credential(user.email, password);
    await sdk.auth.reauthenticateWithCredential(user, credential);
    try { await sdk.firestore.deleteDoc(sdk.firestore.doc(db, 'users', user.uid)); } catch (ignored) {}
    await sdk.auth.deleteUser(user);
    return { deleted: true };
  }

  function onAuthState(callback) {
    if (typeof callback !== 'function') return () => {};
    if (!isConfigured()) {
      callback(null, { configured: false });
      return () => {};
    }
    let cancelled = false;
    let unsubscribe = null;
    ensureServices()
      .then(({ sdk, auth }) => {
        if (cancelled) return;
        unsubscribe = sdk.auth.onAuthStateChanged(
          auth,
          (user) => callback(authUserSummary(user), { configured: true }),
          () => callback(null, { configured: true })
        );
      })
      .catch(() => {
        if (!cancelled) callback(null, { configured: true });
      });
    return () => {
      cancelled = true;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }

  function currentUser() {
    return services ? authUserSummary(services.auth.currentUser) : null;
  }
  async function getIdToken() {
    if (!services?.auth.currentUser) return null;
    try { return await services.auth.currentUser.getIdToken(); }
    catch { return null; }
  }

  return {
    configStatus,
    isConfigured,
    signUp,
    signIn,
    signOut,
    resetPassword,
    resendVerification,
    deleteAccount,
    onAuthState,
    currentUser,
    getIdToken,
    ensureUserDoc,
    validateInput: authValidateInput,
    passwordStrength: authPasswordStrength,
    errorMessage: authErrorMessage,
    uiState: authUiState,
    userDocPath: authUserDocPath,
    sdkVersion: AUTH_FIREBASE_SDK_VERSION,
    notConnectedMessage: AUTH_NOT_CONNECTED_MESSAGE,
  };
}

// The app-wide client. Reads firebase-config.js at call time.
const InvictusAuth = createInvictusAuth();
globalThis.InvictusAuth = InvictusAuth;
