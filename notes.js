// Step 7 — Notes + local assistant entry. Pure helpers over HARI's real
// saved records only (state.notes, state.homework, state.timetable,
// state.events). The assistant here is NOT connected AI: it computes
// panels from local data and runs a small set of explicit local commands.
// It never invents answers, people, chats or schedule facts.

const NOTE_KINDS = ['note', 'daily', 'quick'];

function noteMakeId() {
  return plannerMakeId('note');
}

function noteNormalizeTags(input) {
  const raw = Array.isArray(input)
    ? input
    : String(input || '').split(/[,\n]/);
  const seen = new Set();
  const tags = [];
  for (const item of raw) {
    const tag = String(item || '').trim().replace(/^#+/, '').replace(/\s+/g, ' ');
    if (!tag) continue;
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag.slice(0, 40));
    if (tags.length >= 10) break;
  }
  return tags;
}

function noteCleanInput(input = {}) {
  const kind = NOTE_KINDS.includes(input.kind) ? input.kind : 'note';
  const date = plannerValidDateKey(input.date) ? input.date : null;
  return {
    title: String(input.title || '').trim().slice(0, 300),
    body: String(input.body || '').trim().slice(0, 9000),
    tags: noteNormalizeTags(input.tags),
    pinned: Boolean(input.pinned),
    kind,
    date: kind === 'daily' ? date : date,
    subjectId: input.subjectId || null,
    attachment: typeof attachmentClean === 'function' ? attachmentClean(input.attachment) : null,
  };
}

function addNote(db, input = {}) {
  const clean = noteCleanInput(input);
  if (!clean.title && !clean.body) return db;
  const now = new Date().toISOString();
  const note = {
    id: noteMakeId(),
    ...clean,
    title: clean.title || clean.body.split('\n')[0].slice(0, 80),
    createdAt: now,
    updatedAt: now,
  };
  return { ...db, notes: [note, ...(db.notes || [])] };
}

function updateNote(db, id, patch = {}) {
  return {
    ...db,
    notes: (db.notes || []).map((note) => {
      if (note.id !== id) return note;
      const clean = noteCleanInput({ ...note, ...patch });
      if (!clean.title && !clean.body) return note;
      return {
        ...note,
        ...clean,
        title: clean.title || clean.body.split('\n')[0].slice(0, 80),
        updatedAt: new Date().toISOString(),
      };
    }),
  };
}

function deleteNote(db, id) {
  return { ...db, notes: (db.notes || []).filter((note) => note.id !== id) };
}

function togglePinNote(db, id) {
  return {
    ...db,
    notes: (db.notes || []).map((note) => (note.id === id
      ? { ...note, pinned: !note.pinned, updatedAt: new Date().toISOString() }
      : note)),
  };
}

function noteSort(notes) {
  return [...(notes || [])].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return String(b.updatedAt || b.createdAt || '')
      .localeCompare(String(a.updatedAt || a.createdAt || '')) ||
      String(a.title || '').localeCompare(String(b.title || ''));
  });
}

function searchNotes(notes, query = '', tagFilter = '') {
  const needle = String(query || '').trim().toLocaleLowerCase();
  const tagNeedle = String(tagFilter || '').trim().toLocaleLowerCase();
  return noteSort(notes).filter((note) => {
    const tags = noteNormalizeTags(note.tags);
    if (tagNeedle && !tags.some((tag) => tag.toLocaleLowerCase() === tagNeedle)) {
      return false;
    }
    if (!needle) return true;
    const haystack = [note.title, note.body, tags.join(' '), note.date || '']
      .join('\n').toLocaleLowerCase();
    return needle.split(/\s+/).every((word) => haystack.includes(word));
  });
}

