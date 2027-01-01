// Step 43 — Multiple student accounts & secure logout (pure logic).
// Isolation is by authenticated Firebase UID: each account gets its
// own IndexedDB database (invictus-db-<uid>); pre-account data stays
// in the separate guest/legacy database (invictus-db) and is never
// auto-assigned to the first sibling who signs in. Local partitioning
// is separation, not encryption. Cloud docs stay owner-only
// (users/{uid} Firestore rules); full-record cloud sync is not built.
const ACCOUNT_REGISTRY_KEY = 'invictus_known_accounts_v1';
function accountSpaceName(uid) {
  if (!uid) return 'invictus-db';
  const clean = String(uid).replace(/[^A-Za-z0-9_-]/g, '');
  if (!clean || clean.length > 128) return null;
  return `invictus-db-${clean}`;
}
function accountRegistryRead(storage) {
  try {
    const raw = storage?.getItem(ACCOUNT_REGISTRY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((a) =>
      a && typeof a.uid === 'string' && typeof a.email === 'string')
      .map((a) => ({ uid: a.uid.slice(0, 128),
        name: String(a.name || '').slice(0, 80),
        email: a.email.slice(0, 160),
        photo: String(a.photo || '').slice(0, 500) })) : [];
  } catch { return []; }
}
// Registry holds identity only (name/email/photo) — never private data.
function accountRegistryRemember(storage, user) {
  if (!storage || !user?.uid || !user?.email) return [];
  const list = accountRegistryRead(storage)
    .filter((a) => a.uid !== user.uid);
  list.unshift({ uid: user.uid,
    name: String(user.displayName || '').slice(0, 80),
    email: String(user.email).slice(0, 160),
    photo: String(user.photoURL || '').slice(0, 500) });
  const capped = list.slice(0, 10);
  try { storage.setItem(ACCOUNT_REGISTRY_KEY, JSON.stringify(capped)); }
  catch { /* registry is a convenience only */ }
  return capped;
}
function accountSwitchPlan(currentUid, targetUid) {
  if (!targetUid) return { ok: false, error: 'Choose an account.' };
  if (currentUid === targetUid) {
    return { ok: false, error: 'That account is already signed in.' };
  }
  // Every switch requires fresh authentication for the target account.
  return { ok: true, requiresAuth: true, signOutFirst: Boolean(currentUid) };
}
function accountGuestImportPlan(guestState, accountState) {
  const count = (s) => ({
    subjects: s?.subjects?.length || 0,
    tasks: s?.homework?.length || 0,
    notes: s?.notes?.length || 0,
    studyItems: s?.studyItems?.length || 0,
  });
  return {
    guest: count(guestState), account: count(accountState),
    requiresConfirmation: true, originalPreserved: true,
    warning: 'This copies guest/device data into your account space. ' +
      'The original guest data stays untouched. Account data currently ' +
      'in this space will be replaced — export a backup first if unsure.',
  };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ACCOUNT_REGISTRY_KEY, accountSpaceName,
    accountRegistryRead, accountRegistryRemember, accountSwitchPlan,
    accountGuestImportPlan };
}
