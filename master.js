// Step 34 — complete master expansion (pure local logic, no DOM/network).
// Routines, wishlist, document-vault metadata, priority matrix, command
// palette, data health, yearly calendar, dependencies, bulk actions,
// activity/archive, debt, alarms/world clock, meditation, diagnostics,
// dashboard order and Hindi/Marathi basics. Real records only; no fake
// AI/video/Firebase/push and no sensitive document upload.
const MASTER_LIST_FIELDS = {
  routines: 'routines', wishlist: 'wishlistItems', vault: 'vaultItems',
  debts: 'debts', alarms: 'alarms', activity: 'activityHistory',
};
function masterList(state, field) { return [...(state?.preferences?.[field] || [])]; }
function masterWithList(state, field, list, cap) {
  return { ...state, preferences: { ...state.preferences, [field]: list.slice(-cap) } };
}
function masterAddActivity(state, text) {
  const clean = String(text || '').trim().slice(0, 200);
  if (!clean) return state;
  const entry = { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: clean, at: new Date().toISOString() };
  return masterWithList(state, 'activityHistory',
    [...masterList(state, 'activityHistory'), entry], 200);
}
function masterActivity(state) {
  return masterList(state, 'activityHistory')
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function masterRoutines(state, kind) {
  return masterList(state, 'routines')
    .filter((r) => !kind || r.kind === kind)
    .sort((a, b) => String(a.time || '99:99').localeCompare(String(b.time || '99:99')));
}
function masterRoutineToggle(state, id, todayKey) {
  return masterWithList(state, 'routines', masterList(state, 'routines').map((r) => {
    if (r.id !== id) return r;
    const dates = new Set(r.doneDates || []);
    if (dates.has(todayKey)) dates.delete(todayKey); else dates.add(todayKey);
    return { ...r, doneDates: [...dates].sort().slice(-365) };
  }), 100);
}
function masterWishlist(state) {
  return masterList(state, 'wishlistItems')
    .sort((a, b) => Number(a.bought) - Number(b.bought) ||
      (Number(b.priority) || 0) - (Number(a.priority) || 0));
}
function masterWishlistTotal(state) {
  return Math.round(masterWishlist(state).filter((i) => !i.bought)
    .reduce((s, i) => s + (Number(i.cost) || 0), 0) * 100) / 100;
}
function masterVaultItems(state) { return masterList(state, 'vaultItems'); }
function masterVaultUrlValid(value) {
  if (!value) return true;
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; }
  catch { return false; }
}
// Priority matrix: urgent = due today/overdue or marked urgent;
// important = High priority/starred or marked important.
function masterTaskQuadrant(task, todayKey) {
  const due = task.dueDate || (/^\d{4}-\d{2}-\d{2}$/.test(task.due || '') ? task.due : null);
  const urgent = task.urgent === true || (due && due <= todayKey);
  const important = task.important === true || task.priority === 'High' || task.starred === true;
  return urgent && important ? 'do' : important ? 'schedule' : urgent ? 'delegate' : 'later';
}
function masterPriorityMatrix(state, todayKey) {
  const out = { do: [], schedule: [], delegate: [], later: [] };
  (state?.homework || []).filter((t) => !t.done && !t.archived)
    .forEach((t) => out[masterTaskQuadrant(t, todayKey)].push(t));
  return out;
}
function masterTaskBlocked(state, task) {
  const ids = Array.isArray(task?.dependsOn) ? task.dependsOn : [];
  const byId = new Map((state?.homework || []).map((t) => [t.id, t]));
  return ids.map((id) => byId.get(id)).filter((t) => t && !t.done);
}
function masterDependencyWouldCycle(state, taskId, dependsOnId) {
  if (!taskId || !dependsOnId || taskId === dependsOnId) return true;
  const byId = new Map((state?.homework || []).map((t) => [t.id, t]));
  const seen = new Set(); const stack = [dependsOnId];
  while (stack.length) {
    const id = stack.pop();
    if (id === taskId) return true;
    if (seen.has(id)) continue; seen.add(id);
    (byId.get(id)?.dependsOn || []).forEach((next) => stack.push(next));
  }
  return false;
}
function masterBulkTasks(state, ids, action) {
  const chosen = new Set(ids || []);
  if (!chosen.size || !['done', 'archive', 'star', 'recycle'].includes(action)) return state;
  if (action === 'recycle') {
    let next = state;
    (state.homework || []).filter((t) => chosen.has(t.id))
      .forEach((t) => { next = extrasRecycleAdd(next, 'task', t, t.title); });
    return { ...next, homework: (next.homework || []).filter((t) => !chosen.has(t.id)) };
  }
  return { ...state, homework: (state.homework || []).map((t) => {
    if (!chosen.has(t.id)) return t;
    if (action === 'done') return { ...t, done: true, completedAt: t.completedAt || new Date().toISOString() };
    if (action === 'archive') return { ...t, archived: true };
    return { ...t, starred: true };
  }) };
}
function masterArchiveItems(state) {
  const items = [];
  (state?.subjects || []).filter((s) => s.archived)
    .forEach((s) => items.push({ kind: 'Subject', title: s.name, tab: 'academics' }));
  (state?.habits || []).filter((h) => h.archived)
    .forEach((h) => items.push({ kind: 'Habit', title: h.title, tab: 'life' }));
  (state?.homework || []).filter((t) => t.archived)
    .forEach((t) => items.push({ kind: 'Task', title: t.title, tab: 'planner', id: t.id }));
  extrasFinanceAccounts(state).filter((a) => a.archived)
    .forEach((a) => items.push({ kind: 'Finance account', title: a.name, tab: 'life' }));
  return items;
}
function masterYearCalendar(state, year) {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1, key: `${year}-${String(i + 1).padStart(2, '0')}`, events: 0, tasks: 0, exams: 0,
  }));
  const add = (date, field) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || Number(date.slice(0, 4)) !== year) return;
    months[Number(date.slice(5, 7)) - 1][field] += 1;
  };
  (state?.events || []).forEach((e) => add(e.date, /exam/i.test(e.type || '') ? 'exams' : 'events'));
  (state?.homework || []).forEach((t) => add(t.dueDate || t.due, 'tasks'));
  return months;
}
function masterDataHealth(state, todayKey) {
  const counts = {
    subjects: (state?.subjects || []).length, tasks: (state?.homework || []).length,
    events: (state?.events || []).length, notes: (state?.notes || []).length,
    goals: (state?.goals || []).length, habits: (state?.habits || []).length,
    finance: (state?.expenses || []).length,
    recycle: extrasRecycleItems(state).length,
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const backup = extrasBackupStatus(state, todayKey);
  const issues = [];
  if (backup.stale) issues.push(backup.label);
  if ((state?.preferences?.aiShare && Object.values(state.preferences.aiShare).some(Boolean)))
    issues.push('Some AI sharing categories are ON (local generators only until a secure backend exists)');
  if (!state?.preferences?.appLock) issues.push('App PIN lock is off (optional)');
  return { counts, total, backup, issues,
    approxBytes: (() => { try { return JSON.stringify(state).length; } catch { return 0; } })() };
}
function masterDebts(state) { return masterList(state, 'debts'); }
function masterDebtSummary(state) {
  const open = masterDebts(state).filter((d) => !d.settled);
  const sum = (dir) => Math.round(open.filter((d) => d.direction === dir)
    .reduce((s, d) => s + Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0)), 0) * 100) / 100;
  return { iOwe: sum('i-owe'), owedToMe: sum('owed-to-me'), open: open.length };
}
function masterAlarms(state) {
  return masterList(state, 'alarms').sort((a, b) => String(a.time).localeCompare(String(b.time)));
}
function masterNextAlarm(state, now = new Date()) {
  const enabled = masterAlarms(state).filter((a) => a.enabled !== false);
  if (!enabled.length) return null;
  const mins = now.getHours() * 60 + now.getMinutes();
  const toMins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
  return enabled.find((a) => toMins(a.time) > mins) || enabled[0];
}
const MASTER_TIMEZONES = [
  { id: 'Asia/Kolkata', label: 'India (IST)' }, { id: 'UTC', label: 'UTC' },
  { id: 'Europe/London', label: 'London' }, { id: 'America/New_York', label: 'New York' },
  { id: 'Asia/Dubai', label: 'Dubai' }, { id: 'Asia/Singapore', label: 'Singapore' },
  { id: 'Australia/Sydney', label: 'Sydney' },
];
function masterWorldClock(now = new Date()) {
  return MASTER_TIMEZONES.map((tz) => {
    try {
      return { ...tz, time: new Intl.DateTimeFormat('en-GB',
        { timeZone: tz.id, hour: '2-digit', minute: '2-digit', hour12: true }).format(now) };
    } catch { return { ...tz, time: '—' }; }
  });
}
function masterMeditationPlan(minutes) {
  const m = [1, 3, 5, 10, 15, 20].includes(Number(minutes)) ? Number(minutes) : 5;
  return { minutes: m, seconds: m * 60,
    steps: ['Sit comfortably and relax your shoulders.',
      'Breathe in slowly for 4 counts, out for 6 counts.',
      'When thoughts come, notice them and return to the breath.',
      'At the end, open your eyes slowly. No score, no pressure.'] };
}
function masterDiagnostics(state, env = {}) {
  const health = masterDataHealth(state, env.todayKey || '1970-01-01');
  return [
    { label: 'App version', value: env.version || 'Step 34' },
    { label: 'Records saved', value: String(health.total) },
    { label: 'Approx. data size', value: `${Math.max(1, Math.round(health.approxBytes / 1024))} KB (on this device)` },
    { label: 'Connection', value: env.online === false ? 'Offline' : 'Online' },
    { label: 'Storage', value: env.storage || 'IndexedDB on this device' },
    { label: 'Cloud AI / Firebase / push', value: 'Not connected — nothing is faked' },
  ];
}
const MASTER_WIDGET_IDS = ['focus','stats','next','average','counters','watch','ai','homework','grades','life'];
function masterDashboardOrder(state) {
  const saved = (state?.preferences?.dashboardOrder || []).filter((id) => MASTER_WIDGET_IDS.includes(id));
  return [...new Set([...saved, ...MASTER_WIDGET_IDS])];
}
function masterMoveWidget(state, id, direction) {
  const order = masterDashboardOrder(state);
  const i = order.indexOf(id); const j = i + direction;
  if (i < 0 || j < 0 || j >= order.length) return state;
  [order[i], order[j]] = [order[j], order[i]];
  return { ...state, preferences: { ...state.preferences, dashboardOrder: order } };
}
function masterCommandItems(sections, state, query) {
  const q = String(query || '').trim().toLocaleLowerCase();
  const nav = (sections || []).map((s) => ({ kind: 'Go to', title: s.label,
    detail: s.caption || '', sectionId: s.id, tab: s.tab, focusId: s.focusId || '' }));
  const actions = [
    { kind: 'Action', title: 'Quick Add', detail: 'Task, event, marks and more', action: 'quick-add' },
    { kind: 'Action', title: 'Export backup', detail: 'Save a JSON backup', action: 'export' },
    { kind: 'Action', title: 'Command: Plan my day', detail: 'Local plan from your records', tab: 'notes' },
  ];
  const records = q.length >= 2 && typeof extrasGlobalSearch === 'function'
    ? extrasGlobalSearch(state, q).map((h) => ({ ...h, kind: h.kind })) : [];
  return [...nav, ...actions, ...records]
    .filter((item) => !q || `${item.title} ${item.detail} ${item.kind}`.toLocaleLowerCase().includes(q))
    .slice(0, 40);
}
// Hindi/Marathi basics: real translations for core navigation/labels.
// Full-screen translation is NOT claimed; untranslated text stays English.
const MASTER_I18N = {
  en: { today: 'Today', academics: 'Academics', planner: 'Planner', life: 'Life', more: 'More',
    routines: 'Routines', wishlist: 'Wishlist', vault: 'Document Vault', matrix: 'Priority Matrix',
    health: 'Data Health', activity: 'Activity History', archive: 'Archive Centre', debt: 'Debt Tracker',
    clock: 'Alarm & World Clock', meditation: 'Meditation', diagnostics: 'Diagnostics',
    note: 'English interface.' },
  hi: { today: 'आज', academics: 'पढ़ाई', planner: 'योजना', life: 'जीवन', more: 'और',
    routines: 'दिनचर्या', wishlist: 'इच्छा सूची', vault: 'दस्तावेज़ तिजोरी', matrix: 'प्राथमिकता मैट्रिक्स',
    health: 'डेटा स्वास्थ्य', activity: 'गतिविधि इतिहास', archive: 'संग्रह केंद्र', debt: 'ऋण ट्रैकर',
    clock: 'अलार्म और विश्व घड़ी', meditation: 'ध्यान', diagnostics: 'जाँच',
    note: 'मुख्य नाम हिंदी में हैं; बाकी स्क्रीन अभी अंग्रेज़ी में है — पूरा अनुवाद अभी नहीं है।' },
  mr: { today: 'आज', academics: 'अभ्यास', planner: 'नियोजन', life: 'जीवन', more: 'अधिक',
    routines: 'दिनक्रम', wishlist: 'इच्छा यादी', vault: 'कागदपत्र तिजोरी', matrix: 'प्राधान्य मॅट्रिक्स',
    health: 'डेटा आरोग्य', activity: 'क्रियाकलाप इतिहास', archive: 'संग्रह केंद्र', debt: 'कर्ज ट्रॅकर',
    clock: 'गजर आणि जागतिक घड्याळ', meditation: 'ध्यान', diagnostics: 'तपासणी',
    note: 'मुख्य नावे मराठीत आहेत; उरलेली स्क्रीन अजून इंग्रजीत आहे — पूर्ण भाषांतर अजून नाही.' },
};
function masterT(state, key) {
  const lang = ['hi', 'mr'].includes(state?.preferences?.language) ? state.preferences.language : 'en';
  return MASTER_I18N[lang][key] || MASTER_I18N.en[key] || key;
}
