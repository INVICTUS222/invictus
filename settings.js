
// Step 11: profile edits go through the same validation as onboarding
// (profile.js). Invalid input throws and nothing is saved. No account,
// password or Firebase data is ever stored here.
function updateProfileSettings(db, patch) {
  if (typeof updateProfile === 'function') return updateProfile(db, patch);
  return {
    ...db,
    profile: { ...db.profile, ...patch },
  };
}

function updatePreferenceSettings(db, patch) {
  if (typeof updatePreferences === 'function') return updatePreferences(db, patch);
  return {
    ...db,
    preferences: { ...db.preferences, ...patch },
  };
}

function toggleDarkTheme(db) {
  return {
    ...db,
    preferences: { ...db.preferences, darkMode: !db.preferences.darkMode },
  };
}

function downloadJsonFile(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function exportBackupJson() {
  const backup = await InvictusDB.exportData();
  const date = new Date().toISOString().slice(0, 10);
  downloadJsonFile(`invictus-backup-${date}.json`, backup);
  return backup;
}

const INVICTUS_MAX_IMPORT_BYTES = 5 * 1024 * 1024;

async function readImportJsonFile(file) {
  if (!file) {
    const error = new Error('Choose a JSON backup file first.');
    error.code = 'IMPORT_FILE_REQUIRED';
    throw error;
  }
  if (file.size > INVICTUS_MAX_IMPORT_BYTES) {
    const error = new Error('Import file is larger than 5 MB and was not read.');
    error.code = 'IMPORT_TOO_LARGE';
    throw error;
  }
  const text = await file.text();
  try {
    return JSON.parse(text);
  } catch (cause) {
    const error = new Error('Import file is not valid JSON. Existing data was not changed.');
    error.code = 'IMPORT_INVALID_JSON';
    error.cause = cause;
    throw error;
  }
}

function previewImportJson(data) {
  return InvictusDB.previewImport(data);
}

async function importBackupJson(data, options = {}) {
  return InvictusDB.importData(data, options);
}

function downloadLegacyRecoveryText(raw) {
  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'invictus-legacy-recovery.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
