// Step 6 — Planner helpers. Pure date/item logic over HARI's real saved
// records only: tasks/homework/deadlines (state.homework), timetable
// classes (state.timetable) and events (state.events). Nothing here invents
// a date: legacy free-text due/date values stay labelled as saved text and
// are never silently placed on the calendar.

const PLANNER_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PLANNER_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PLANNER_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const PLANNER_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLANNER_TASK_KINDS = ['task', 'homework', 'deadline', 'assignment'];

function plannerPad(value) {
  return String(value).padStart(2, '0');
}

function plannerValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function plannerDateKeyFromDate(date) {
  return `${date.getFullYear()}-${plannerPad(date.getMonth() + 1)}-${plannerPad(date.getDate())}`;
}

function plannerTodayKey(now = new Date()) {
  return plannerDateKeyFromDate(now);
}

// Parse at local noon so weekday maths never slips across a timezone edge.
function plannerParseDateKey(dateKey) {
  const [year, month, day] = String(dateKey).split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function plannerAddDays(dateKey, days) {
  const date = plannerParseDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return plannerDateKeyFromDate(date);
}

function plannerWeekday(dateKey) {
  return plannerParseDateKey(dateKey).getDay();
}

function plannerMonthKey(dateKey) {
  return String(dateKey).slice(0, 7);
}

function plannerShiftMonth(monthKey, delta) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1, 12, 0, 0, 0);
  return `${date.getFullYear()}-${plannerPad(date.getMonth() + 1)}`;
}

function plannerMonthLabel(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  return `${PLANNER_MONTHS[month - 1]} ${year}`;
}

function plannerFormatDate(dateKey) {
  if (!plannerValidDateKey(dateKey)) return String(dateKey || '');
  const date = plannerParseDateKey(dateKey);
  return `${PLANNER_WEEKDAYS_SHORT[date.getDay()]}, ${date.getDate()} ` +
    `${PLANNER_MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

function plannerFormatShortDate(dateKey) {
  if (!plannerValidDateKey(dateKey)) return String(dateKey || '');
  const date = plannerParseDateKey(dateKey);
  return `${date.getDate()} ${PLANNER_MONTHS_SHORT[date.getMonth()]}`;
}

function plannerValidTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function plannerTimeToMinutes(value) {
  if (!plannerValidTime(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

// First HH:MM found in a legacy free-text time such as "08:00 – 08:50".
function plannerLegacyStartMinutes(text) {
  const match = String(text || '').match(/([01]?\d|2[0-3]):([0-5]\d)/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function plannerMakeId(prefix) {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`;
}

function plannerTaskKind(task) {
  return PLANNER_TASK_KINDS.includes(task?.kind) ? task.kind : 'homework';
}

function plannerTaskDateKey(task) {
  if (plannerValidDateKey(task?.dueDate)) return task.dueDate;
  if (plannerValidDateKey(task?.due)) return task.due;
  return null;
}

function plannerEventDateKey(event) {
  return plannerValidDateKey(event?.date) ? event.date : null;
}

function plannerSubtasks(task) {
  return Array.isArray(task?.subtasks)
    ? task.subtasks.filter((sub) => sub && typeof sub.title === 'string' && sub.title.trim())
    : [];
}

function plannerDueLabel(task, todayKey) {
  const dateKey = plannerTaskDateKey(task);
  const time = plannerValidTime(task?.dueTime) ? ` · ${task.dueTime}` : '';
  if (!dateKey) {
    const saved = typeof task?.due === 'string' ? task.due.trim() : '';
    return saved ? `Due: ${saved} (saved text, no date)` : 'No due date saved';
  }
  if (dateKey === todayKey) return `Due today${time}`;
  if (dateKey === plannerAddDays(todayKey, 1)) return `Due tomorrow${time}`;
  if (dateKey < todayKey && !task.done) return `Overdue · ${plannerFormatShortDate(dateKey)}${time}`;
  return `Due ${plannerFormatShortDate(dateKey)}${time}`;
}

