// Step 8 — Progress analytics. Pure calculations over HARI's real saved
// records only: tasks/homework/deadlines (state.homework, with done +
// completedAt + dueDate), subjects/marks/chapters/attendance, notes and
// the saved streak/Pomodoro/XP counters.
//
// Honesty rules:
// - Dated focus sessions exist from Step 10 (life.js owns study time
//   and the focus score). The donut still shows where completed work
//   went — it is a completion distribution, not focus time — and the
//   old undated Pomodoro counter never adds minutes anywhere.
// - A task marked done without a saved completedAt date counts in
//   all-time totals but is never placed on a guessed day/week/month.
// - Legacy free-text due values are never treated as real dates.

const ANALYTICS_PERIODS = ['day', 'week', 'month'];
const ANALYTICS_KIND_LABELS = { task: 'Tasks', homework: 'Homework', deadline: 'Deadlines' };

function analyticsValidPeriod(period) {
  return ANALYTICS_PERIODS.includes(period) ? period : 'week';
}

// Local calendar date (YYYY-MM-DD) of a saved date-time, or null.
function analyticsDateKeyFromDateTime(value) {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return plannerDateKeyFromDate(date);
}

function analyticsCompletionDateKey(task) {
  if (!task?.done) return null;
  return analyticsDateKeyFromDateTime(task.completedAt);
}

function analyticsMonthEndKey(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const last = new Date(year, month, 0, 12);
  return plannerDateKeyFromDate(last);
}

// Calendar period containing todayKey: today / Monday–Sunday week /
// calendar month. `elapsedEnd` never goes past today, so future days
// are shown as upcoming and never counted as zero-performance days.
function analyticsPeriodRange(period, todayKey) {
  const key = analyticsValidPeriod(period);
  if (key === 'day') {
    return {
      period: key, start: todayKey, end: todayKey, elapsedEnd: todayKey,
      label: `Today · ${plannerFormatDate(todayKey)}`,
    };
  }
  if (key === 'week') {
    const mondayOffset = (plannerWeekday(todayKey) + 6) % 7;
    const start = plannerAddDays(todayKey, -mondayOffset);
    const end = plannerAddDays(start, 6);
    return {
      period: key, start, end, elapsedEnd: todayKey,
      label: `This week · ${plannerFormatShortDate(start)} – ${plannerFormatShortDate(end)}`,
    };
  }
  const monthKey = plannerMonthKey(todayKey);
  const start = `${monthKey}-01`;
  const end = analyticsMonthEndKey(monthKey);
  return {
    period: key, start, end, elapsedEnd: todayKey,
    label: `This month · ${plannerMonthLabel(monthKey)}`,
  };
}

function analyticsPreviousRange(range) {
  if (range.period === 'day') {
    const day = plannerAddDays(range.start, -1);
    return { period: 'day', start: day, end: day, elapsedEnd: day, label: 'Yesterday' };
  }
  if (range.period === 'week') {
    const start = plannerAddDays(range.start, -7);
    const end = plannerAddDays(range.start, -1);
    return { period: 'week', start, end, elapsedEnd: end, label: 'Last week' };
  }
  const prevMonth = plannerShiftMonth(plannerMonthKey(range.start), -1);
  const start = `${prevMonth}-01`;
  const end = analyticsMonthEndKey(prevMonth);
  return { period: 'month', start, end, elapsedEnd: end, label: plannerMonthLabel(prevMonth) };
}

function analyticsInRange(dateKey, range) {
  return Boolean(dateKey) && dateKey >= range.start && dateKey <= range.end;
}

function analyticsDaysBetween(startKey, endKey) {
  const ms = plannerParseDateKey(endKey) - plannerParseDateKey(startKey);
  return Math.round(ms / 86400000) + 1;
}

function analyticsTasks(state) {
  return Array.isArray(state?.homework) ? state.homework : [];
}

