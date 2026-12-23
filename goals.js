// Step 9 — Goals + achievements. Pure calculations over HARI's real
// saved records only. Personal achievements only: there is no
// leaderboard, no other people, and nothing is unlocked by sample data.
//
// Honesty rules:
// - A streak day is a real dated record: a task/homework/deadline with a
//   saved completion date, a note on its saved date (daily-note date,
//   otherwise its creation date), a "present" attendance record, a
//   dated focus session (Step 10), or a habit check-in (Step 10).
//   Absent/cancelled attendance and future-dated records do not count.
//   The old stored streakDays counter is never used: it had no dates
//   behind it and was never updated, so the streak is computed here.
// - Badges are derived from current saved records, so each one shows
//   the real numbers behind it and locks again if those records are
//   deleted. Nothing unlocks without the milestone really existing.
// - XP (state.points) keeps every point already saved, then adds only
//   the transparent awards below. Each item can earn its award once:
//   the record keeps xpAwarded=true forever, so reopening and
//   re-completing the same item never awards XP twice. Items that were
//   already complete before Step 9 are flagged as already-awarded on
//   load/import, so old completions cannot be farmed by toggling.

const INVICTUS_XP_RULES = {
  task: 20,
  subtask: 5,
  chapter: 15,
  goal: 100,
  pomodoro: 50,
};

function goalDateKeyFromDateTime(value) {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : plannerDateKeyFromDate(date);
}

function goalCleanNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Returns an error message, or '' when the input is a real goal.
function goalValidateInput(input = {}) {
  if (!String(input.title || '').trim()) return 'Give your goal a title first.';
  const target = goalCleanNumber(input.target);
  if (target === null || target <= 0) return 'Target must be a number above zero.';
  const current = input.current === '' || input.current === undefined
    ? 0 : goalCleanNumber(input.current);
  if (current === null || current < 0) return 'Current progress cannot be negative.';
  if (input.targetDate && !plannerValidDateKey(input.targetDate)) {
    return 'Choose a real target date, or leave it empty.';
  }
  if (String(input.unit || '').trim().length > 30) {
    return 'Unit must be 30 characters or fewer (for example: chapters, hours, %).';
  }
  return '';
}

function goalCleanInput(input = {}) {
  return {
    title: String(input.title || '').trim().slice(0, 300),
    current: Math.max(0, goalCleanNumber(input.current) ?? 0),
    target: Math.max(0, goalCleanNumber(input.target) ?? 0),
    unit: String(input.unit || '').trim().slice(0, 30) || null,
    targetDate: plannerValidDateKey(input.targetDate) ? input.targetDate : null,
    category: String(input.category || '').trim().slice(0, 60),
  };
}

function goalIsComplete(goal) {
  return Number(goal?.target) > 0 && Number(goal?.current) >= Number(goal.target);
}