const PLANNER_TYPE_ORDER = { class: 0, event: 1, deadline: 2, assignment: 3, homework: 4, task: 5 };

function plannerSortItems(items) {
  return [...items].sort((a, b) => {
    const aMinutes = a.startMinutes === null ? Number.POSITIVE_INFINITY : a.startMinutes;
    const bMinutes = b.startMinutes === null ? Number.POSITIVE_INFINITY : b.startMinutes;
    if (aMinutes !== bMinutes) return aMinutes - bMinutes;
    const typeDelta = (PLANNER_TYPE_ORDER[a.type] ?? 9) - (PLANNER_TYPE_ORDER[b.type] ?? 9);
    if (typeDelta !== 0) return typeDelta;
    return String(a.title).localeCompare(String(b.title));
  });
}

function plannerClassItem(entry, dateKey) {
  const startMinutes = plannerTimeToMinutes(entry.startTime) ??
    plannerLegacyStartMinutes(entry.time);
  const timeLabel = plannerValidTime(entry.startTime)
    ? `${entry.startTime}${plannerValidTime(entry.endTime) ? ` – ${entry.endTime}` : ''}`
    : (entry.time || 'Time not set');
  return {
    type: 'class',
    id: entry.id,
    title: entry.title,
    meta: [entry.kind === 'break' ? 'Break' : (entry.tag || 'Class'), entry.room, entry.teacher].filter(Boolean).join(' · '),
    timeLabel,
    startMinutes,
    dateKey,
    done: false,
    starred: false,
    raw: entry,
  };
}

function plannerTaskItem(task, todayKey) {
  const kind = plannerTaskKind(task);
  const subtasks = plannerSubtasks(task);
  return {
    type: kind,
    id: task.id,
    title: task.title,
    meta: [task.subject || 'General', task.priority ? `${task.priority} priority` : '']
      .filter(Boolean).join(' · '),
    timeLabel: plannerValidTime(task.dueTime) ? task.dueTime : '',
    startMinutes: plannerTimeToMinutes(task.dueTime),
    dateKey: plannerTaskDateKey(task),
    dueLabel: plannerDueLabel(task, todayKey),
    done: Boolean(task.done),
    starred: Boolean(task.starred),
    subtaskDone: subtasks.filter((sub) => sub.done).length,
    subtaskTotal: subtasks.length,
    raw: task,
  };
}

function plannerEventItem(event) {
  const startMinutes = plannerTimeToMinutes(event.startTime) ??
    plannerLegacyStartMinutes(event.time);
  const timeLabel = plannerValidTime(event.startTime)
    ? `${event.startTime}${plannerValidTime(event.endTime) ? ` – ${event.endTime}` : ''}`
    : (typeof event.time === 'string' ? event.time : '');
  return {
    type: 'event',
    id: event.id,
    title: event.title,
    meta: event.type || 'Event',
    timeLabel,
    startMinutes,
    dateKey: plannerEventDateKey(event),
    savedDateText: plannerEventDateKey(event) ? '' : String(event.date || ''),
    done: false,
    starred: false,
    raw: event,
  };
}

// Everything that honestly belongs to one calendar day: classes whose
// weekday (or one-off date) matches, events dated that day, and
// tasks/homework/deadlines due that day. Legacy records without a real
// date/weekday are excluded here and surfaced in the unified list instead.
function plannerDayItems(state, dateKey) {
  const todayKey = plannerTodayKey();
  const weekday = plannerWeekday(dateKey);
  const items = [];
  (state.timetable || []).forEach((entry) => {
    if (entry.recurrence === 'daily') {
      items.push(plannerClassItem(entry, dateKey));
    } else if (plannerValidDateKey(entry.date)) {
      if (entry.date === dateKey) items.push(plannerClassItem(entry, dateKey));
    } else if (Number.isInteger(entry.dayOfWeek) && entry.dayOfWeek === weekday) {
      items.push(plannerClassItem(entry, dateKey));
    }
  });
  (state.events || []).forEach((event) => {
    if (plannerEventDateKey(event) === dateKey) items.push(plannerEventItem(event));
  });
  (state.homework || []).forEach((task) => {
    if (plannerTaskDateKey(task) === dateKey) items.push(plannerTaskItem(task, todayKey));
  });
  return plannerSortItems(items);
}