// Dated completions inside a range (done tasks with a real completedAt).
function analyticsCompletionsInRange(state, range) {
  return analyticsTasks(state)
    .map((task) => ({ task, dateKey: analyticsCompletionDateKey(task) }))
    .filter((entry) => analyticsInRange(entry.dateKey, range));
}

// Activity days: a dated completion, a note (daily-note date, else its
// saved creation date), a dated assessment, a dated focus session or
// a habit check-in. Definition is shown in UI.
function analyticsActivityDateKeys(state, range) {
  const keys = new Set();
  analyticsCompletionsInRange(state, range).forEach((entry) => keys.add(entry.dateKey));
  (state?.notes || []).forEach((note) => {
    const key = plannerValidDateKey(note?.date)
      ? note.date
      : analyticsDateKeyFromDateTime(note?.createdAt);
    if (analyticsInRange(key, range) && key <= range.elapsedEnd) keys.add(key);
  });
  (state?.subjects || []).filter((s) => !s.archived).forEach((subject) => {
    (subject.marks || []).forEach((mark) => {
      const key = getAssessmentDateKey(mark);
      if (analyticsInRange(key, range) && key <= range.elapsedEnd) keys.add(key);
    });
  });
  (state?.focusSessions || []).forEach((session) => {
    if (session.mode === 'focus' && analyticsInRange(session.date, range) &&
        session.date <= range.elapsedEnd) keys.add(session.date);
  });
  (state?.habits || []).forEach((habit) => {
    (habit.checkIns || []).forEach((dateKey) => {
      if (analyticsInRange(dateKey, range) && dateKey <= range.elapsedEnd) {
        keys.add(dateKey);
      }
    });
  });
  return keys;
}

function analyticsDueStats(state, range) {
  const due = analyticsTasks(state).filter((task) =>
    analyticsInRange(plannerTaskDateKey(task), range));
  const dueDone = due.filter((task) => task.done).length;
  return {
    dueTotal: due.length,
    dueDone,
    dueRate: due.length ? Math.round((dueDone / due.length) * 100) : null,
  };
}

// Productivity level from real completions only. The percentage is the
// share of work due in the period that is marked done; when nothing was
// due, no percentage is invented.
function analyticsProductivity(summary) {
  if (summary.dueTotal > 0) {
    const rate = summary.dueRate;
    const level = rate >= 80 ? 'High'
      : rate >= 50 ? 'Steady'
        : rate >= 25 ? 'Building'
          : rate > 0 ? 'Starting' : 'Needs attention';
    return {
      level, rate,
      reason: `${summary.dueDone} of ${summary.dueTotal} item${summary.dueTotal === 1 ? '' : 's'} due in this period ${summary.dueTotal === 1 ? 'is' : 'are'} marked done (${rate}%).`,
    };
  }
  if (summary.completed > 0) {
    return {
      level: 'Active', rate: null,
      reason: `${summary.completed} dated completion${summary.completed === 1 ? '' : 's'} in this period, but nothing was due in it, so no completion percentage is shown.`,
    };
  }
  return {
    level: 'Not enough data', rate: null,
    reason: 'Nothing was due or completed with a saved date in this period yet.',
  };
}

