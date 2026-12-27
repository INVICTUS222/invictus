// Step 10 — Life + focus. Pure helpers over HARI's real saved records:
// dated focus sessions, habits with dated check-ins, expenses/income
// with user-entered categories, and journal entries (the daily notes
// from Step 7 — one honest record, shown in both Notes and Life).
//
// Honesty rules:
// - Study time and the focus score come ONLY from dated focus sessions
//   saved by the timer from Step 10 onward. The old completedPomodoros
//   counter has no dates behind it: it is preserved exactly and still
//   counts toward the Pomodoro total/badges, but it never adds study
//   minutes or score points, because INVICTUS does not know when those
//   sessions happened or how long they were.
// - A completed focus session earns +50 XP and +1 Pomodoro exactly
//   once, keyed by its session id: recording the same session again
//   (double tap, retry, re-import of the same state) changes nothing.
//   Breaks and partial sessions earn no XP and no Pomodoro count.
//   Deleting a session removes its minutes from study time but never
//   takes back XP or the Pomodoro count already earned.
// - Focus score (last 7 days including today, 0–100):
//     50 × (focus days in last 7 ÷ 7)
//   + 50 × (focus minutes in last 7 ÷ 350, capped at 350)
//   A "focus day" is a day with at least 1 saved focus minute.
//   350 minutes = an average of 50 focus minutes a day. It is a
//   personal guide, not a grade. With no dated sessions at all the
//   score is null ("not enough data"), never an invented number.
// - Habits, categories and journal text are only what HARI typed.
//   Nothing is pre-filled with sample habits, expenses or entries.

const LIFE_FOCUS_MODES = {
  focus: { label: 'Focus', defaultMinutes: 25, minMinutes: 1, maxMinutes: 180 },
  shortBreak: { label: 'Short break', defaultMinutes: 5, minMinutes: 1, maxMinutes: 60 },
  longBreak: { label: 'Long break', defaultMinutes: 15, minMinutes: 1, maxMinutes: 60 },
};
const LIFE_FOCUS_XP = 50;

function lifeCleanText(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function lifeValidMode(mode) {
  return Object.prototype.hasOwnProperty.call(LIFE_FOCUS_MODES, mode)
    ? mode : 'focus';
}

function lifeClampMinutes(mode, minutes) {
  const rule = LIFE_FOCUS_MODES[lifeValidMode(mode)];
  const value = Math.round(Number(minutes));
  if (!Number.isFinite(value)) return rule.defaultMinutes;
  return Math.min(rule.maxMinutes, Math.max(rule.minMinutes, value));
}

// ---- Focus sessions ----

function lifeSessionDateKey(session) {
  return plannerValidDateKey(session?.date) ? session.date : null;
}

function lifeIsFocusSession(session) {
  return session?.mode === 'focus' &&
    ['completed', 'partial'].includes(session?.status) &&
    Number(session?.durationSeconds) > 0 &&
    Boolean(lifeSessionDateKey(session));
}

function lifeCleanSession(input = {}) {
  const mode = lifeValidMode(input.mode);
  const plannedSeconds = Math.round(Number(input.plannedSeconds)) ||
    LIFE_FOCUS_MODES[mode].defaultMinutes * 60;
  const durationSeconds = Math.max(0, Math.round(Number(input.durationSeconds)) || 0);
  const status = input.status === 'partial' ? 'partial' : 'completed';
  return {
    id: lifeCleanText(input.id, 200) || plannerMakeId('focus'),
    mode,
    status,
    label: lifeCleanText(input.label, 120),
    subjectId: input.subjectId || null,
    plannedSeconds,
    durationSeconds: Math.min(durationSeconds, plannedSeconds),
    startedAt: typeof input.startedAt === 'string' ? input.startedAt : null,
    endedAt: typeof input.endedAt === 'string' ? input.endedAt : null,
    date: plannerValidDateKey(input.date) ? input.date : plannerTodayKey(),
    xpAwarded: mode === 'focus' && status === 'completed',
  };
}

// Record one finished timer session. Once-only: if a session with this
// id is already saved, the state is returned unchanged, so XP and the
// Pomodoro counter can never be awarded twice for the same session.
function recordFocusSession(db, input = {}) {
  const session = lifeCleanSession(input);
  const sessions = db.focusSessions || [];
  if (sessions.some((item) => item.id === session.id)) return db;
  const earnsReward = session.mode === 'focus' && session.status === 'completed';
  return {
    ...db,
    focusSessions: [session, ...sessions],
    completedPomodoros: (Number(db.completedPomodoros) || 0) + (earnsReward ? 1 : 0),
    points: (Number(db.points) || 0) + (earnsReward ? LIFE_FOCUS_XP : 0),
  };
}

function deleteFocusSession(db, id) {
  return {
    ...db,
    focusSessions: (db.focusSessions || []).filter((item) => item.id !== id),
  };
}

function lifeFormatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  if (minutes) return `${minutes}m`;
  return seconds ? `${seconds}s` : '0m';
}