// Monday-first 6-week month grid with per-day item counts/types for dots.
function plannerMonthCells(state, monthKey, todayKey, selectedKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const firstKey = `${year}-${plannerPad(month)}-01`;
  const mondayOffset = (plannerWeekday(firstKey) + 6) % 7;
  const gridStart = plannerAddDays(firstKey, -mondayOffset);
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const dateKey = plannerAddDays(gridStart, index);
    const items = plannerDayItems(state, dateKey);
    cells.push({
      dateKey,
      day: Number(dateKey.slice(8, 10)),
      inMonth: plannerMonthKey(dateKey) === monthKey,
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      count: items.length,
      pendingCount: items.filter((item) => !item.done).length,
      types: [...new Set(items.map((item) => item.type))],
    });
  }
  return cells;
}

// To Do Today: pending work due today or overdue, plus anything HARI
// starred (starred items stay visible even when due later, and are
// labelled with their real due date).
function plannerTodoToday(state, todayKey) {
  const priorityRank = { High: 0, Medium: 1, Low: 2 };
  return (state.homework || [])
    .filter((task) => {
      if (task.done) return false;
      const dateKey = plannerTaskDateKey(task);
      return Boolean(task.starred) || (dateKey !== null && dateKey <= todayKey);
    })
    .map((task) => plannerTaskItem(task, todayKey))
    .sort((a, b) => {
      const rank = (item) => (item.dateKey !== null && item.dateKey < todayKey ? 0
        : item.dateKey !== null && item.dateKey <= todayKey ? 1 : 2);
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      if (a.starred !== b.starred) return a.starred ? -1 : 1;
      const priorityDelta = (priorityRank[a.raw.priority] ?? 1) -
        (priorityRank[b.raw.priority] ?? 1);
      if (priorityDelta !== 0) return priorityDelta;
      return String(a.dateKey || '9999').localeCompare(String(b.dateKey || '9999')) ||
        String(a.title).localeCompare(String(b.title));
    });
}

function plannerUpcomingEvents(state, todayKey, limit = 5) {
  return (state.events || [])
    .map((event) => plannerEventItem(event))
    .filter((item) => item.dateKey !== null && item.dateKey >= todayKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
      ((a.startMinutes ?? Number.POSITIVE_INFINITY) -
        (b.startMinutes ?? Number.POSITIVE_INFINITY)))
    .slice(0, limit);
}

function plannerUndatedEvents(state) {
  return (state.events || [])
    .map((event) => plannerEventItem(event))
    .filter((item) => item.dateKey === null);
}

// Unified view across timetable, homework, tasks, deadlines and events.
// Dated items come first in date order; undated/legacy items follow with
// their saved text so nothing is hidden or given an invented date.
function plannerUnifiedItems(state, filter, todayKey) {
  const items = [];
  (state.timetable || []).forEach((entry) => {
    const item = plannerClassItem(entry, plannerValidDateKey(entry.date) ? entry.date : null);
    item.weekdayLabel = entry.recurrence === 'daily' ? 'Every day'
      : plannerValidDateKey(entry.date)
      ? plannerFormatDate(entry.date)
      : (Number.isInteger(entry.dayOfWeek)
        ? `Every ${PLANNER_WEEKDAYS[entry.dayOfWeek]}`
        : 'Weekday not set');
    items.push(item);
  });
  (state.homework || []).forEach((task) => items.push(plannerTaskItem(task, todayKey)));
  (state.events || []).forEach((event) => items.push(plannerEventItem(event)));

  const filtered = !filter || filter === 'all'
    ? items
    : items.filter((item) => item.type === filter);
  return filtered.sort((a, b) => {
    const aKey = a.dateKey || '9999-12-31';
    const bKey = b.dateKey || '9999-12-31';
    if (aKey !== bKey) return aKey.localeCompare(bKey);
    if (a.done !== b.done) return a.done ? 1 : -1;
    const aMinutes = a.startMinutes === null ? Number.POSITIVE_INFINITY : a.startMinutes;
    const bMinutes = b.startMinutes === null ? Number.POSITIVE_INFINITY : b.startMinutes;
    if (aMinutes !== bMinutes) return aMinutes - bMinutes;
    return String(a.title).localeCompare(String(b.title));
  });
}