function analyticsSummary(state, period, todayKey) {
  const range = analyticsPeriodRange(period, todayKey);
  const completions = analyticsCompletionsInRange(state, range);
  const tasks = analyticsTasks(state);
  const due = analyticsDueStats(state, range);
  const completedDays = new Set(completions.map((entry) => entry.dateKey));
  const activeDays = analyticsActivityDateKeys(state, range);
  const byKind = { task: 0, homework: 0, deadline: 0 };
  const subjectCounts = new Map();
  completions.forEach(({ task }) => {
    byKind[plannerTaskKind(task)] += 1;
    const subject = (typeof task.subject === 'string' && task.subject.trim())
      ? task.subject.trim() : 'General';
    subjectCounts.set(subject, (subjectCounts.get(subject) || 0) + 1);
  });
  const bySubject = [...subjectCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  // Donut slices: top 5 subjects, the rest grouped honestly as Other.
  const donut = bySubject.slice(0, 5);
  const otherCount = bySubject.slice(5).reduce((sum, slice) => sum + slice.count, 0);
  if (otherCount > 0) donut.push({ label: 'Other subjects', count: otherCount });

  const summary = {
    range,
    completed: completions.length,
    completedDays: completedDays.size,
    activeDays: activeDays.size,
    elapsedDays: analyticsDaysBetween(range.start, range.elapsedEnd),
    ...due,
    pending: tasks.filter((task) => !task.done).length,
    overdue: tasks.filter((task) => {
      const dueKey = plannerTaskDateKey(task);
      return !task.done && dueKey && dueKey < todayKey;
    }).length,
    totalTasks: tasks.length,
    totalDone: tasks.filter((task) => task.done).length,
    undatedDone: tasks.filter((task) => task.done && !analyticsCompletionDateKey(task)).length,
    byKind,
    bySubject,
    donut: donut.map((slice) => ({
      ...slice,
      pct: completions.length ? Math.round((slice.count / completions.length) * 100) : 0,
    })),
  };
  summary.productivity = analyticsProductivity(summary);
  return summary;
}

// Bar buckets for the selected period, counting dated completions only.
// Day: time-of-day blocks from the saved completion time. Week: Mon–Sun.
// Month: week-of-month buckets. Future buckets are flagged upcoming.
function analyticsBuckets(state, period, todayKey) {
  const range = analyticsPeriodRange(period, todayKey);
  const completions = analyticsCompletionsInRange(state, range);

  if (range.period === 'day') {
    const blocks = [
      { label: 'Night', sublabel: '12–5 AM', from: 0, to: 5, count: 0, upcoming: false },
      { label: 'Morning', sublabel: '5 AM–12 PM', from: 5, to: 12, count: 0, upcoming: false },
      { label: 'Afternoon', sublabel: '12–5 PM', from: 12, to: 17, count: 0, upcoming: false },
      { label: 'Evening', sublabel: '5 PM–12 AM', from: 17, to: 24, count: 0, upcoming: false },
    ];
    completions.forEach(({ task }) => {
      const hour = new Date(task.completedAt).getHours();
      const block = blocks.find((item) => hour >= item.from && hour < item.to);
      if (block) block.count += 1;
    });
    return blocks.map(({ label, sublabel, count, upcoming }) =>
      ({ label, sublabel, count, upcoming }));
  }

  if (range.period === 'week') {
    const counts = new Map();
    completions.forEach((entry) =>
      counts.set(entry.dateKey, (counts.get(entry.dateKey) || 0) + 1));
    return Array.from({ length: 7 }, (_, index) => {
      const dateKey = plannerAddDays(range.start, index);
      return {
        label: PLANNER_WEEKDAYS_SHORT[plannerWeekday(dateKey)],
        sublabel: plannerFormatShortDate(dateKey),
        count: counts.get(dateKey) || 0,
        upcoming: dateKey > todayKey,
        isToday: dateKey === todayKey,
      };
    });
  }

  const monthKey = plannerMonthKey(todayKey);
  const lastDay = Number(range.end.slice(8, 10));
  const buckets = [];
  for (let from = 1; from <= lastDay; from += 7) {
    const to = Math.min(from + 6, lastDay);
    const startKey = `${monthKey}-${plannerPad(from)}`;
    const endKey = `${monthKey}-${plannerPad(to)}`;
    buckets.push({
      label: `Week ${buckets.length + 1}`,
      sublabel: `${from}–${to} ${PLANNER_MONTHS_SHORT[Number(monthKey.slice(5, 7)) - 1]}`,
      count: completions.filter((entry) =>
        entry.dateKey >= startKey && entry.dateKey <= endKey).length,
      upcoming: startKey > todayKey,
    });
  }
  return buckets;
}

// Per-subject task bars (all time) joined with real marks/chapters.
function analyticsSubjectRows(state) {
  const tasks = analyticsTasks(state);
  return (state?.subjects || []).filter((s) => !s.archived).map((subject) => {
    const linked = tasks.filter((task) =>
      (task.subjectId && task.subjectId === subject.id) ||
      (!task.subjectId && typeof task.subject === 'string' &&
        task.subject.trim().toLocaleLowerCase() ===
          String(subject.name || '').trim().toLocaleLowerCase()));
    const done = linked.filter((task) => task.done).length;
    const chapters = Array.isArray(subject.chapters) ? subject.chapters : [];
    return {
      id: subject.id,
      name: subject.name,
      taskTotal: linked.length,
      taskDone: done,
      taskPct: linked.length ? Math.round((done / linked.length) * 100) : null,
      average: subject.marks?.length ? calcSubjectAverage(subject) : null,
      markCount: subject.marks?.length || 0,
      chaptersDone: chapters.filter((chapter) => chapter.done).length,
      chaptersTotal: chapters.length,
      attendancePct: subject.total ? calcSubjectAttendancePct(subject) : null,
    };
  });
}

// Insights, each with the real numbers behind it. Only insights the
// saved data can actually support are returned.
function analyticsInsights(state, period, todayKey) {
  const summary = analyticsSummary(state, period, todayKey);
  const { range } = summary;
  const insights = [];
  const tasks = analyticsTasks(state);

  if (summary.dueTotal > 0) {
    const prevRange = analyticsPreviousRange(range);
    const prev = analyticsDueStats(state, prevRange);
    if (prev.dueTotal > 0) {
      const delta = summary.dueRate - prev.dueRate;
      insights.push({
        title: delta > 0 ? 'Completion rate is up'
          : delta < 0 ? 'Completion rate is down' : 'Completion rate is steady',
        reason: `${summary.dueRate}% of work due in this period is done (${summary.dueDone}/${summary.dueTotal}), ` +
          `compared with ${prev.dueRate}% in ${prevRange.label.toLocaleLowerCase()} (${prev.dueDone}/${prev.dueTotal}).`,
      });
    }
  }

  if (range.period !== 'day' && summary.completed > 0) {
    const buckets = analyticsBuckets(state, period, todayKey)
      .filter((bucket) => !bucket.upcoming);
    const best = buckets.reduce((top, bucket) =>
      (bucket.count > (top?.count ?? -1) ? bucket : top), null);
    if (best && best.count > 0) {
      insights.push({
        title: `Strongest ${range.period === 'week' ? 'day' : 'week'}: ${best.label}`,
        reason: `${best.count} dated completion${best.count === 1 ? '' : 's'} (${best.sublabel}) — the most in this period so far.`,
      });
    }
  }

  if (summary.elapsedDays > 1 || range.period !== 'day') {
    insights.push({
      title: `Active on ${summary.activeDays} of ${summary.elapsedDays} day${summary.elapsedDays === 1 ? '' : 's'}`,
      reason: 'An active day has a dated completion, a note, a dated assessment, a focus session, or a habit check-in. ' +
        `${summary.completedDays} of those day${summary.completedDays === 1 ? '' : 's'} had a completion.`,
    });
  }

  const overdue = tasks
    .filter((task) => !task.done && plannerTaskDateKey(task) &&
      plannerTaskDateKey(task) < todayKey)
    .sort((a, b) => plannerTaskDateKey(a).localeCompare(plannerTaskDateKey(b)));
  if (overdue.length) {
    insights.push({
      title: `${overdue.length} overdue item${overdue.length === 1 ? '' : 's'} need attention`,
      reason: `Oldest: “${overdue[0].title}” was due ${plannerFormatDate(plannerTaskDateKey(overdue[0]))}.`,
    });
  } else if (summary.pending > 0) {
    insights.push({
      title: 'Nothing overdue',
      reason: `${summary.pending} item${summary.pending === 1 ? ' is' : 's are'} still pending, and none has a due date before today.`,
    });
  }

  const pendingBySubject = new Map();
  tasks.filter((task) => !task.done).forEach((task) => {
    const subject = (typeof task.subject === 'string' && task.subject.trim())
      ? task.subject.trim() : 'General';
    pendingBySubject.set(subject, (pendingBySubject.get(subject) || 0) + 1);
  });
  const busiest = [...pendingBySubject.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (busiest && busiest[1] > 1) {
    insights.push({
      title: `Most pending work: ${busiest[0]}`,
      reason: `${busiest[1]} of your ${summary.pending} pending items are saved under ${busiest[0]}.`,
    });
  }

  const weak = findWeakestSubject(state?.subjects || []);
  const graded = (state?.subjects || []).filter((subject) => !subject.archived && subject.marks?.length);
  if (weak && graded.length > 1) {
    const strongest = [...graded]
      .sort((a, b) => calcSubjectAverage(b) - calcSubjectAverage(a))[0];
    insights.push({
      title: `Focus priority: ${weak.name}`,
      reason: `${weak.name} averages ${calcSubjectAverage(weak)}% across ${weak.marks.length} saved mark${weak.marks.length === 1 ? '' : 's'}, ` +
        `the lowest of your ${graded.length} graded subjects. Strongest is ${strongest.name} at ${calcSubjectAverage(strongest)}%.`,
    });
  }

  const chaptersTotal = (state?.subjects || []).filter((s) => !s.archived)
    .reduce((sum, subject) => sum + (subject.chapters?.length || 0), 0);
  const chaptersDone = (state?.subjects || []).filter((s) => !s.archived)
    .reduce((sum, subject) =>
      sum + (subject.chapters || []).filter((chapter) => chapter.done).length, 0);
  if (chaptersTotal > 0) {
    insights.push({
      title: `Syllabus chapters: ${chaptersDone}/${chaptersTotal} done`,
      reason: `That is ${Math.round((chaptersDone / chaptersTotal) * 100)}% of the chapters you saved across all subjects. Chapter completion has no saved date, so it is shown all-time.`,
    });
  }

  if (summary.undatedDone > 0) {
    insights.push({
      title: `${summary.undatedDone} completed item${summary.undatedDone === 1 ? '' : 's'} without a completion date`,
      reason: 'These count in your all-time totals but are left out of the day/week/month charts, because INVICTUS will not guess when they were finished.',
    });
  }

  if (!insights.length) {
    insights.push({
      title: 'No insights yet',
      reason: 'Add a task with a due date, complete it, or add a dated mark — insights are calculated only from your real saved records.',
    });
  }
  return insights;
}

// ---- Step 21: Progress dashboard extras (real dated data only) ----

// Per-subject chart rows + improvement delta between the first and
// last month that has dated marks for that subject.
function progressSubjectChart(state) {
  return analyticsSubjectRows(state).map((row) => {
    const subject = (state?.subjects || []).find((item) => item.id === row.id);
    const byMonth = new Map();
    (subject?.marks || []).forEach((mark) => {
      const pct = calcAssessmentPercentage(mark);
      const dateKey = getAssessmentDateKey(mark);
      if (pct === null || !dateKey) return;
      const month = dateKey.slice(0, 7);
      if (!byMonth.has(month)) byMonth.set(month, []);
      byMonth.get(month).push(pct);
    });
    const months = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([month, values]) => ({
        month,
        average: Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1)),
        count: values.length,
      }));
    const delta = months.length >= 2
      ? Number((months[months.length - 1].average - months[0].average).toFixed(1)) : null;
    return { ...row, months, delta };
  });
}