function lifeFormatClock(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const mm = hours ? String(minutes).padStart(2, '0') : String(minutes);
  return `${hours ? `${hours}:` : ''}${mm}:${String(rest).padStart(2, '0')}`;
}

// Study time + focus score from dated focus sessions only. Future-dated
// sessions (only possible via a hand-edited import) are ignored here.
function lifeFocusSummary(state, todayKey) {
  const sessions = (state?.focusSessions || [])
    .filter((session) => lifeIsFocusSession(session) &&
      lifeSessionDateKey(session) <= todayKey);
  const completed = sessions.filter((session) => session.status === 'completed');
  const sumSeconds = (list) => list.reduce(
    (sum, session) => sum + (Number(session.durationSeconds) || 0), 0);
  const weekStart = plannerAddDays(todayKey, -6);
  const inLast7 = sessions.filter((session) =>
    lifeSessionDateKey(session) >= weekStart);
  const todaySessions = sessions.filter((session) =>
    lifeSessionDateKey(session) === todayKey);
  const focusDaysLast7 = new Set(inLast7
    .filter((session) => Number(session.durationSeconds) >= 60)
    .map((session) => lifeSessionDateKey(session))).size;
  const minutesLast7 = sumSeconds(inLast7) / 60;
  const score = sessions.length === 0 ? null : Math.round(
    50 * (Math.min(focusDaysLast7, 7) / 7) +
    50 * (Math.min(minutesLast7, 350) / 350)
  );

  const allDays = new Set(sessions.map((session) => lifeSessionDateKey(session)));
  let streak = 0;
  let cursor = allDays.has(todayKey) ? todayKey : plannerAddDays(todayKey, -1);
  while (allDays.has(cursor)) {
    streak += 1;
    cursor = plannerAddDays(cursor, -1);
  }

  const byLabel = new Map();
  sessions.forEach((session) => {
    const label = lifeCleanText(session.label, 120) || 'General focus';
    byLabel.set(label, (byLabel.get(label) || 0) +
      (Number(session.durationSeconds) || 0));
  });

  return {
    hasSessions: sessions.length > 0,
    sessionCount: sessions.length,
    completedCount: completed.length,
    partialCount: sessions.length - completed.length,
    todaySeconds: sumSeconds(todaySessions),
    todayCount: todaySessions.length,
    last7Seconds: sumSeconds(inLast7),
    totalSeconds: sumSeconds(sessions),
    averageSeconds: sessions.length
      ? Math.round(sumSeconds(sessions) / sessions.length) : 0,
    longestSeconds: sessions.length
      ? Math.max(...sessions.map((s) => Number(s.durationSeconds) || 0)) : 0,
    focusDaysLast7,
    minutesLast7: Math.round(minutesLast7),
    score,
    scoreReason: sessions.length === 0
      ? 'No dated focus sessions yet. Finish a focus timer and your real score will start here.'
      : `${focusDaysLast7} focus day${focusDaysLast7 === 1 ? '' : 's'} and ` +
        `${Math.round(minutesLast7)} focus minutes in the last 7 days.`,
    streak,
    byLabel: [...byLabel.entries()]
      .map(([label, seconds]) => ({ label, seconds }))
      .sort((a, b) => b.seconds - a.seconds || a.label.localeCompare(b.label)),
    recent: [...(state?.focusSessions || [])]
      .filter((session) => lifeSessionDateKey(session))
      .sort((a, b) => String(b.endedAt || b.date)
        .localeCompare(String(a.endedAt || a.date)))
      .slice(0, 8),
  };
}

// ---- Habits ----

function habitValidateInput(input = {}) {
  if (!lifeCleanText(input.title, 200)) return 'Give your habit a name first.';
  const target = Number(input.targetDaysPerWeek);
  if (input.targetDaysPerWeek !== '' && input.targetDaysPerWeek !== undefined &&
      (!Number.isInteger(target) || target < 1 || target > 7)) {
    return 'Target must be between 1 and 7 days a week.';
  }
  return '';
}