function plannerNormalizeSubtaskTitles(titles) {
  return (titles || [])
    .map((title) => String(title || '').trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((title) => ({ id: plannerMakeId('sub'), title, done: false, xpAwarded: false }));
}

function addPlannerTask(db, input = {}) {
  const title = String(input.title || '').trim();
  if (!title) return db;
  const kind = PLANNER_TASK_KINDS.includes(input.kind) ? input.kind : 'task';
  const dueDate = plannerValidDateKey(input.dueDate) ? input.dueDate : null;
  const task = {
    id: plannerMakeId(kind === 'homework' ? 'hw' : 'task'),
    kind,
    subjectId: input.subjectId || null,
    subject: String(input.subject || 'General').trim() || 'General',
    title,
    due: dueDate || '',
    dueDate,
    dueTime: plannerValidTime(input.dueTime) ? input.dueTime : null,
    priority: ['Low', 'Medium', 'High'].includes(input.priority) ? input.priority : 'Medium',
    done: false,
    starred: Boolean(input.starred),
    subtasks: plannerNormalizeSubtaskTitles(input.subtasks),
    reminderAt: null,
    completedAt: null,
    xpAwarded: false,
    recurrence: TASK_RECURRENCES.includes(input.recurrence) ? input.recurrence : 'none',
    attachment: attachmentClean(input.attachment),
  };
  return { ...db, homework: [task, ...(db.homework || [])] };
}

function addHomeworkTask(db, subject, title, due = 'Tomorrow', priority = 'Medium') {
  if (!title.trim()) return db;
  const task = {
    id: plannerMakeId('hw'),
    kind: 'homework',
    subjectId: null,
    subject: subject || 'General',
    title: title.trim(),
    due,
    dueDate: plannerValidDateKey(due) ? due : null,
    dueTime: null,
    priority,
    done: false,
    starred: false,
    subtasks: [],
    completedAt: null,
    xpAwarded: false,
  };
  return { ...db, homework: [task, ...db.homework] };
}

function toggleHomeworkTask(db, id) {
  let points = Number(db.points) || 0;
  let spawned = null;
  const homework = db.homework.map((h) => {
    if (h.id !== id) return h;
    const done = !h.done;
    // Step 9 XP: awarded once per item. Reopening keeps xpAwarded, so
    // re-completing never awards XP twice.
    const award = done && h.xpAwarded !== true;
    if (award) points += INVICTUS_XP_RULES.task;
    if (done && TASK_RECURRENCES.includes(h.recurrence) && h.recurrence !== 'none') {
      const base = plannerTaskDateKey(h) || plannerTodayKey();
      const nextDue = plannerNextRecurrence(base, h.recurrence);
      spawned = { ...h, id: plannerMakeId('task'), done: false, completedAt: null,
        xpAwarded: false, dueDate: nextDue, due: nextDue,
        subtasks: (h.subtasks || []).map((sub) => ({ ...sub, done: false, xpAwarded: false })) };
    }
    return {
      ...h,
      done,
      completedAt: done ? new Date().toISOString() : null,
      xpAwarded: h.xpAwarded === true || award,
    };
  });
  return { ...db, homework: spawned ? [spawned, ...homework] : homework, points };
}

function togglePlannerStar(db, id) {
  return {
    ...db,
    homework: (db.homework || []).map((task) =>
      (task.id === id ? { ...task, starred: !task.starred } : task)),
  };
}

function addPlannerSubtask(db, taskId, title) {
  const clean = String(title || '').trim();
  if (!clean) return db;
  return {
    ...db,
    homework: (db.homework || []).map((task) => (task.id === taskId
      ? { ...task, subtasks: [...plannerSubtasks(task),
          { id: plannerMakeId('sub'), title: clean, done: false, xpAwarded: false }] }
      : task)),
  };
}

function togglePlannerSubtask(db, taskId, subtaskId) {
  let points = Number(db.points) || 0;
  const homework = (db.homework || []).map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      subtasks: plannerSubtasks(task).map((sub) => {
        if (sub.id !== subtaskId) return sub;
        const done = !sub.done;
        const award = done && sub.xpAwarded !== true;
        if (award) points += INVICTUS_XP_RULES.subtask;
        return { ...sub, done, xpAwarded: sub.xpAwarded === true || award };
      }),
    };
  });
  return { ...db, homework, points };
}

