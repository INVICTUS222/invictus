// Step 32 — Reliability + missing local features (pure logic, no DOM,
// no network). Wellness, Inbox, Tools (calculator/stopwatch), global
// Search and unified Saved. Everything runs on HARI's real saved
// records only; nothing is invented and no medical diagnosis is made.

// ---------- Calculator: safe arithmetic parser (never eval) ----------
// Supports + - * / % ^ parentheses, decimals, unary minus, constants
// pi/e and functions sqrt/abs/round. Anything else is rejected.
function extrasCalcEvaluate(input) {
  const text = String(input || '').trim().toLowerCase()
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
    .replace(/,/g, '');
  if (!text) throw new Error('Type a calculation first.');
  if (text.length > 200) throw new Error('Calculation is too long.');
  let pos = 0;
  const peek = () => text[pos] || '';
  const skip = () => { while (text[pos] === ' ') pos += 1; };
  function parseExpr() {
    let value = parseTerm();
    for (;;) {
      skip();
      if (peek() === '+') { pos += 1; value += parseTerm(); }
      else if (peek() === '-') { pos += 1; value -= parseTerm(); }
      else return value;
    }
  }
  function parseTerm() {
    let value = parseFactor();
    for (;;) {
      skip();
      if (peek() === '*') { pos += 1; value *= parseFactor(); }
      else if (peek() === '/') {
        pos += 1;
        const divisor = parseFactor();
        if (divisor === 0) throw new Error('Cannot divide by zero.');
        value /= divisor;
      } else if (peek() === '%') { pos += 1; value %= parseFactor(); }
      else return value;
    }
  }
  function parseFactor() {
    let value = parseUnary();
    skip();
    if (peek() === '^') { pos += 1; value = value ** parseFactor(); }
    return value;
  }
  function parseUnary() {
    skip();
    if (peek() === '-') { pos += 1; return -parseUnary(); }
    if (peek() === '+') { pos += 1; return parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    skip();
    if (peek() === '(') {
      pos += 1;
      const value = parseExpr();
      skip();
      if (peek() !== ')') throw new Error('Missing closing bracket ).');
      pos += 1;
      return value;
    }
    const rest = text.slice(pos);
    const fn = rest.match(/^(sqrt|abs|round)\s*\(/);
    if (fn) {
      pos += fn[0].length;
      const value = parseExpr();
      skip();
      if (peek() !== ')') throw new Error('Missing closing bracket ).');
      pos += 1;
      if (fn[1] === 'sqrt') {
        if (value < 0) throw new Error('Square root of a negative number.');
        return Math.sqrt(value);
      }
      return fn[1] === 'abs' ? Math.abs(value) : Math.round(value);
    }
    if (rest.startsWith('pi')) { pos += 2; return Math.PI; }
    if (/^e(?![a-z])/.test(rest)) { pos += 1; return Math.E; }
    const num = rest.match(/^\d*\.?\d+/);
    if (!num) throw new Error(`Cannot read “${rest.slice(0, 12)}”. Use numbers and + − × ÷ ( ).`);
    pos += num[0].length;
    return Number(num[0]);
  }
  const result = parseExpr();
  skip();
  if (pos < text.length) throw new Error(`Unexpected “${text.slice(pos, pos + 12)}”.`);
  if (!Number.isFinite(result)) throw new Error('Result is too large.');
  return Math.round(result * 1e10) / 1e10;
}

function extrasFormatStopwatch(ms) {
  const total = Math.max(0, Math.floor(ms / 10));
  const cs = total % 100;
  const seconds = Math.floor(total / 100) % 60;
  const minutes = Math.floor(total / 6000) % 60;
  const hours = Math.floor(total / 360000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${hours ? `${hours}:` : ''}${pad(minutes)}:${pad(seconds)}.${pad(cs)}`;
}

// ---------- Wellness (personal logs only, no diagnosis) ----------
const EXTRAS_MOODS = ['Very low', 'Low', 'Okay', 'Good', 'Great'];
function extrasWellnessLogs(state) {
  return [...(state?.preferences?.wellnessLogs || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
function extrasWellnessSummary(state, todayKey) {
  const logs = extrasWellnessLogs(state);
  const week = logs.filter((log) => log.date <= todayKey).slice(0, 7);
  const avg = (key) => {
    const values = week.map((log) => Number(log[key]))
      .filter((value) => Number.isFinite(value) && value > 0);
    return values.length
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
      : null;
  };
  return {
    total: logs.length,
    today: logs.find((log) => log.date === todayKey) || null,
    avgSleep: avg('sleepHours'), avgWater: avg('waterGlasses'),
    avgExercise: avg('exerciseMinutes'), avgMood: avg('mood'),
  };
}

// ---------- Inbox quick-capture triage ----------
function extrasInboxItems(state) {
  return [...(state?.preferences?.inboxItems || [])]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// ---------- Global search across every module ----------
function extrasGlobalSearch(state, query) {
  const q = String(query || '').trim().toLocaleLowerCase();
  if (q.length < 2) return [];
  const hits = [];
  const add = (kind, title, detail, tab) => {
    const hay = `${title} ${detail}`.toLocaleLowerCase();
    if (hay.includes(q)) hits.push({ kind, title: String(title || ''), detail: String(detail || ''), tab });
  };
  (state?.subjects || []).forEach((s) => add('Subject', s.name, s.code || s.category || '', 'academics'));
  (state?.homework || []).forEach((t) => add(t.done ? 'Task (done)' : 'Task', t.title, t.subject || t.due || '', 'planner'));
  (state?.events || []).forEach((e) => add('Event', e.title, e.date || '', 'planner'));
  (state?.timetable || []).forEach((t) => add('Class', t.subject || t.title, t.day || '', 'planner'));
  (state?.notes || []).forEach((n) => add('Note', n.title, String(n.body || '').slice(0, 80), 'notes'));
  (state?.goals || []).forEach((g) => add('Goal', g.title, g.category || '', 'goals'));
  (state?.habits || []).forEach((h) => add('Habit', h.name || h.title, '', 'life'));
  (state?.expenses || []).forEach((x) => add('Finance', x.title || x.category, x.amount ?? '', 'life'));
  extrasInboxItems(state).forEach((i) => add('Inbox', i.text, '', 'inbox'));
  extrasWellnessLogs(state).forEach((w) => add('Wellness', `Wellness ${w.date}`, w.note || '', 'wellness'));
  // Step 34 Master Centre records are searchable too.
  (state?.preferences?.routines || []).forEach((r) => add('Routine', r.title, r.kind || '', 'master'));
  (state?.preferences?.wishlistItems || []).forEach((i) => add('Wishlist', i.title, i.cost ?? '', 'master'));
  (state?.preferences?.vaultItems || []).forEach((i) => add('Vault', i.title, i.category || '', 'master'));
  (state?.preferences?.debts || []).forEach((d) => add('Debt', d.person, d.direction || '', 'master'));
  // Steps 37-40: AI Study System records are searchable too.
  (state?.studyItems || []).forEach((item) => add(
    { material: 'Study material', studynote: 'Study notes',
      flashcard: 'Flashcard', quiz: 'Quiz', solved: 'Solved question',
      examPlan: 'Exam plan', podcast: 'Audio lesson' }[item.kind] || 'Study',
    item.title, [item.subjectName, item.chapter].filter(Boolean).join(' · '),
    'ai-study'));
  return hits.slice(0, 60);
}

// ---------- Unified Saved (pinned / starred / bookmarked) ----------
function extrasSavedItems(state) {
  const items = [];
  (state?.notes || []).filter((n) => n.pinned)
    .forEach((n) => items.push({ kind: 'Pinned note', title: n.title, detail: String(n.body || '').slice(0, 80), tab: 'notes' }));
  (state?.homework || []).filter((t) => t.starred && !t.done)
    .forEach((t) => items.push({ kind: 'Starred task', title: t.title, detail: t.subject || t.due || '', tab: 'planner' }));
  (state?.goals || []).filter((g) => g.starred)
    .forEach((g) => items.push({ kind: 'Starred goal', title: g.title, detail: g.category || '', tab: 'goals' }));
  return items;
}

// ---------- Step 33: master-feature completion (pure logic) ----------
// Tools calculators / countdown / converter. All local maths on
// values HARI types; nothing is fetched and no rate is invented.
function extrasPctCalc(part, whole) {
  const p = Number(part); const w = Number(whole);
  if (!Number.isFinite(p) || !Number.isFinite(w) || w === 0) throw new Error('Enter both numbers; total cannot be zero.');
  return Math.round((p / w) * 10000) / 100;
}
function extrasMarksCalc(obtained, maximum) {
  const pct = extrasPctCalc(obtained, maximum);
  return { pct, lost: Math.round((Number(maximum) - Number(obtained)) * 100) / 100 };
}
function extrasAttendanceCalc(attended, total, targetPct) {
  const a = Number(attended); const t = Number(total); const target = Number(targetPct);
  if (![a, t, target].every(Number.isFinite) || t < 0 || a < 0 || a > t || target <= 0 || target > 100) {
    throw new Error('Enter attended ≤ total and a target between 1 and 100.');
  }
  const pct = t ? Math.round((a / t) * 1000) / 10 : null;
  const need = Math.max(0, Math.ceil((target / 100) * t - a));
  // Classes that can be missed while staying at/above target.
  let canMiss = 0;
  if (t && pct !== null && pct >= target) {
    canMiss = Math.max(0, Math.floor(a / (target / 100) - t));
  }
  return { pct, need, canMiss };
}
function extrasAgeCalc(birthKey, todayKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthKey || '') || !/^\d{4}-\d{2}-\d{2}$/.test(todayKey || '') || birthKey > todayKey) {
    throw new Error('Choose a real birth date in the past.');
  }
  const [by, bm, bd] = birthKey.split('-').map(Number);
  const [ty, tm, td] = todayKey.split('-').map(Number);
  let years = ty - by;
  if (tm < bm || (tm === bm && td < bd)) years -= 1;
  const days = Math.round((Date.parse(todayKey) - Date.parse(birthKey)) / 86400000);
  return { years, days };
}
function extrasCountdown(targetKey, todayKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetKey || '') || !/^\d{4}-\d{2}-\d{2}$/.test(todayKey || '')) {
    throw new Error('Choose a real date.');
  }
  const days = Math.round((Date.parse(targetKey) - Date.parse(todayKey)) / 86400000);
  return { days, label: days === 0 ? 'Today' : days > 0 ? `${days} day${days === 1 ? '' : 's'} to go` : `${-days} day${days === -1 ? '' : 's'} ago` };
}
const EXTRAS_UNITS = {
  km: { group: 'length', factor: 1000, label: 'Kilometres' },
  m: { group: 'length', factor: 1, label: 'Metres' },
  cm: { group: 'length', factor: 0.01, label: 'Centimetres' },
  mile: { group: 'length', factor: 1609.344, label: 'Miles' },
  kg: { group: 'mass', factor: 1000, label: 'Kilograms' },
  g: { group: 'mass', factor: 1, label: 'Grams' },
  litre: { group: 'volume', factor: 1000, label: 'Litres' },
  ml: { group: 'volume', factor: 1, label: 'Millilitres' },
  hour: { group: 'time', factor: 3600, label: 'Hours' },
  minute: { group: 'time', factor: 60, label: 'Minutes' },
  second: { group: 'time', factor: 1, label: 'Seconds' },
};
function extrasConvert(value, from, to) {
  const v = Number(value); const a = EXTRAS_UNITS[from]; const b = EXTRAS_UNITS[to];
  if (!Number.isFinite(v) || !a || !b || a.group !== b.group) throw new Error('Choose a number and two units of the same kind.');
  return Math.round((v * a.factor / b.factor) * 1e6) / 1e6;
}
function extrasTempConvert(value, from) {
  const v = Number(value);
  if (!Number.isFinite(v) || !['c', 'f'].includes(from)) throw new Error('Enter a temperature.');
  return Math.round((from === 'c' ? v * 9 / 5 + 32 : (v - 32) * 5 / 9) * 100) / 100;
}

// ---------- Finance accounts / recurring / savings ----------
function extrasFinanceAccounts(state) { return [...(state?.preferences?.financeAccounts || [])]; }
function extrasFinanceRecurring(state) { return [...(state?.preferences?.financeRecurring || [])]; }
function extrasFinanceSavings(state) { return [...(state?.preferences?.financeSavings || [])]; }
function extrasAccountBalances(state) {
  return extrasFinanceAccounts(state).map((account) => {
    const delta = (state?.expenses || [])
      .filter((entry) => entry.accountId === account.id)
      .reduce((sum, entry) => sum + (entry.kind === 'income' ? 1 : -1) * (Number(entry.amount) || 0), 0);
    return { ...account, balance: Math.round(((Number(account.openingBalance) || 0) + delta) * 100) / 100 };
  });
}
function extrasRecurringDue(state, todayKey) {
  const month = String(todayKey || '').slice(0, 7);
  const day = Number(String(todayKey || '').slice(8, 10));
  return extrasFinanceRecurring(state).filter((item) => item.active !== false &&
    item.lastPostedMonth !== month && Number(item.dayOfMonth) <= day);
}
function extrasSavingsProgress(goal) {
  const target = Number(goal?.target) || 0;
  const saved = Number(goal?.saved) || 0;
  return { pct: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0,
    remaining: Math.max(0, Math.round((target - saved) * 100) / 100) };
}

// ---------- App / journal lock (salted SHA-256, never plaintext) ----------
// Honest scope: this locks the INVICTUS screen on this device. It is
// not encryption of IndexedDB; anyone with the unlocked phone/browser
// profile could still inspect storage. The PIN itself is never saved.
async function extrasPinHash(pin, salt) {
  const text = `${salt}:${pin}`;
  if (globalThis.crypto?.subtle && typeof TextEncoder === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  throw new Error('Secure hashing is not available in this browser, so a PIN cannot be set safely.');
}
function extrasPinValid(pin) { return /^\d{4,8}$/.test(String(pin || '')); }
function extrasMakeSalt() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Recycle bin (safe delete with restore) ----------
const EXTRAS_RECYCLE_KINDS = ['task', 'note', 'goal', 'habit', 'expense', 'inbox', 'wellness'];
function extrasRecycleItems(state) {
  return [...(state?.preferences?.recycleBin || [])]
    .sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt)));
}
function extrasRecycleAdd(state, kind, record, label) {
  if (!EXTRAS_RECYCLE_KINDS.includes(kind) || !record) return state;
  const item = {
    id: `bin-${kind}-${record.id || Date.now()}`,
    kind, label: String(label || record.title || record.text || record.date || kind).slice(0, 200),
    deletedAt: new Date().toISOString(),
    record: JSON.parse(JSON.stringify(record)),
  };
  const bin = extrasRecycleItems(state).filter((entry) => entry.id !== item.id);
  return { ...state, preferences: { ...state.preferences,
    recycleBin: [...bin, item].slice(-100) } };
}
function extrasRecycleRestore(state, binId) {
  const item = extrasRecycleItems(state).find((entry) => entry.id === binId);
  if (!item) return state;
  const without = { ...state, preferences: { ...state.preferences,
    recycleBin: extrasRecycleItems(state).filter((entry) => entry.id !== binId) } };
  const record = item.record;
  const addUnique = (list) => (list || []).some((entry) => entry.id === record.id)
    ? list : [record, ...(list || [])];
  if (item.kind === 'task') return { ...without, homework: addUnique(without.homework) };
  if (item.kind === 'note') return { ...without, notes: addUnique(without.notes) };
  if (item.kind === 'goal') return { ...without, goals: addUnique(without.goals) };
  if (item.kind === 'habit') return { ...without, habits: addUnique(without.habits) };
  if (item.kind === 'expense') return { ...without, expenses: addUnique(without.expenses) };
  if (item.kind === 'inbox') return { ...without, preferences: { ...without.preferences,
    inboxItems: addUnique(without.preferences.inboxItems).slice(-200) } };
  if (item.kind === 'wellness') return { ...without, preferences: { ...without.preferences,
    wellnessLogs: addUnique(without.preferences.wellnessLogs).slice(-365) } };
  return without;
}

// ---------- Recently viewed / favourite sections ----------
function extrasRecentSections(state) { return [...(state?.preferences?.recentSections || [])].slice(0, 8); }
function extrasFavouriteSections(state) { return [...(state?.preferences?.favouriteSections || [])].slice(0, 12); }
function extrasRecordRecent(state, section) {
  if (!section?.id) return state;
  const entry = { id: String(section.id).slice(0, 60),
    label: String(section.label || section.id).slice(0, 80),
    tab: String(section.tab || 'home').slice(0, 40),
    focusId: String(section.focusId || '').slice(0, 80),
    at: new Date().toISOString() };
  const rest = extrasRecentSections(state).filter((item) => item.id !== entry.id);
  return { ...state, preferences: { ...state.preferences,
    recentSections: [entry, ...rest].slice(0, 8) } };
}
function extrasToggleFavourite(state, sectionId) {
  const current = extrasFavouriteSections(state);
  const next = current.includes(sectionId)
    ? current.filter((id) => id !== sectionId)
    : [sectionId, ...current].slice(0, 12);
  return { ...state, preferences: { ...state.preferences, favouriteSections: next } };
}

// ---------- Offline / update / backup status (honest, local) ----------
function extrasBackupStatus(state, todayKey) {
  const at = state?.preferences?.lastBackupAt || '';
  if (!at) return { label: 'No backup exported yet', detail: 'Export a JSON backup from Backup & Sync and keep it somewhere safe.', stale: true };
  const days = Math.max(0, Math.round((Date.parse(todayKey) - Date.parse(String(at).slice(0, 10))) / 86400000));
  return { label: `Last backup ${String(at).slice(0, 10)}`,
    detail: days === 0 ? 'Exported today.' : `Exported ${days} day${days === 1 ? '' : 's'} ago${days >= 30 ? ' — a fresh backup is a good idea.' : '.'}`,
    stale: days >= 30 };
}
function extrasOnlineLabel(isOnline) {
  return isOnline ? 'Online' : 'Offline — saved data still works';
}