function progressImprovement(state) {
  const intervals = buildAcademicIntervals(state?.subjects || [])
    .filter((interval) => interval.key !== 'undated');
  const overallDelta = intervals.length >= 2
    ? Number((intervals[intervals.length - 1].average - intervals[0].average).toFixed(1))
    : null;
  const subjectDeltas = progressSubjectChart(state)
    .filter((row) => row.delta !== null)
    .sort((a, b) => b.delta - a.delta);
  return {
    intervals,
    overallDelta,
    first: intervals[0] || null,
    last: intervals[intervals.length - 1] || null,
    biggestGain: subjectDeltas[0] || null,
    biggestDrop: subjectDeltas.length > 1
      ? subjectDeltas[subjectDeltas.length - 1] : null,
  };
}

// Study consistency over the last 28 days from dated focus sessions
// and dated activity (same active-day definition as analytics).
function progressStudyConsistency(state, todayKey) {
  const start = plannerAddDays(todayKey, -27);
  const range = { start, end: todayKey, elapsedEnd: todayKey };
  const sessions = (state?.focusSessions || []).filter((session) =>
    session.mode === 'focus' && plannerValidDateKey(session.date) &&
    session.date >= start && session.date <= todayKey);
  const focusDays = new Set(sessions
    .filter((session) => Number(session.durationSeconds) >= 60)
    .map((session) => session.date));
  const minutes = Math.round(sessions.reduce((sum, session) =>
    sum + (Number(session.durationSeconds) || 0), 0) / 60);
  let streak = 0;
  let cursor = focusDays.has(todayKey) ? todayKey : plannerAddDays(todayKey, -1);
  while (focusDays.has(cursor)) { streak += 1; cursor = plannerAddDays(cursor, -1); }
  const habitDays = new Set();
  (state?.habits || []).forEach((habit) => (habit.checkIns || []).forEach((dateKey) => {
    if (dateKey >= start && dateKey <= todayKey) habitDays.add(dateKey);
  }));
  return {
    start, end: todayKey, days: 28,
    focusDays: focusDays.size,
    focusSessions: sessions.length,
    focusMinutes: minutes,
    focusStreak: streak,
    activeDays: analyticsActivityDateKeys(state, range).size,
    habitDays: habitDays.size,
    consistencyPct: Math.round((focusDays.size / 28) * 100),
  };
}