function addPlannerEvent(db, input = {}) {
  const title = String(input.title || '').trim();
  if (!title) return db;
  const date = plannerValidDateKey(input.date) ? input.date : '';
  const event = {
    id: plannerMakeId('event'),
    title,
    date,
    type: String(input.type || 'Event').trim() || 'Event',
    startTime: plannerValidTime(input.startTime) ? input.startTime : null,
    endTime: plannerValidTime(input.endTime) ? input.endTime : null,
    // Step 15: exams may link to a real subject; extra fields are
    // preserved by the database snapshot clone.
    subjectId: input.subjectId || null,
    subject: String(input.subject || '').trim(),
  };
  return { ...db, events: [...(db.events || []), event] };
}

function addPlannerClass(db, input = {}) {
  const title = String(input.title || '').trim();
  if (!title) return db;
  const startTime = plannerValidTime(input.startTime) ? input.startTime : null;
  const endTime = plannerValidTime(input.endTime) ? input.endTime : null;
  const dayOfWeek = Number.isInteger(input.dayOfWeek) &&
    input.dayOfWeek >= 0 && input.dayOfWeek <= 6 ? input.dayOfWeek : null;
  const entry = {
    id: plannerMakeId('t'),
    subjectId: input.subjectId || null,
    title,
    tag: String(input.tag || 'Class').trim() || 'Class',
    dayOfWeek,
    date: plannerValidDateKey(input.date) ? input.date : null,
    startTime,
    endTime,
    time: startTime ? `${startTime}${endTime ? ` – ${endTime}` : ''}` : '',
    room: String(input.room || '').trim().slice(0, 60),
    teacher: String(input.teacher || '').trim().slice(0, 80),
    kind: input.kind === 'break' ? 'break' : 'class',
    recurrence: ['weekly', 'once', 'daily'].includes(input.recurrence) ? input.recurrence : 'weekly',
  };
  return { ...db, timetable: [...(db.timetable || []), entry] };
}

function addTimetableEntry(db, time, title, tag = 'Class') {
  if (!title.trim()) return db;
  const entry = {
    id: plannerMakeId('t'),
    subjectId: null,
    time: time.trim(),
    title: title.trim(),
    tag,
    dayOfWeek: null,
    date: null,
    startTime: null,
    endTime: null,
  };
  return { ...db, timetable: [...db.timetable, entry] };
}

