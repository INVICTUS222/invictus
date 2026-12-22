// Step 16 — More section helpers (pure logic, no DOM, no network).
// The list follows HARI's photo: Notifications, Tasks & Deadlines,
// Target Calculator, Achievements, Backup & Sync, Settings and
// Help & Support. Every row opens a real screen or a real deep-linked
// section; subtitles/counts come only from HARI's saved records.
// Honesty rules: no fake push notifications are claimed, Firebase
// sync is labelled not connected until HARI's config exists, and no
// support email/phone is invented.

const MORE_ITEMS = [
  { id: 'notifications', label: 'Notifications', tab: 'notifications', focusId: '' },
  { id: 'tasks-deadlines', label: 'Tasks & Deadlines', tab: 'tasks-deadlines', focusId: '' },
  { id: 'target-calculator', label: 'Target Calculator', tab: 'academics', focusId: 'section-target-calculator' },
  { id: 'achievements', label: 'Achievements', tab: 'goals', focusId: 'section-achievements' },
  { id: 'backup-sync', label: 'Backup & Sync', tab: 'backup-sync', focusId: '' },
  { id: 'settings', label: 'Settings', tab: 'profile', focusId: 'section-settings' },
  { id: 'help-support', label: 'Help & Support', tab: 'help-support', focusId: '' },
];

function moreItemById(id) {
  return MORE_ITEMS.find((item) => item.id === id) || null;
}

// Saved notifications exactly as stored (newest last in the database,
// shown newest first here). Nothing is generated or back-dated.
function moreSavedNotifications(state) {
  return [...(state?.notifications || [])].reverse().map((note) => ({
    id: note.id,
    text: String(note.text || ''),
    read: Boolean(note.read),
  }));
}

function moreUnreadCount(state) {
  return (state?.notifications || []).filter((note) => !note.read).length;
}

// In-app reminders computed from real records only: pending work that
// is overdue or due today, and dated events/exams today or tomorrow.
// These are shown inside INVICTUS; they are not push notifications.
function moreDueReminders(state, todayKey) {
  const tomorrowKey = plannerAddDays(todayKey, 1);
  const reminders = [];
  (state?.homework || []).forEach((task) => {
    if (task.done) return;
    const dateKey = plannerTaskDateKey(task);
    if (!dateKey || dateKey > todayKey) return;
    reminders.push({
      id: `task:${task.id}`,
      title: task.title,
      kind: plannerTaskKind(task),
      dateKey,
      label: dateKey < todayKey
        ? `Overdue · was due ${plannerFormatShortDate(dateKey)}`
        : 'Due today',
      overdue: dateKey < todayKey,
    });
  });
  (state?.events || []).forEach((event) => {
    const dateKey = plannerEventDateKey(event);
    if (!dateKey || dateKey < todayKey || dateKey > tomorrowKey) return;
    reminders.push({
      id: `event:${event.id}`,
      title: event.title,
      kind: 'event',
      dateKey,
      label: dateKey === todayKey ? 'Today' : 'Tomorrow',
      overdue: false,
    });
  });
  return reminders.sort((a, b) =>
    Number(b.overdue) - Number(a.overdue) ||
    a.dateKey.localeCompare(b.dateKey) ||
    String(a.title).localeCompare(String(b.title)));
}

// Tasks & Deadlines: every saved task/homework/deadline, pending
// first (overdue, then today, then upcoming, then undated), done
// items last with their real state. No dates are invented.
function moreTaskDeadlineItems(state, todayKey) {
  const rank = (item) => {
    if (item.done) return 4;
    if (item.dateKey && item.dateKey < todayKey) return 0;
    if (item.dateKey === todayKey) return 1;
    if (item.dateKey) return 2;
    return 3;
  };
  return (state?.homework || [])
    .map((task) => plannerTaskItem(task, todayKey))
    .sort((a, b) =>
      rank(a) - rank(b) ||
      String(a.dateKey || '9999-12-31').localeCompare(String(b.dateKey || '9999-12-31')) ||
      String(a.title).localeCompare(String(b.title)));
}