// Monthly attendance trend from dated records only. Baseline counters
// (pre-dated-record totals) are never spread across months.
function progressAttendanceTrend(state, limit = 12) {
  const byMonth = new Map();
  (state?.attendanceRecords || []).forEach((record) => {
    if (!plannerValidDateKey(record?.date)) return;
    const month = record.date.slice(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, { month, present: 0, absent: 0, cancelled: 0 });
    const row = byMonth.get(month);
    if (record.status === 'present') row.present += 1;
    else if (record.status === 'absent') row.absent += 1;
    else if (record.status === 'cancelled') row.cancelled += 1;
  });
  return [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month))
    .slice(-limit)
    .map((row) => ({
      ...row,
      label: plannerMonthLabel(row.month),
      pct: (row.present + row.absent)
        ? Number(((row.present / (row.present + row.absent)) * 100).toFixed(1)) : null,
    }));
}

function progressGoalRows(state, todayKey) {
  return (state?.goals || []).map((goal) => {
    const progress = typeof goalProgress === 'function'
      ? goalProgress(goal, todayKey)
      : { pct: Number(goal.target) > 0
          ? Math.min(100, Math.round((Number(goal.current) || 0) / Number(goal.target) * 100)) : 0,
          complete: Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target),
          dateLabel: '' };
    return {
      id: goal.id, title: goal.title,
      current: Number(goal.current) || 0, target: Number(goal.target) || 0,
      unit: goal.unit || '', pct: progress.pct,
      complete: progress.complete, dateLabel: progress.dateLabel || '',
    };
  }).sort((a, b) => Number(a.complete) - Number(b.complete) || b.pct - a.pct);
}