// Step 29: edit in place, preserving id/done/XP/subtask state/attachment.
function updatePlannerItem(db, type, id, input = {}) {
  const title = String(input.title || '').trim();
  if (!title) return db;
  if (type === 'class') return { ...db, timetable: (db.timetable || []).map((e) => e.id !== id ? e : {
    ...e, title, subjectId: input.subjectId || null,
    tag: String(input.tag || e.tag || 'Class').trim() || 'Class',
    dayOfWeek: Number.isInteger(input.dayOfWeek) ? input.dayOfWeek : null,
    date: plannerValidDateKey(input.date) ? input.date : null,
    startTime: plannerValidTime(input.startTime) ? input.startTime : null,
    endTime: plannerValidTime(input.endTime) ? input.endTime : null,
    time: plannerValidTime(input.startTime) ? `${input.startTime}${plannerValidTime(input.endTime) ? ` – ${input.endTime}` : ''}` : '',
    room: String(input.room || '').trim().slice(0, 60),
    teacher: String(input.teacher || '').trim().slice(0, 80),
    kind: input.kind === 'break' ? 'break' : 'class',
    recurrence: ['weekly', 'once', 'daily'].includes(input.recurrence) ? input.recurrence : 'weekly',
  }) };
  if (type === 'event') return { ...db, events: (db.events || []).map((e) => e.id !== id ? e : {
    ...e, title, date: plannerValidDateKey(input.date) ? input.date : e.date,
    startTime: plannerValidTime(input.startTime) ? input.startTime : null,
    endTime: plannerValidTime(input.endTime) ? input.endTime : null,
  }) };
  return { ...db, homework: (db.homework || []).map((task) => {
    if (task.id !== id) return task;
    const oldSubs = plannerSubtasks(task);
    const titles = Array.isArray(input.subtasks) ? input.subtasks.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 50) : oldSubs.map((s) => s.title);
    const subtasks = titles.map((subTitle, i) => {
      const match = oldSubs.find((s) => s.title === subTitle) || oldSubs[i];
      return match && match.title === subTitle ? match : { id: plannerMakeId('sub'), title: subTitle, done: false, xpAwarded: false };
    });
    const dueDate = plannerValidDateKey(input.dueDate) ? input.dueDate : null;
    return { ...task, title,
      kind: PLANNER_TASK_KINDS.includes(input.kind) ? input.kind : plannerTaskKind(task),
      subjectId: input.subjectId || null,
      subject: String(input.subject || 'General').trim() || 'General',
      due: dueDate || '', dueDate,
      dueTime: plannerValidTime(input.dueTime) ? input.dueTime : null,
      priority: ['Low', 'Medium', 'High'].includes(input.priority) ? input.priority : task.priority,
      subtasks,
      recurrence: TASK_RECURRENCES.includes(input.recurrence) ? input.recurrence : (task.recurrence || 'none'),
      attachment: input.attachment !== undefined ? attachmentClean(input.attachment) : task.attachment,
    };
  }) };
}
function deletePlannerItem(db, type, id) {
  if (type === 'class') {
    return { ...db, timetable: (db.timetable || []).filter((entry) => entry.id !== id) };
  }
  if (type === 'event') {
    return { ...db, events: (db.events || []).filter((event) => event.id !== id) };
  }
  return { ...db, homework: (db.homework || []).filter((task) => task.id !== id) };
}

// Step 20 — Home/Planner organisation helpers (real records only).
// Monday-first week strip containing the selected day.
function plannerDateStrip(state, selectedKey, todayKey) {
  const mondayOffset = (plannerWeekday(selectedKey) + 6) % 7;
  const monday = plannerAddDays(selectedKey, -mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const dateKey = plannerAddDays(monday, index);
    const items = plannerDayItems(state, dateKey);
    return {
      dateKey,
      weekdayShort: PLANNER_WEEKDAYS_SHORT[plannerWeekday(dateKey)],
      day: Number(dateKey.slice(8, 10)),
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      count: items.length,
      pendingCount: items.filter((item) => !item.done).length,
    };
  });
}

function plannerWeekItems(state, selectedKey) {
  const mondayOffset = (plannerWeekday(selectedKey) + 6) % 7;
  const monday = plannerAddDays(selectedKey, -mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const dateKey = plannerAddDays(monday, index);
    return { dateKey, items: plannerDayItems(state, dateKey) };
  });
}

