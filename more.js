// Step 16 — More section helpers (pure logic, no DOM, no network).
// The list follows HARI's photo: Notifications, Tasks & Deadlines,
// Target Calculator, Achievements, Backup & Sync, Settings and
// Help & Support. Every row opens a real screen or a real deep-linked
// section; subtitles/counts come only from HARI's saved records.
// Honesty rules: no fake push notifications are claimed, Firebase
// sync is labelled not connected until HARI's config exists, and no
// support email/phone is invented.

const MORE_ITEMS = [
  { id: 'invictus-ai', label: 'INVICTUS AI', tab: 'notes', focusId: '' },
  { id: 'ai-study', label: 'AI Study System', tab: 'ai-study', focusId: '' },
  { id: 'global-edu', label: 'Global Education', tab: 'global-edu', focusId: '' },
  { id: 'account', label: 'Account & Logout', tab: 'profile', focusId: 'section-account' },
  { id: 'progress', label: 'Progress', tab: 'progress', focusId: '' },
  { id: 'profile', label: 'Profile', tab: 'profile', focusId: '' },
  { id: 'notifications', label: 'Notifications', tab: 'notifications', focusId: '' },
  { id: 'tasks-deadlines', label: 'Tasks & Deadlines', tab: 'tasks-deadlines', focusId: '' },
  { id: 'target-calculator', label: 'Target Calculator', tab: 'academics', focusId: 'section-target-calculator' },
  { id: 'achievements', label: 'Achievements', tab: 'goals', focusId: 'section-achievements' },
  { id: 'backup-sync', label: 'Backup & Sync', tab: 'backup-sync', focusId: '' },
  { id: 'settings', label: 'Settings', tab: 'profile', focusId: 'section-settings' },
  { id: 'wellness', label: 'Wellness', tab: 'wellness', focusId: '' },
  { id: 'inbox', label: 'Inbox', tab: 'inbox', focusId: '' },
  { id: 'tools', label: 'Tools', tab: 'tools', focusId: '' },
  { id: 'search', label: 'Search', tab: 'search', focusId: '' },
  { id: 'saved', label: 'Saved', tab: 'saved', focusId: '' },
  { id: 'recycle-bin', label: 'Recycle Bin', tab: 'recycle-bin', focusId: '' },
  { id: 'master', label: 'Master Centre', tab: 'master', focusId: 'section-master' },
  { id: 'routines', label: 'Routines', tab: 'master', focusId: 'section-routines' },
  { id: 'wishlist', label: 'Wishlist', tab: 'master', focusId: 'section-wishlist' },
  { id: 'vault', label: 'Document Vault', tab: 'master', focusId: 'section-vault' },
  { id: 'priority-matrix', label: 'Priority Matrix', tab: 'master', focusId: 'section-matrix' },
  { id: 'data-health', label: 'Data Health', tab: 'master', focusId: 'section-health' },
  { id: 'yearly-calendar', label: 'Yearly Calendar', tab: 'master', focusId: 'section-yearly' },
  { id: 'activity', label: 'Activity History', tab: 'master', focusId: 'section-activity' },
  { id: 'archive', label: 'Archive Centre', tab: 'master', focusId: 'section-archive' },
  { id: 'debt', label: 'Debt Tracker', tab: 'master', focusId: 'section-debt' },
  { id: 'clock', label: 'Alarm & World Clock', tab: 'master', focusId: 'section-clock' },
  { id: 'meditation', label: 'Meditation', tab: 'master', focusId: 'section-meditation' },
  { id: 'diagnostics', label: 'Diagnostics', tab: 'master', focusId: 'section-diagnostics' },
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
  // Steps 37-40: due flashcards + exam-plan countdown reminders.
  const dueCards = (state?.studyItems || []).filter((item) =>
    item.kind === 'flashcard' && item.dueDate && item.dueDate <= todayKey);
  if (dueCards.length) {
    reminders.push({ id: 'study:flashcards',
      title: `${dueCards.length} flashcards due for revision`,
      kind: 'study', dateKey: todayKey,
      label: 'Spaced repetition queue', overdue: false });
  }
  (state?.studyItems || []).filter((item) => item.kind === 'examPlan' &&
      item.examDate && item.examDate >= todayKey &&
      item.examDate <= plannerAddDays(todayKey, 7))
    .forEach((plan) => reminders.push({ id: `study:exam:${plan.id}`,
      title: plan.title, kind: 'exam', dateKey: plan.examDate,
      label: plan.examDate === todayKey ? 'Exam today' : `Exam ${plan.examDate}`,
      overdue: false }));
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
    body: 'Today shows your day at a glance. Academics holds subjects, marksheets, attendance and the target calculator. Planner holds calendar, tasks and timetable. Life holds habits, finance, journal and focus. More holds AI, progress, profile, notifications, tools, search, saved, recycle bin, Master Centre (routines, wishlist, vault, priority matrix, data health), backup, settings and this help.',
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

// ---- Step 21: categorised in-app notifications + preferences ----
// Every item is computed from real records at open time; preferences
// only filter categories. These are in-app reminders — background
// push is not switched on (see morePermissionLabel).
const NOTIFICATION_CATEGORIES = [
  { id: 'exams', label: 'Exams' },
  { id: 'homework', label: 'Homework' },
  { id: 'deadlines', label: 'Deadlines & tasks' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'study', label: 'Study reminders' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'ai', label: 'AI recommendations (local)' },
  { id: 'habits', label: 'Habits' },
  { id: 'life', label: 'Goals, events & budget' },
];

function notificationPrefsNormalize(value) {
  const source = value && typeof value === 'object' ? value : {};
  return Object.fromEntries(NOTIFICATION_CATEGORIES.map(({ id }) =>
    [id, typeof source[id] === 'boolean' ? source[id] : true]));
}

function moreNotificationFeed(state, todayKey) {
  const prefs = notificationPrefsNormalize(state?.preferences?.notificationPrefs);
  const items = [];
  const push = (category, item) => { if (prefs[category]) items.push({ category, ...item }); };
  const soonKey = plannerAddDays(todayKey, 3);
  const examSoonKey = plannerAddDays(todayKey, 14);

  if (typeof menuUpcomingExams === 'function') {
    menuUpcomingExams(state, todayKey)
      .filter((exam) => exam.dateKey && exam.dateKey <= examSoonKey)
      .forEach((exam) => push('exams', {
        id: `exam:${exam.id}`, title: exam.title,
        detail: `${exam.subject ? `${exam.subject} · ` : ''}${plannerFormatDate(exam.dateKey)}${exam.timeLabel ? ` · ${exam.timeLabel}` : ''}`,
        dateKey: exam.dateKey, tab: 'exams', actionLabel: 'Open Exams',
      }));
  }
  (state?.homework || []).forEach((task) => {
    if (task.done) return;
    const dateKey = plannerTaskDateKey(task);
    if (!dateKey || dateKey > soonKey) return;
    const kind = plannerTaskKind(task);
    const category = kind === 'homework' ? 'homework' : 'deadlines';
    push(category, {
      id: `task:${task.id}`, title: task.title,
      detail: `${plannerTypeLabelSafe(kind)}${task.subject ? ` · ${task.subject}` : ''} · ${dateKey < todayKey ? `overdue, was due ${plannerFormatShortDate(dateKey)}` : dateKey === todayKey ? 'due today' : `due ${plannerFormatShortDate(dateKey)}`}`,
      dateKey, tab: 'planner', actionLabel: 'Open Planner',
      overdue: dateKey < todayKey,
    });
  });
  const tomorrowKey = plannerAddDays(todayKey, 1);
  [todayKey, tomorrowKey].forEach((dateKey) => {
    (state?.timetable || [])
      .filter((entry) => entry.recurrence === 'daily' || (plannerValidDateKey(entry.date)
        ? entry.date === dateKey
        : entry.dayOfWeek === plannerWeekday(dateKey)))
      .forEach((entry) => push('timetable', {
        id: `class:${entry.id}:${dateKey}`,
        title: entry.title || entry.subject || 'Class',
        detail: `${dateKey === todayKey ? 'Today' : 'Tomorrow'}${entry.startTime ? ` · ${entry.startTime}` : ''}${entry.endTime ? ` – ${entry.endTime}` : ''}`,
        dateKey, tab: 'planner', actionLabel: 'Open Timetable',
      }));
  });
  const focusToday = (state?.focusSessions || []).filter((session) =>
    session.mode === 'focus' && session.date === todayKey);
  const pending = (state?.homework || []).filter((task) => !task.done);
  if (focusToday.length) {
    const minutes = Math.round(focusToday.reduce((sum, session) =>
      sum + (Number(session.durationSeconds) || 0), 0) / 60);
    push('study', {
      id: 'study:focus-done', title: 'Study session recorded today',
      detail: `${minutes} focus minute(s) saved today. Keep the streak going.`,
      dateKey: todayKey, tab: 'life', actionLabel: 'Open Focus',
    });
  } else if (pending.length) {
    push('study', {
      id: 'study:no-focus', title: 'No focus session recorded today',
      detail: `${pending.length} pending item(s). Start with “${pending[0].title}” in a 25-minute block.`,
      dateKey: todayKey, tab: 'life', actionLabel: 'Start Focus',
    });
  }
  const savedThreshold = Number(state?.preferences?.attendanceThresholdPct);
  const threshold = savedThreshold > 0 ? savedThreshold : null;
  (state?.subjects || []).filter((s) => !s.archived).forEach((subject) => {
    if (threshold === null) return;
    if (!subject.total) return;
    const pct = Number(((subject.attended / subject.total) * 100).toFixed(1));
    if (pct < threshold) push('attendance', {
      id: `att:${subject.id}`, title: `${subject.name} attendance ${pct}%`,
      detail: `${subject.attended}/${subject.total} classes · below your saved ${threshold}% threshold`,
      dateKey: todayKey, tab: 'academics', focusId: 'section-attendance',
      actionLabel: 'Open Attendance',
    });
  });
  const classesToday = (state?.timetable || [])
    .filter((entry) => entry.subjectId && entry.kind !== 'break' && (entry.recurrence === 'daily' || (plannerValidDateKey(entry.date)
      ? entry.date === todayKey
      : entry.dayOfWeek === plannerWeekday(todayKey))));
  const recordedToday = new Set((state?.attendanceRecords || [])
    .filter((record) => record.date === todayKey).map((record) => record.subjectId));
  classesToday.filter((entry) => !recordedToday.has(entry.subjectId))
    .forEach((entry) => push('attendance', {
      id: `att-today:${entry.id}`,
      title: `Mark attendance: ${entry.title || entry.subject || 'Class'}`,
      detail: 'Class is on today\'s timetable and no attendance is recorded for it yet.',
      dateKey: todayKey, tab: 'academics', focusId: 'section-attendance',
      actionLabel: 'Mark attendance',
    }));
  (state?.habits || []).filter((h) => !h.archived).forEach((habit) => {
    const done = (habit.checkIns || []).includes(todayKey);
    if (!done) push('habits', { id: `habit:${habit.id}`, title: `Habit: ${habit.title}`,
      detail: 'Not checked in yet today.', dateKey: todayKey, tab: 'life', actionLabel: 'Open Habits' });
  });
  (state?.events || []).forEach((event) => {
    const dateKey = plannerEventDateKey(event);
    if (dateKey && dateKey >= todayKey && dateKey <= soonKey && !/exam/i.test(event.type || ''))
      push('life', { id: `event:${event.id}`, title: event.title,
        detail: `${event.type || 'Event'} · ${plannerFormatDate(dateKey)}`, dateKey, tab: 'planner', actionLabel: 'Open Planner' });
  });
  (state?.goals || []).forEach((goal) => {
    if (plannerValidDateKey(goal.targetDate) && goal.targetDate <= soonKey &&
        !(Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)))
      push('life', { id: `goal:${goal.id}`, title: `Goal: ${goal.title}`,
        detail: goal.targetDate < todayKey ? `Target date passed (${plannerFormatDate(goal.targetDate)})` : `Due ${plannerFormatDate(goal.targetDate)}`,
        dateKey: goal.targetDate, tab: 'goals', actionLabel: 'Open Goals', overdue: goal.targetDate < todayKey });
  });
  if (typeof expenseMonthSummary === 'function') {
    const budget = expenseMonthSummary(state, plannerMonthKey(todayKey));
    if (budget.budgetLimit !== null && budget.budgetRemaining < 0)
      push('life', { id: 'budget:over', title: 'Monthly budget exceeded',
        detail: `Spent ${budget.expenseTotal} of your ${budget.budgetLimit} limit this month.`,
        dateKey: todayKey, tab: 'life', actionLabel: 'Open Budget' });
  }
  if (typeof aiWeakSubjects === 'function' && typeof aiScopedState === 'function') {
    const weak = aiWeakSubjects(aiScopedState(state)).weakest[0];
    if (weak) push('ai', {
      id: 'ai:weak', title: `Local recommendation: focus ${weak.name}`,
      detail: weak.reasons.join(' · '),
      dateKey: todayKey, tab: 'ai-feature', featureId: 'weak-subject-detector',
      actionLabel: 'Open AI',
    });
    const overdue = pending.filter((task) => {
      const dateKey = plannerTaskDateKey(task);
      return dateKey && dateKey < todayKey;
    }).length;
    if (overdue) push('ai', {
      id: 'ai:overdue', title: 'Local recommendation: clear overdue work first',
      detail: `${overdue} overdue item(s) in your shared tasks.`,
      dateKey: todayKey, tab: 'ai-feature', featureId: 'study-planner',
      actionLabel: 'Open AI plan',
    });
  }
  const order = Object.fromEntries(NOTIFICATION_CATEGORIES.map(({ id }, i) => [id, i]));
  return items.sort((a, b) =>
    Number(Boolean(b.overdue)) - Number(Boolean(a.overdue)) ||
    String(a.dateKey).localeCompare(String(b.dateKey)) ||
    order[a.category] - order[b.category] ||
    String(a.title).localeCompare(String(b.title)));
}
