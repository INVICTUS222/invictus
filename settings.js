
function updateProfileSettings(db, patch) {
  return {
    ...db,
    profile: { ...db.profile, ...patch },
  };
}

function toggleDarkTheme(db) {
  return {
    ...db,
    preferences: { ...db.preferences, darkMode: !db.preferences.darkMode },
  };
}

function exportBackupJson(db) {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'invictus-backup.json';
  a.click();
  URL.revokeObjectURL(url);
}