function allNoteTags(notes) {
  const counts = new Map();
  for (const note of notes || []) {
    for (const tag of noteNormalizeTags(note.tags)) {
      const key = tag.toLocaleLowerCase();
      const entry = counts.get(key) || { tag, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) =>
    b.count - a.count || a.tag.localeCompare(b.tag));
}

function dailyNoteForDate(notes, dateKey) {
  return (notes || []).find((note) =>
    note.kind === 'daily' && note.date === dateKey) || null;
}

function upsertDailyNote(db, dateKey, body, tags = []) {
  const cleanBody = String(body || '').trim();
  if (!plannerValidDateKey(dateKey) || !cleanBody) return db;
  const existing = dailyNoteForDate(db.notes, dateKey);
  const title = `Daily note · ${plannerFormatDate(dateKey)}`;
  if (existing) {
    return updateNote(db, existing.id, {
      title, body: cleanBody, kind: 'daily', date: dateKey,
      tags: noteNormalizeTags(tags).length ? tags : existing.tags,
    });
  }
  return addNote(db, {
    title, body: cleanBody, kind: 'daily', date: dateKey,
    tags: noteNormalizeTags(tags).length ? tags : ['daily'],
  });
}

function recentDailyNotes(notes, limit = 7) {
  return (notes || [])
    .filter((note) => note.kind === 'daily' && plannerValidDateKey(note.date))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

// ---- Local assistant: computed from real local records only ----

function assistantDaysBetween(fromKey, toKey) {
  const ms = plannerParseDateKey(toKey) - plannerParseDateKey(fromKey);
  return Math.round(ms / 86400000);
}

function assistantPrioritise(state, todayKey) {
  const priorityScore = { High: 30, Medium: 15, Low: 5 };
  return (state.homework || [])
    .filter((task) => !task.done)
    .map((task) => {
      const item = plannerTaskItem(task, todayKey);
      const reasons = [];
      let score = priorityScore[task.priority] ?? 15;
      if (task.priority === 'High') reasons.push('High priority');
      const dateKey = plannerTaskDateKey(task);
      if (dateKey) {
        const delta = assistantDaysBetween(todayKey, dateKey);
        if (delta < 0) {
          score += 60 + Math.min(30, -delta * 5);
          reasons.push(`Overdue by ${-delta} day${-delta === 1 ? '' : 's'}`);
        } else if (delta === 0) {
          score += 50;
          reasons.push('Due today');
        } else if (delta === 1) {
          score += 35;
          reasons.push('Due tomorrow');
        } else if (delta <= 7) {
          score += Math.max(5, 25 - delta * 3);
          reasons.push(`Due in ${delta} days`);
        } else {
          score += 2;
          reasons.push(`Due ${plannerFormatShortDate(dateKey)}`);
        }
      } else {
        reasons.push('No due date saved');
      }
      const kind = plannerTaskKind(task);
      if (kind === 'deadline') { score += 20; reasons.push('Deadline'); }
      if (task.starred) { score += 25; reasons.push('Starred by you'); }
      if (plannerValidTime(task.dueTime) && dateKey && dateKey <= todayKey) {
        score += 10;
        reasons.push(`Due at ${task.dueTime}`);
      }
      const remainingSubtasks = item.subtaskTotal - item.subtaskDone;
      if (remainingSubtasks > 0) {
        score += Math.min(10, remainingSubtasks * 2);
        reasons.push(`${remainingSubtasks} subtask${remainingSubtasks === 1 ? '' : 's'} left`);
      }
      return { item, score, reasons };
    })
    .sort((a, b) => b.score - a.score ||
      String(a.item.dateKey || '9999').localeCompare(String(b.item.dateKey || '9999')) ||
      String(a.item.title).localeCompare(String(b.item.title)));
}

function assistantPlanDay(state, todayKey, nowMinutes = null) {
  const timeline = plannerDayItems(state, todayKey);
  const todo = plannerTodoToday(state, todayKey);
  const prioritised = assistantPrioritise(state, todayKey);
  const classes = timeline.filter((item) => item.type === 'class');
  const events = timeline.filter((item) => item.type === 'event');
  const dueWork = timeline.filter((item) =>
    ['task', 'homework', 'deadline'].includes(item.type) && !item.done);
  const overdue = prioritised.filter(({ item }) =>
    item.dateKey && item.dateKey < todayKey);
  const nextTimed = nowMinutes === null ? null
    : timeline.find((item) => item.startMinutes !== null &&
        item.startMinutes >= nowMinutes && !item.done) || null;
  return {
    todayKey,
    timeline,
    todo,
    classes,
    events,
    dueWork,
    overdue,
    nextTimed,
    focus: prioritised.slice(0, 3),
    pendingCount: (state.homework || []).filter((task) => !task.done).length,
  };
}

function assistantOrganise(state, todayKey) {
  const pending = (state.homework || []).filter((task) => !task.done);
  const groups = {
    overdue: [], today: [], tomorrow: [], upcoming: [], undated: [],
  };
  for (const task of pending) {
    const item = plannerTaskItem(task, todayKey);
    if (!item.dateKey) groups.undated.push(item);
    else if (item.dateKey < todayKey) groups.overdue.push(item);
    else if (item.dateKey === todayKey) groups.today.push(item);
    else if (item.dateKey === plannerAddDays(todayKey, 1)) groups.tomorrow.push(item);
    else groups.upcoming.push(item);
  }
  const bySubject = new Map();
  for (const task of pending) {
    const subject = task.subject || 'General';
    bySubject.set(subject, (bySubject.get(subject) || 0) + 1);
  }
  return {
    groups,
    pendingCount: pending.length,
    doneCount: (state.homework || []).filter((task) => task.done).length,
    starredCount: pending.filter((task) => task.starred).length,
    bySubject: [...bySubject.entries()]
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject)),
    upcomingEvents: plannerUpcomingEvents(state, todayKey, 5),
    classesToday: plannerDayItems(state, todayKey)
      .filter((item) => item.type === 'class'),
  };
}