function goalProgress(goal, todayKey) {
  const target = Number(goal?.target) || 0;
  const current = Math.max(0, Number(goal?.current) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const complete = goalIsComplete(goal);
  const targetDate = plannerValidDateKey(goal?.targetDate) ? goal.targetDate : null;
  let dateLabel = 'No target date set';
  let daysLeft = null;
  if (targetDate && plannerValidDateKey(todayKey)) {
    daysLeft = Math.round(
      (plannerParseDateKey(targetDate) - plannerParseDateKey(todayKey)) / 86400000
    );
    dateLabel = complete
      ? `Target date ${plannerFormatDate(targetDate)}`
      : daysLeft === 0 ? 'Due today'
        : daysLeft === 1 ? 'Due tomorrow'
          : daysLeft > 1 ? `${daysLeft} days left · ${plannerFormatDate(targetDate)}`
            : daysLeft === -1 ? '1 day past target date'
              : `${Math.abs(daysLeft)} days past target date`;
  } else if (targetDate) {
    dateLabel = `Target date ${plannerFormatDate(targetDate)}`;
  }
  return {
    current, target, pct, complete, targetDate, daysLeft, dateLabel,
    remaining: Math.max(0, target - current),
    status: complete ? 'Completed'
      : targetDate && daysLeft !== null && daysLeft < 0 ? 'Past target date'
        : 'In progress',
  };
}

// Active goals first (soonest target date first, undated last),
// completed goals last. Display order only; saved order is untouched.
function goalSorted(goals, todayKey) {
  return [...(goals || [])].sort((a, b) => {
    const aDone = goalIsComplete(a);
    const bDone = goalIsComplete(b);
    if (aDone !== bDone) return aDone ? 1 : -1;
    const aDate = plannerValidDateKey(a.targetDate) ? a.targetDate : '9999-12-31';
    const bDate = plannerValidDateKey(b.targetDate) ? b.targetDate : '9999-12-31';
    return aDate.localeCompare(bDate) ||
      String(a.title).localeCompare(String(b.title));
  });
}

// Award goal XP exactly once, when the goal first reaches its target.
function goalWithXpAward(db, goals) {
  let points = Number(db.points) || 0;
  const nextGoals = goals.map((goal) => {
    if (goalIsComplete(goal) && goal.xpAwarded !== true) {
      points += INVICTUS_XP_RULES.goal;
      return { ...goal, xpAwarded: true };
    }
    return goal;
  });
  return { ...db, goals: nextGoals, points };
}

function addGoal(db, input = {}) {
  if (goalValidateInput(input)) return db;
  const clean = goalCleanInput(input);
  const goal = {
    id: plannerMakeId('goal'),
    ...clean,
    // A goal created already-complete is recorded honestly, but earns
    // no XP: XP is for reaching a target, not for typing one in.
    xpAwarded: goalIsComplete(clean),
  };
  return { ...db, goals: [goal, ...(db.goals || [])] };
}

function updateGoal(db, id, input = {}) {
  if (goalValidateInput(input)) return db;
  const clean = goalCleanInput(input);
  const goals = (db.goals || []).map((goal) =>
    (goal.id === id ? { ...goal, ...clean } : goal));
  return goalWithXpAward(db, goals);
}

function deleteGoal(db, id) {
  return { ...db, goals: (db.goals || []).filter((goal) => goal.id !== id) };
}

function adjustGoalProgress(db, id, delta) {
  const goals = (db.goals || []).map((goal) => {
    if (goal.id !== id) return goal;
    const current = Math.min(
      Number(goal.target) || 0,
      Math.max(0, (Number(goal.current) || 0) + delta)
    );
    return { ...goal, current };
  });
  return goalWithXpAward(db, goals);
}

// Backwards-compatible names from the pre-Step-9 goals screen.
function addStudentGoal(db, title, target = 100) {
  return addGoal(db, { title, target, current: 0 });
}

function incrementStudentGoal(db, id) {
  return adjustGoalProgress(db, id, 1);
}

// ---- Activity days, streaks, daily report ----

function goalActivitySources(state, todayKey) {
  const byDate = new Map();
  const add = (dateKey, source) => {
    if (!plannerValidDateKey(dateKey) || dateKey > todayKey) return;
    if (!byDate.has(dateKey)) byDate.set(dateKey, new Set());
    byDate.get(dateKey).add(source);
  };
  (state?.homework || []).forEach((task) => {
    if (task.done) add(goalDateKeyFromDateTime(task.completedAt), 'completion');
  });
  (state?.notes || []).forEach((note) => {
    const key = plannerValidDateKey(note?.date)
      ? note.date
      : goalDateKeyFromDateTime(note?.createdAt);
    add(key, 'note');
  });
  (state?.attendanceRecords || []).forEach((record) => {
    if (record.status === 'present') add(record.date, 'attendance');
  });
  (state?.focusSessions || []).forEach((session) => {
    if (session.mode === 'focus') add(session.date, 'focus');
  });
  (state?.habits || []).forEach((habit) => {
    (habit.checkIns || []).forEach((dateKey) => add(dateKey, 'habit'));
  });
  return byDate;
}

function goalStreaks(state, todayKey) {
  const byDate = goalActivitySources(state, todayKey);
  const dates = [...byDate.keys()].sort();
  let longest = 0;
  let run = 0;
  let previous = null;
  dates.forEach((dateKey) => {
    run = previous && plannerAddDays(previous, 1) === dateKey ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = dateKey;
  });
  // Current streak ends today, or yesterday if today has no activity
  // yet (the streak is not broken until today is over).
  let current = 0;
  let cursor = byDate.has(todayKey) ? todayKey : plannerAddDays(todayKey, -1);
  while (byDate.has(cursor)) {
    current += 1;
    cursor = plannerAddDays(cursor, -1);
  }
  return {
    current,
    longest,
    activeDays: dates.length,
    lastActiveDate: dates.length ? dates[dates.length - 1] : null,
    todayActive: byDate.has(todayKey),
    todaySources: [...(byDate.get(todayKey) || [])],
    definition: 'An active day has a dated completion, a note, a ' +
      '“present” attendance record, a focus session, or a habit ' +
      'check-in. Absent/cancelled days do not count.',
  };
}

function goalDailyReport(state, todayKey) {
  const tasks = state?.homework || [];
  const dueToday = tasks.filter((task) => plannerTaskDateKey(task) === todayKey);
  const dueDone = dueToday.filter((task) => task.done).length;
  const completedToday = tasks.filter((task) =>
    task.done && goalDateKeyFromDateTime(task.completedAt) === todayKey);
  const overdue = tasks.filter((task) => {
    const dueKey = plannerTaskDateKey(task);
    return !task.done && dueKey && dueKey < todayKey;
  });
  const dayItems = plannerDayItems(state, todayKey);
  const attendanceToday = (state?.attendanceRecords || [])
    .filter((record) => record.date === todayKey);
  const dailyNote = (state?.notes || [])
    .some((note) => note.kind === 'daily' && note.date === todayKey);
  const notesToday = (state?.notes || []).filter((note) => {
    const key = plannerValidDateKey(note?.date)
      ? note.date
      : goalDateKeyFromDateTime(note?.createdAt);
    return key === todayKey;
  }).length;
  const goals = state?.goals || [];
  const streaks = goalStreaks(state, todayKey);
  return {
    dateKey: todayKey,
    dueTotal: dueToday.length,
    dueDone,
    duePending: dueToday.length - dueDone,
    dueRate: dueToday.length ? Math.round((dueDone / dueToday.length) * 100) : null,
    completedToday: completedToday.length,
    overdue: overdue.length,
    classesToday: dayItems.filter((item) => item.type === 'class').length,
    eventsToday: dayItems.filter((item) => item.type === 'event').length,
    attendance: {
      present: attendanceToday.filter((r) => r.status === 'present').length,
      absent: attendanceToday.filter((r) => r.status === 'absent').length,
      cancelled: attendanceToday.filter((r) => r.status === 'cancelled').length,
    },
    dailyNote,
    notesToday,
    goalsActive: goals.filter((goal) => !goalIsComplete(goal)).length,
    goalsCompleted: goals.filter((goal) => goalIsComplete(goal)).length,
    xp: Number(state?.points) || 0,
    streaks,
  };
}

// Today's schedule: real classes/events/due work for today, plus work
// completed today that was due on another day (labelled as such).
function goalTodaySchedule(state, todayKey) {
  const items = plannerDayItems(state, todayKey);
  const scheduledIds = new Set(items.map((item) => item.id));
  const completedElsewhere = (state?.homework || [])
    .filter((task) => task.done && !scheduledIds.has(task.id) &&
      goalDateKeyFromDateTime(task.completedAt) === todayKey)
    .map((task) => plannerTaskItem(task, todayKey));
  return { items, completedElsewhere };
}

// ---- Badges / achievements (personal only, no leaderboard) ----

function goalBadges(state, todayKey) {
  const tasks = state?.homework || [];
  const doneTasks = tasks.filter((task) => task.done).length;
  const chaptersDone = (state?.subjects || [])
    .reduce((sum, subject) =>
      sum + (subject.chapters || []).filter((chapter) => chapter.done).length, 0);
  const goalsCompleted = (state?.goals || []).filter(goalIsComplete).length;
  const dailyNotes = new Set((state?.notes || [])
    .filter((note) => note.kind === 'daily' && plannerValidDateKey(note.date) &&
      note.date <= todayKey)
    .map((note) => note.date)).size;
  const presentDays = new Set((state?.attendanceRecords || [])
    .filter((record) => record.status === 'present' &&
      plannerValidDateKey(record.date) && record.date <= todayKey)
    .map((record) => record.date)).size;
  const pomodoros = Number(state?.completedPomodoros) || 0;
  const breakSessions = (state?.focusSessions || [])
    .filter((session) => session.mode !== 'focus' && session.status === 'completed').length;
  const leaveDays = new Set((state?.attendanceRecords || [])
    .filter((record) => record.status === 'leave').map((record) => record.date)).size;
  const xp = Number(state?.points) || 0;
  const streaks = goalStreaks(state, todayKey);

  const badge = (id, title, current, target, unit) => ({
    id, title, current, target, unit,
    unlocked: current >= target,
    pct: Math.min(100, Math.round((current / target) * 100)),
    reason: `${Math.min(current, target)} of ${target} ${unit}`,
  });
  return [
    badge('first-completion', 'First Step', doneTasks, 1, 'item completed'),
    badge('ten-completions', 'Getting Going', doneTasks, 10, 'items completed'),
    badge('fifty-completions', 'Task Master', doneTasks, 50, 'items completed'),
    badge('streak-3', 'Three-Day Spark', streaks.longest, 3, 'day longest streak'),
    badge('streak-7', 'Full Week', streaks.longest, 7, 'day longest streak'),
    badge('streak-30', 'Thirty-Day Flame', streaks.longest, 30, 'day longest streak'),
    badge('first-goal', 'Goal Getter', goalsCompleted, 1, 'goal completed'),
    badge('three-goals', 'Goal Crusher', goalsCompleted, 3, 'goals completed'),
    badge('chapters-10', 'Chapter Champion', chaptersDone, 10, 'chapters completed'),
    badge('daily-notes-7', 'Note Keeper', dailyNotes, 7, 'daily notes written'),
    badge('present-10', 'Present & Proud', presentDays, 10, 'days marked present'),
    badge('pomodoro-1', 'Focus Starter', pomodoros, 1, 'Pomodoro completed'),
    badge('pomodoro-10', 'Focus Flow', pomodoros, 10, 'Pomodoros completed'),
    badge('xp-500', 'XP Explorer', xp, 500, 'XP earned'),
    badge('xp-1000', 'XP Legend', xp, 1000, 'XP earned'),
    // Step 25 healthy achievements: rest counts, streaks never punish.
    badge('planned-rest', 'Planned Rest', breakSessions, 5, 'breaks completed'),
    badge('honest-leave', 'Honest Leave', leaveDays, 1, 'leave day recorded honestly'),
  ];
}

function goalXpRulesText() {
  return [
    `Complete a task, homework or deadline: +${INVICTUS_XP_RULES.task} XP, once per item.`,
    `Complete a subtask: +${INVICTUS_XP_RULES.subtask} XP, once per subtask.`,
    `Complete a chapter: +${INVICTUS_XP_RULES.chapter} XP, once per chapter.`,
    `Reach a goal target: +${INVICTUS_XP_RULES.goal} XP, once per goal.`,
    `Finish a Pomodoro timer: +${INVICTUS_XP_RULES.pomodoro} XP per completed session.`,
    'Reopening and re-completing the same item never awards XP twice. ' +
      'Creating or editing items, notes and attendance earn no XP.',
  ];
}