// Monthly / yearly report rows from dated records only: completions,
// marks average, attendance, focus minutes, notes. Periods with no
// dated data are not invented — only real periods appear, plus the
// current period so HARI can see it building.
function progressPeriodReports(state, todayKey, kind = 'monthly') {
  const keyOf = (dateKey) => kind === 'yearly' ? dateKey.slice(0, 4) : dateKey.slice(0, 7);
  const rows = new Map();
  const ensure = (key) => {
    if (!rows.has(key)) rows.set(key, {
      key, completions: 0, markPcts: [], present: 0, absent: 0,
      focusMinutes: 0, notes: 0,
    });
    return rows.get(key);
  };
  ensure(keyOf(todayKey));
  analyticsTasks(state).forEach((task) => {
    const dateKey = analyticsCompletionDateKey(task);
    if (dateKey) ensure(keyOf(dateKey)).completions += 1;
  });
  (state?.subjects || []).filter((s) => !s.archived).forEach((subject) => (subject.marks || []).forEach((mark) => {
    const pct = calcAssessmentPercentage(mark);
    const dateKey = getAssessmentDateKey(mark);
    if (pct !== null && dateKey) ensure(keyOf(dateKey)).markPcts.push(pct);
  }));
  (state?.attendanceRecords || []).forEach((record) => {
    if (!plannerValidDateKey(record?.date)) return;
    if (record.status === 'present') ensure(keyOf(record.date)).present += 1;
    else if (record.status === 'absent') ensure(keyOf(record.date)).absent += 1;
  });
  (state?.focusSessions || []).forEach((session) => {
    if (session.mode === 'focus' && plannerValidDateKey(session.date)) {
      ensure(keyOf(session.date)).focusMinutes +=
        Math.round((Number(session.durationSeconds) || 0) / 60);
    }
  });
  (state?.notes || []).forEach((note) => {
    const dateKey = plannerValidDateKey(note?.date) ? note.date
      : analyticsDateKeyFromDateTime(note?.createdAt);
    if (dateKey) ensure(keyOf(dateKey)).notes += 1;
  });
  return [...rows.values()].sort((a, b) => b.key.localeCompare(a.key))
    .slice(0, kind === 'yearly' ? 6 : 12)
    .map((row) => ({
      key: row.key,
      label: kind === 'yearly' ? row.key : plannerMonthLabel(row.key),
      completions: row.completions,
      marksCount: row.markPcts.length,
      marksAverage: row.markPcts.length
        ? Number((row.markPcts.reduce((sum, v) => sum + v, 0) / row.markPcts.length).toFixed(1))
        : null,
      attendancePct: (row.present + row.absent)
        ? Number(((row.present / (row.present + row.absent)) * 100).toFixed(1)) : null,
      present: row.present, absent: row.absent,
      focusMinutes: row.focusMinutes,
      notes: row.notes,
      isCurrent: row.key === keyOf(todayKey),
    }));
}