function moreTaskDeadlineSummary(state, todayKey) {
  const items = moreTaskDeadlineItems(state, todayKey);
  return {
    total: items.length,
    pending: items.filter((item) => !item.done).length,
    done: items.filter((item) => item.done).length,
    overdue: items.filter((item) =>
      !item.done && item.dateKey && item.dateKey < todayKey).length,
    dueToday: items.filter((item) =>
      !item.done && item.dateKey === todayKey).length,
    deadlines: items.filter((item) => item.type === 'deadline').length,
  };
}

// Honest browser-notification permission wording. INVICTUS does not
// send push notifications yet, whatever this permission says.
function morePermissionLabel(supported, permission) {
  if (!supported) {
    return 'This browser does not offer notification permission to INVICTUS.';
  }
  if (permission === 'granted') {
    return 'Browser permission is granted, but INVICTUS background push is not switched on yet — reminders show inside the app only.';
  }
  if (permission === 'denied') {
    return 'Browser permission is blocked. Reminders still show inside INVICTUS; nothing is sent to your phone.';
  }
  return 'Browser permission has not been asked. INVICTUS does not send push notifications yet — reminders show inside the app only.';
}

// Backup & Sync truth table. Local backup always works; cloud sync
// exists only with HARI's real Firebase config and a signed-in user,
// and even then local data is not silently uploaded by this screen.
function moreSyncStatus(accountConfigured, accountUser) {
  if (!accountConfigured) {
    return {
      connected: false,
      label: 'Cloud sync not connected',
      detail: 'Firebase is not set up yet, so nothing leaves this phone. Local backup export/import below works fully offline.',
    };
  }
  if (!accountUser) {
    return {
      connected: false,
      label: 'Cloud sync: signed out',
      detail: 'Firebase is configured but nobody is signed in. Local backup below still works; sign in from Profile to use your account.',
    };
  }
  return {
    connected: true,
    label: `Signed in as ${accountUser.email || 'your account'}`,
    detail: 'Your account is signed in. Local backup export/import below remains your full offline copy.',
  };
}

// Real help content. No invented contact details: support is the
// person who set INVICTUS up with HARI, reached the usual way.
const MORE_HELP_TOPICS = [
  {
    id: 'install',
    title: 'Install INVICTUS on your iPhone',
    body: 'Open the INVICTUS link in Safari, tap Share, tap Add to Home Screen, then Add. Open INVICTUS from the new Home Screen icon. Safari is only needed for this one-time install.',
  },
  {
    id: 'daily',
    title: 'Use INVICTUS every day',
    body: 'Home shows today at a glance. Study holds subjects, marksheets, attendance and the target calculator. AI holds notes and local commands. Progress shows analytics from your real records. Profile holds settings, backup and your account. The Menu button opens Main sections, and More holds notifications, tasks, achievements, backup, settings and this help.',
  },
  {
    id: 'backup',
    title: 'Back up and restore',
    body: 'More → Backup & Sync → Export backup saves one JSON file with all your data. Keep it somewhere safe. Import backup shows a preview and asks before replacing anything, and a rollback copy is saved first so you can undo.',
  },
  {
    id: 'offline',
    title: 'Offline use',
    body: 'After INVICTUS has loaded once, your saved data stays on this phone in IndexedDB and the app shell is cached, so core screens open without internet. Do not clear Safari site data — that can delete local INVICTUS data. Export a backup first if you ever must.',
  },
  {
    id: 'accounts',
    title: 'Accounts and sync',
    body: 'Sign-up, login, logout and forgot-password screens are ready in Profile. Real accounts switch on only after the Firebase project is created and connected; until then INVICTUS says setup is needed and sends nothing. Your password is never saved on this phone or in backups.',
  },
  {
    id: 'trouble',
    title: 'If something looks wrong',
    body: 'Refresh once while online if an old version shows. Check More → Notifications for overdue work. If data looks missing, do not reset — first export a backup, then check Backup & Sync for a rollback copy. Empty screens mean nothing is saved yet; INVICTUS never fills in sample data.',
  },
  {
    id: 'support',
    title: 'Support',
    body: 'INVICTUS is your personal app, so there is no public support desk, email or phone number to invent here. For help, message INVICTUS (your Muse assistant) in the usual chat and describe what you see on screen.',
  },
];
