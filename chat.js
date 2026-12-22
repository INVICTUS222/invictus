// Step 14 — Chat + voice design polish. Pure helpers over HARI's real
// saved records only. There are no other people, no trending list and no
// connected AI here: the "chat" is a session thread of explicit local
// commands (see notes.js) and every list below is computed from
// state.notes / state.homework / state.subjects / state.focusSessions.
// Voice uses the browser's Web Speech API only when it really exists;
// INVICTUS never records, stores or uploads audio itself.

function chatKindLabel(kind) {
  return { task: 'Task', homework: 'Homework', deadline: 'Deadline' }[kind] || 'Task';
}

function chatInitials(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'IN';
  return words.slice(0, 2).map((word) => word[0].toLocaleUpperCase()).join('');
}

// "Top" strip adapted from chat-app story rows, but only real things:
// pinned notes first, then starred pending tasks, then subjects that
// still have pending work. Nothing is invented to fill the row.
function chatTopItems(state, todayKey, limit = 10) {
  const items = [];
  for (const note of noteSort(state.notes || [])) {
    if (!note.pinned) continue;
    items.push({
      kind: 'note', id: note.id, title: note.title || 'Untitled note',
      meta: 'Pinned note', initials: chatInitials(note.title),
    });
  }
  for (const task of state.homework || []) {
    if (!task.starred || task.done) continue;
    items.push({
      kind: 'task', id: task.id, title: task.title,
      meta: `Starred · ${plannerDueLabel(task, todayKey)}`,
      initials: chatInitials(task.title),
    });
  }
  const pendingBySubject = new Map();
  for (const task of state.homework || []) {
    if (task.done) continue;
    const name = task.subject || 'General';
    pendingBySubject.set(name, (pendingBySubject.get(name) || 0) + 1);
  }
  for (const subject of state.subjects || []) {
    const pending = pendingBySubject.get(subject.name) || 0;
    if (!pending) continue;
    items.push({
      kind: 'subject', id: subject.id, title: subject.name,
      meta: `${pending} pending`, initials: chatInitials(subject.name),
    });
  }
  return items.slice(0, limit);
}

// One search box over real notes, tasks and subjects. Every word must
// match, exactly like note search. Empty query returns no results (the
// UI shows the honest hint instead of a fake "trending" list).
function chatSearchAll(state, query, todayKey, limit = 12) {
  const needle = String(query || '').trim().toLocaleLowerCase();
  if (!needle) return [];
  const words = needle.split(/\s+/);
  const matches = (haystack) => words.every((word) =>
    haystack.toLocaleLowerCase().includes(word));
  const results = [];
  for (const note of searchNotes(state.notes || [], query, '')) {
    results.push({
      kind: 'note', id: note.id, title: note.title || 'Untitled note',
      meta: note.pinned ? 'Pinned note' : 'Note',
    });
  }
  for (const task of state.homework || []) {
    if (!matches([task.title, task.subject || '', plannerTaskKind(task)].join(' '))) continue;
    results.push({
      kind: 'task', id: task.id, title: task.title,
      meta: `${chatKindLabel(plannerTaskKind(task))} · ${task.subject || 'General'} · ` +
        (task.done ? 'Done' : plannerDueLabel(task, todayKey)),
    });
  }
  for (const subject of state.subjects || []) {
    if (!matches(subject.name || '')) continue;
    const pending = (state.homework || [])
      .filter((task) => !task.done && (task.subject === subject.name ||
        task.subjectId === subject.id)).length;
    results.push({
      kind: 'subject', id: subject.id, title: subject.name,
      meta: `Subject · ${pending} pending task${pending === 1 ? '' : 's'}`,
    });
  }
  return results.slice(0, limit);
}

// Recent local activity from real timestamps only. Records without a
// usable timestamp are left out rather than given a guessed time.
function chatRecentActivity(state, limit = 6) {
  const entries = [];
  const stamp = (value) => (typeof value === 'string' &&
    !Number.isNaN(Date.parse(value)) ? value : null);
  for (const note of state.notes || []) {
    const at = stamp(note.updatedAt) || stamp(note.createdAt);
    if (at) entries.push({ kind: 'note', id: note.id, at,
      label: `Note: ${note.title || 'Untitled note'}` });
  }
  for (const task of state.homework || []) {
    const at = stamp(task.completedAt);
    if (task.done && at) entries.push({ kind: 'task', id: task.id, at,
      label: `Completed: ${task.title}` });
  }
  for (const session of state.focusSessions || []) {
    const at = stamp(session.endedAt) || stamp(session.startedAt);
    if (at) entries.push({ kind: 'focus', id: session.id, at,
      label: `Focus session${session.label ? `: ${session.label}` : ''}` });
  }
  return entries
    .sort((a, b) => b.at.localeCompare(a.at) || a.label.localeCompare(b.label))
    .slice(0, limit);
}

function chatGreeting(state, todayKey) {
  const plan = assistantPlanDay(state, todayKey);
  const parts = [
    `Hi — I'm your local INVICTUS assistant. No AI service is connected; ` +
    'I run simple commands on this phone using your saved data.',
  ];
  if (plan.pendingCount) {
    parts.push(`You have ${plan.pendingCount} pending item` +
      `${plan.pendingCount === 1 ? '' : 's'}` +
      (plan.overdue.length ? `, ${plan.overdue.length} overdue` : '') +
      (plan.focus.length ? `. Start with “${plan.focus[0].item.title}”.` : '.'));
  } else {
    parts.push('Nothing is pending right now. Try “add task …” or “quick note …”.');
  }
  return parts.join(' ');
}

// ---- Voice (Web Speech API, feature-detected, text always available) ----

function chatVoiceConstructor(win) {
  if (!win) return null;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function chatVoiceSupported(win) {
  return Boolean(chatVoiceConstructor(win));
}

// Honest, specific messages for the real error codes the API reports.
// Unknown codes are shown as-is instead of being dressed up.
function chatVoiceErrorMessage(code) {
  const messages = {
    'not-allowed': 'Microphone permission was blocked. Allow microphone access for this site in your browser settings, or just type your command below.',
    'service-not-allowed': 'Speech recognition is not allowed in this browser right now. Typing works as normal.',
    'no-speech': 'No speech was heard. Tap the orb and try again, or type instead.',
    'audio-capture': 'No microphone was found on this device. Typing works as normal.',
    network: 'The browser speech service could not be reached (it may need internet). Typing works offline.',
    aborted: 'Listening stopped. Nothing was saved.',
    'language-not-supported': 'Speech recognition does not support this language in your browser. Typing works as normal.',
  };
  return messages[code] ||
    `Voice input stopped (${String(code || 'unknown error')}). Typing works as normal.`;
}

// Pull the transcript out of a recognition result event without assuming
// its exact shape. Returns { finalText, interimText } from the browser's
// own transcription — INVICTUS never invents words it did not receive.
function chatVoiceTranscript(event) {
  let finalText = '';
  let interimText = '';
  const results = event?.results || [];
  for (let i = event?.resultIndex || 0; i < results.length; i += 1) {
    const result = results[i];
    const text = result?.[0]?.transcript || '';
    if (result?.isFinal) finalText += text;
    else interimText += text;
  }
  return { finalText: finalText.trim(), interimText: interimText.trim() };
}