function progressReportText(state, todayKey) {
  const lines = [`INVICTUS Progress Report — ${todayKey}`,
    'From dated saved records only. Undated items are not placed on guessed dates.', ''];
  [['monthly', 'Monthly'], ['yearly', 'Yearly']].forEach(([kind, label]) => {
    lines.push(`${label}:`);
    progressPeriodReports(state, todayKey, kind).forEach((row) => {
      lines.push(`- ${row.label}: ${row.completions} completed · marks ${row.marksAverage === null ? 'none dated' : `${row.marksAverage}% (${row.marksCount})`} · attendance ${row.attendancePct === null ? 'no dated records' : `${row.attendancePct}% (${row.present}/${row.present + row.absent})`} · focus ${row.focusMinutes} min · ${row.notes} notes`);
    });
    lines.push('');
  });
  return lines.join('\n');
}

// Step 25 — subject-category analytics from real marks only.
function analyticsByCategory(subjects) {
  const groups = new Map();
  for (const subject of (subjects || []).filter((s) => !s.archived)) {
    if (!subject.marks?.length) continue;
    const category = String(subject.category || '').trim() || 'Uncategorised';
    const group = groups.get(category) || { category, subjects: 0, totalPct: 0 };
    group.subjects += 1;
    group.totalPct += calcWeightedSubjectAverage(subject) ?? calcSubjectAverage(subject);
    groups.set(category, group);
  }
  return [...groups.values()].map((g) => ({
    category: g.category, subjects: g.subjects,
    averagePct: Number((g.totalPct / g.subjects).toFixed(1)),
  })).sort((a, b) => b.averagePct - a.averagePct);
}