function habitCleanInput(input = {}) {
  const target = Number(input.targetDaysPerWeek);
  return {
    title: lifeCleanText(input.title, 200),
    note: lifeCleanText(input.note, 500),
    targetDaysPerWeek: Number.isInteger(target) && target >= 1 && target <= 7
      ? target : 7,
  };
}

function habitCleanCheckIns(checkIns) {
  return [...new Set((Array.isArray(checkIns) ? checkIns : [])
    .filter((dateKey) => plannerValidDateKey(dateKey)))].sort();
}

function addHabit(db, input = {}) {
  if (habitValidateInput(input)) return db;
  const now = new Date().toISOString();
  const habit = {
    id: plannerMakeId('habit'),
    ...habitCleanInput(input),
    checkIns: [],
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  return { ...db, habits: [habit, ...(db.habits || [])] };
}

function updateHabit(db, id, input = {}) {
  if (habitValidateInput(input)) return db;
  return {
    ...db,
    habits: (db.habits || []).map((habit) => (habit.id === id
      ? { ...habit, ...habitCleanInput(input), updatedAt: new Date().toISOString() }
      : habit)),
  };
}

function deleteHabit(db, id) {
  return { ...db, habits: (db.habits || []).filter((habit) => habit.id !== id) };
}

function toggleHabitArchived(db, id) {
  return {
    ...db,
    habits: (db.habits || []).map((habit) => (habit.id === id
      ? { ...habit, archived: !habit.archived, updatedAt: new Date().toISOString() }
      : habit)),
  };
}

// Check in (or undo) for one real date. Future dates are refused:
// a habit cannot be done tomorrow.
function toggleHabitCheckIn(db, id, dateKey, todayKey) {
  if (!plannerValidDateKey(dateKey) || dateKey > todayKey) return db;
  return {
    ...db,
    habits: (db.habits || []).map((habit) => {
      if (habit.id !== id) return habit;
      const checkIns = habitCleanCheckIns(habit.checkIns);
      const next = checkIns.includes(dateKey)
        ? checkIns.filter((item) => item !== dateKey)
        : [...checkIns, dateKey].sort();
      return { ...habit, checkIns: next, updatedAt: new Date().toISOString() };
    }),
  };
}

function habitStats(habit, todayKey) {
  const checkIns = habitCleanCheckIns(habit?.checkIns)
    .filter((dateKey) => dateKey <= todayKey);
  const done = new Set(checkIns);
  let longest = 0;
  let run = 0;
  let previous = null;
  checkIns.forEach((dateKey) => {
    run = previous && plannerAddDays(previous, 1) === dateKey ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = dateKey;
  });
  let streak = 0;
  let cursor = done.has(todayKey) ? todayKey : plannerAddDays(todayKey, -1);
  while (done.has(cursor)) {
    streak += 1;
    cursor = plannerAddDays(cursor, -1);
  }
  const mondayOffset = (plannerWeekday(todayKey) + 6) % 7;
  const weekStart = plannerAddDays(todayKey, -mondayOffset);
  const weekDone = checkIns.filter((dateKey) => dateKey >= weekStart).length;
  const last7 = Array.from({ length: 7 }, (_, index) => {
    const dateKey = plannerAddDays(todayKey, index - 6);
    return { dateKey, done: done.has(dateKey), isToday: dateKey === todayKey };
  });
  return {
    total: checkIns.length,
    streak,
    longest,
    doneToday: done.has(todayKey),
    weekDone,
    weekStart,
    targetDaysPerWeek: habit?.targetDaysPerWeek || 7,
    weekMet: weekDone >= (habit?.targetDaysPerWeek || 7),
    last7,
    lastCheckIn: checkIns.length ? checkIns[checkIns.length - 1] : null,
  };
}

// ---- Budget / expenses ----

function expenseValidateInput(input = {}) {
  if (!lifeCleanText(input.title, 200)) return 'Give it a title first.';
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Amount must be a number above zero.';
  }
  if (!lifeCleanText(input.category, 60)) {
    return 'Type your own category (for example: Food, Travel, Books).';
  }
  if (!plannerValidDateKey(input.date)) return 'Choose a real date.';
  if (input.kind && !['expense', 'income'].includes(input.kind)) {
    return 'Choose Expense or Income.';
  }
  return '';
}