// Explicit local commands only. Anything else is honestly reported as
// not understood — never answered with invented AI text.
function assistantParseCommand(text, todayKey) {
  const raw = String(text || '').trim();
  const lower = raw.toLocaleLowerCase();
  if (!raw) return { action: 'empty' };
  if (['help', 'commands', 'what can you do', 'what can you do?'].includes(lower)) {
    return { action: 'help' };
  }
  if (['show today', 'today', 'my day', 'show my day'].includes(lower)) {
    return { action: 'show-today' };
  }
  if (['plan my day', 'plan day', 'plan today'].includes(lower)) {
    return { action: 'plan' };
  }
  if (['organise tasks', 'organize tasks', 'organise', 'organize',
    'organise my tasks', 'organize my tasks'].includes(lower)) {
    return { action: 'organise' };
  }
  if (['prioritise', 'prioritize', 'prioritise tasks', 'prioritize tasks',
    'what first', 'what should i do first'].includes(lower)) {
    return { action: 'prioritise' };
  }
  const searchMatch = raw.match(/^search notes?\s+(.+)$/i);
  if (searchMatch) return { action: 'search-notes', query: searchMatch[1].trim() };

  const noteMatch = raw.match(/^(?:add note|quick note|new note|note)\s*[:\-]?\s+(.+)$/is);
  if (noteMatch) return { action: 'add-note', text: noteMatch[1].trim() };

  const taskMatch = raw.match(
    /^(?:add task|new task|task|add homework|homework|add deadline|deadline)\s*[:\-]?\s+(.+)$/is);
  if (taskMatch) {
    const kind = /homework/i.test(raw) ? 'homework'
      : /deadline/i.test(raw) ? 'deadline' : 'task';
    let title = taskMatch[1].trim();
    let dueDate = todayKey;
    const dueMatch = title.match(/\s+(today|tomorrow)$/i);
    if (dueMatch) {
      dueDate = dueMatch[1].toLocaleLowerCase() === 'tomorrow'
        ? plannerAddDays(todayKey, 1) : todayKey;
      title = title.slice(0, dueMatch.index).trim();
    }
    if (!title) return { action: 'unknown', text: raw };
    return { action: 'add-task', kind, title, dueDate };
  }
  return { action: 'unknown', text: raw };
}

const ASSISTANT_HELP_TEXT =
  'Local commands only (no connected AI): "add task Revise maths tomorrow", ' +
  '"add homework Physics worksheet", "add note Idea for project", ' +
  '"show today", "plan my day", "organise tasks", "prioritise", ' +
  '"search notes physics", "help".';

// Step 24 — safe rich text: escape FIRST, then apply a tiny
// markdown-lite (**bold**, *italic*, `code`, # heading, - list).
// Raw HTML in a note can never become markup.
function noteEscapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function noteRichHtml(body) {
  const lines = String(body || '').split('\n');
  const out = []; let inList = false;
  const inline = (text) => noteEscapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      if (!inList) { out.push('<ul class="note-rich-list">'); inList = true; }
      out.push(`<li>${inline(trimmed.slice(2))}</li>`);
      continue;
    }
    if (inList) { out.push('</ul>'); inList = false; }
    if (!trimmed) continue;
    if (trimmed.startsWith('## ')) out.push(`<h4>${inline(trimmed.slice(3))}</h4>`);
    else if (trimmed.startsWith('# ')) out.push(`<h3>${inline(trimmed.slice(2))}</h3>`);
    else out.push(`<p>${inline(trimmed)}</p>`);
  }
  if (inList) out.push('</ul>');
  return out.join('');
}