// Next real item: first timed item still ahead today, else the
// first item on a coming day (14-day lookahead), else null.
function plannerNextItem(state, todayKey, nowMinutes) {
  const todayItems = plannerDayItems(state, todayKey)
    .filter((item) => !item.done);
  const aheadToday = todayItems.find((item) =>
    item.startMinutes !== null && item.startMinutes >= nowMinutes);
  if (aheadToday) return { ...aheadToday, whenLabel: 'Today' };
  const untimedToday = todayItems.find((item) => item.startMinutes === null);
  for (let offset = 1; offset <= 14; offset += 1) {
    const dateKey = plannerAddDays(todayKey, offset);
    const items = plannerDayItems(state, dateKey).filter((item) => !item.done);
    if (items.length) {
      return { ...items[0], whenLabel: offset === 1 ? 'Tomorrow' : plannerFormatDate(dateKey) };
    }
  }
  return untimedToday ? { ...untimedToday, whenLabel: 'Today · any time' } : null;
}

// Home stats, each honestly defined on screen:
// current = classes/events still scheduled today;
// inProgress = pending work due today, overdue or starred;
// completed = tasks HARI actually completed today.
function homeTodayStats(state, todayKey, nowMinutes) {
  const todayItems = plannerDayItems(state, todayKey);
  const current = todayItems.filter((item) =>
    (item.type === 'class' || item.type === 'event') &&
    (item.startMinutes === null || item.startMinutes >= nowMinutes)).length;
  const inProgress = plannerTodoToday(state, todayKey).length;
  const completed = (state.homework || []).filter((task) =>
    task.done && typeof task.completedAt === 'string' &&
    task.completedAt.slice(0, 10) === todayKey).length;
  return { current, inProgress, completed };
}

// Step 24 — recurring tasks, small local attachments, homework filter.
const TASK_RECURRENCES = ['none', 'daily', 'weekly', 'monthly'];
function plannerNextRecurrence(dateKey, recurrence) {
  if (recurrence === 'daily') return plannerAddDays(dateKey, 1);
  if (recurrence === 'weekly') return plannerAddDays(dateKey, 7);
  if (recurrence === 'monthly') {
    const [y, m, d] = dateKey.split('-').map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    return `${next.getUTCFullYear()}-${plannerPad(next.getUTCMonth() + 1)}-${plannerPad(Math.min(d, lastDay))}`;
  }
  return dateKey;
}
// Attachments are tiny local files only (fits the 10k-char record
// limit): images/text/small PDF data URLs, never uploaded anywhere.
const ATTACHMENT_MAX_DATA_URL = 9500;
function attachmentClean(value) {
  if (!value || typeof value !== 'object') return null;
  const dataUrl = String(value.dataUrl || '');
  if (dataUrl.length > ATTACHMENT_MAX_DATA_URL ||
      !/^data:(image\/(png|jpeg|webp)|text\/plain|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) return null;
  return { name: String(value.name || 'attachment').slice(0, 120),
    type: String(value.type || '').slice(0, 80), dataUrl };
}
function attachmentFileError(file) {
  if (!file) return 'Choose a file first.';
  if (!['image/png', 'image/jpeg', 'image/webp', 'text/plain', 'application/pdf'].includes(file.type)) {
    return 'Only PNG/JPEG/WebP images, plain text or PDF attachments are supported.';
  }
  if (file.size > 7000) {
    return 'Attachment is too large for safe on-device storage (max about 7 KB). ' +
      'INVICTUS stores attachments inside your local backup, so only tiny files fit.';
  }
  return '';
}
function plannerFilterTasks(tasks, { search = '', priority = '', status = '', subjectId = '' } = {}) {
  const needle = String(search).trim().toLocaleLowerCase();
  return (tasks || []).filter((task) => {
    if (priority && task.priority !== priority) return false;
    if (status === 'pending' && task.done) return false;
    if (status === 'done' && !task.done) return false;
    if (subjectId && task.subjectId !== subjectId) return false;
    if (needle && ![task.title, task.subject].join(' ').toLocaleLowerCase().includes(needle)) return false;
    return true;
  });
}