function expenseCleanInput(input = {}) {
  return {
    kind: input.kind === 'income' ? 'income' : 'expense',
    title: lifeCleanText(input.title, 200),
    amount: Math.round(Number(input.amount) * 100) / 100,
    category: lifeCleanText(input.category, 60),
    date: input.date,
    note: lifeCleanText(input.note, 500),
    accountId: typeof input.accountId === 'string' ? input.accountId.slice(0, 100) : '',
  };
}

function addExpense(db, input = {}) {
  if (expenseValidateInput(input)) return db;
  const now = new Date().toISOString();
  const expense = {
    id: plannerMakeId('expense'),
    ...expenseCleanInput(input),
    createdAt: now,
    updatedAt: now,
  };
  return { ...db, expenses: [expense, ...(db.expenses || [])] };
}

function updateExpense(db, id, input = {}) {
  if (expenseValidateInput(input)) return db;
  return {
    ...db,
    expenses: (db.expenses || []).map((expense) => (expense.id === id
      ? { ...expense, ...expenseCleanInput(input), updatedAt: new Date().toISOString() }
      : expense)),
  };
}

function deleteExpense(db, id) {
  return {
    ...db,
    expenses: (db.expenses || []).filter((expense) => expense.id !== id),
  };
}

function lifeFormatMoney(amount) {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR',
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `₹${value}`;
  }
}

// Totals for one calendar month (YYYY-MM), from saved entries only.
function expenseMonthSummary(state, monthKey) {
  const entries = (state?.expenses || [])
    .filter((expense) => plannerValidDateKey(expense?.date) &&
      plannerMonthKey(expense.date) === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date) ||
      String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const expenses = entries.filter((entry) => entry.kind !== 'income');
  const income = entries.filter((entry) => entry.kind === 'income');
  const sum = (list) => Math.round(
    list.reduce((total, entry) => total + (Number(entry.amount) || 0), 0) * 100) / 100;
  const byCategory = new Map();
  expenses.forEach((entry) => {
    const category = lifeCleanText(entry.category, 60) || 'Uncategorised';
    const key = category.toLocaleLowerCase();
    const current = byCategory.get(key) || { category, total: 0, count: 0 };
    current.total = Math.round((current.total + (Number(entry.amount) || 0)) * 100) / 100;
    current.count += 1;
    byCategory.set(key, current);
  });
  const expenseTotal = sum(expenses);
  const incomeTotal = sum(income);
  const limit = Number(state?.preferences?.budgetMonthlyLimit);
  const budgetLimit = Number.isFinite(limit) && limit > 0 ? limit : null;
  return {
    monthKey,
    entries,
    expenseTotal,
    incomeTotal,
    balance: Math.round((incomeTotal - expenseTotal) * 100) / 100,
    expenseCount: expenses.length,
    incomeCount: income.length,
    byCategory: [...byCategory.values()]
      .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category))
      .map((row) => ({
        ...row,
        pct: expenseTotal > 0 ? Math.round((row.total / expenseTotal) * 100) : 0,
      })),
    budgetLimit,
    budgetRemaining: budgetLimit === null ? null
      : Math.round((budgetLimit - expenseTotal) * 100) / 100,
    budgetPct: budgetLimit === null ? null
      : Math.min(100, Math.round((expenseTotal / budgetLimit) * 100)),
  };
}

function expenseCategories(state) {
  const seen = new Map();
  (state?.expenses || []).forEach((expense) => {
    const category = lifeCleanText(expense?.category, 60);
    if (category && !seen.has(category.toLocaleLowerCase())) {
      seen.set(category.toLocaleLowerCase(), category);
    }
  });
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

// ---- Journal (daily notes, shared with the Notes tab) ----

function journalEntries(state, limit = 14) {
  return (state?.notes || [])
    .filter((note) => note.kind === 'daily' && plannerValidDateKey(note.date))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

function journalStats(state, todayKey) {
  const dates = [...new Set((state?.notes || [])
    .filter((note) => note.kind === 'daily' &&
      plannerValidDateKey(note.date) && note.date <= todayKey)
    .map((note) => note.date))].sort();
  const done = new Set(dates);
  let streak = 0;
  let cursor = done.has(todayKey) ? todayKey : plannerAddDays(todayKey, -1);
  while (done.has(cursor)) {
    streak += 1;
    cursor = plannerAddDays(cursor, -1);
  }
  return {
    total: dates.length,
    streak,
    writtenToday: done.has(todayKey),
    lastDate: dates.length ? dates[dates.length - 1] : null,
  };
}
