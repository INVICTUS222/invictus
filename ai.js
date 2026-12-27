// Step 17 — INVICTUS AI card + features (pure local logic).
// IMPORTANT HONESTY RULE: no cloud AI service is connected, no paid
// API is used and no secret/key exists. Every feature below is a
// LOCAL generator/calculator over HARI's own saved subjects, marks,
// chapters, notes, tasks, timetable and exams — labelled as such in
// the UI. Explain Topic / Doubt Solver never invent an answer: they
// build a structured study template, surface related saved material,
// and can save the question to Notes for a future AI service.

const AI_FEATURES = [
  { id: 'study-assistant', label: 'AI Study Assistant', mode: 'local' },
  { id: 'explain-topic', label: 'Explain Any Topic', mode: 'template' },
  { id: 'notes-generator', label: 'AI Notes Generator', mode: 'local' },
  { id: 'quiz-generator', label: 'AI Quiz Generator', mode: 'local' },
  { id: 'homework-helper', label: 'AI Homework Helper', mode: 'local' },
  { id: 'study-planner', label: 'AI Study Planner', mode: 'local' },
  { id: 'exam-preparation', label: 'AI Exam Preparation', mode: 'local' },
  { id: 'performance-analysis', label: 'AI Performance Analysis', mode: 'local' },
  { id: 'weak-subject-detector', label: 'AI Weak Subject Detector', mode: 'local' },
  { id: 'flashcards', label: 'AI Flashcards', mode: 'local' },
  { id: 'doubt-solver', label: 'AI Doubt Solver', mode: 'template' },
  { id: 'revision-assistant', label: 'AI Revision Assistant', mode: 'local' },
  // Step 31 intelligence modules (local, authorised data only)
  { id: 'morning-briefing', label: 'Morning Briefing', mode: 'local' },
  { id: 'daily-planner', label: 'AI Daily Planner', mode: 'local' },
  { id: 'smart-reminders', label: 'Smart Reminders', mode: 'local' },
  { id: 'smart-rescheduler', label: 'Smart Rescheduler', mode: 'local' },
  { id: 'life-coach', label: 'AI Life Coach', mode: 'local' },
  { id: 'goal-coach', label: 'Goal Coach', mode: 'local' },
  { id: 'focus-mode', label: 'Focus Mode', mode: 'local' },
  { id: 'ai-insights', label: 'AI Insights', mode: 'local' },
  { id: 'ai-memory', label: 'AI Smart Memory', mode: 'local' },
  { id: 'weekly-review', label: 'Weekly Review', mode: 'local' },
];

const AI_NOT_CONNECTED_TEXT =
  'AI not connected yet — this runs as a local generator on this phone from your own saved data. No cloud AI, no paid API, nothing leaves your device.';

function aiFeatureById(id) {
  return AI_FEATURES.find((feature) => feature.id === id) || null;
}

function aiSubjectStats(state) {
  const pending = (state?.homework || []).filter((task) => !task.done);
  return (state?.subjects || []).filter((s) => !s.archived).map((subject) => {
    const marks = subject.marks || [];
    const chapters = subject.chapters || [];
    const subjectPending = pending.filter((task) =>
      task.subjectId === subject.id || task.subject === subject.name);
    return {
      id: subject.id,
      name: subject.name,
      marksCount: marks.length,
      averagePct: marks.length ? calcSubjectAverage(subject) : null,
      attendancePct: subject.total
        ? Number(((subject.attended / subject.total) * 100).toFixed(1)) : null,
      attended: subject.attended || 0,
      totalClasses: subject.total || 0,
      chaptersTotal: chapters.length,
      chaptersDone: chapters.filter((chapter) => chapter.done).length,
      chaptersLeft: chapters.filter((chapter) => !chapter.done).length,
      toughChapters: chapters.filter((chapter) => chapter.tough && !chapter.done)
        .map((chapter) => chapter.title),
      pendingWork: subjectPending.length,
      notesCount: (state?.notes || []).filter((note) =>
        note.subjectId === subject.id).length,
    };
  });
}

// Weak = lowest real average first, with the exact reasons shown.
// Subjects with no marks are "no data yet", never scored as weak.
function aiWeakSubjects(state) {
  const stats = aiSubjectStats(state);
  const graded = stats.filter((row) => row.averagePct !== null)
    .sort((a, b) => a.averagePct - b.averagePct || a.name.localeCompare(b.name));
  const overall = graded.length
    ? Number((graded.reduce((sum, row) => sum + row.averagePct, 0) /
        graded.length).toFixed(1)) : null;
  return {
    overallPct: overall,
    weakest: graded.map((row) => ({
      ...row,
      gapToOverall: overall === null ? null
        : Number((overall - row.averagePct).toFixed(1)),
      reasons: [
        `${row.averagePct}% average from ${row.marksCount} saved mark${row.marksCount === 1 ? '' : 's'}`,
        overall !== null && row.averagePct < overall
          ? `${Number((overall - row.averagePct).toFixed(1))} points below your ${overall}% overall` : '',
        row.chaptersLeft ? `${row.chaptersLeft} chapter${row.chaptersLeft === 1 ? '' : 's'} not completed` : '',
        row.toughChapters.length ? `Tough: ${row.toughChapters.join(', ')}` : '',
        row.pendingWork ? `${row.pendingWork} pending task${row.pendingWork === 1 ? '' : 's'}` : '',
        row.attendancePct !== null && Number(state?.preferences?.attendanceThresholdPct) > 0 && row.attendancePct < Number(state.preferences.attendanceThresholdPct)
          ? `Attendance ${row.attendancePct}% (${row.attended}/${row.totalClasses})` : '',
      ].filter(Boolean),
    })),
    noData: stats.filter((row) => row.averagePct === null),
  };
}

function aiPerformance(state, todayKey) {
  const stats = aiSubjectStats(state);
  const graded = stats.filter((row) => row.averagePct !== null);
  const tasks = state?.homework || [];
  const done = tasks.filter((task) => task.done).length;
  const overdue = tasks.filter((task) => !task.done &&
    plannerTaskDateKey(task) && plannerTaskDateKey(task) < todayKey).length;
  const attended = stats.reduce((sum, row) => sum + row.attended, 0);
  const totalClasses = stats.reduce((sum, row) => sum + row.totalClasses, 0);
  const chaptersTotal = stats.reduce((sum, row) => sum + row.chaptersTotal, 0);
  const chaptersDone = stats.reduce((sum, row) => sum + row.chaptersDone, 0);
  const sorted = [...graded].sort((a, b) => b.averagePct - a.averagePct);
  return {
    overallPct: graded.length ? calcOverallPercentage(state.subjects) : null,
    targetPct: Number(state?.profile?.targetPercentage) > 0
      ? Number(state.profile.targetPercentage) : null,
    strongest: sorted[0] || null,
    weakest: sorted[sorted.length - 1] || null,
    subjects: stats,
    attendancePct: totalClasses
      ? Number(((attended / totalClasses) * 100).toFixed(1)) : null,
    attended, totalClasses,
    tasksTotal: tasks.length, tasksDone: done,
    tasksPending: tasks.length - done, overdue,
    completionPct: tasks.length ? Math.round((done / tasks.length) * 100) : null,
    chaptersTotal, chaptersDone,
    syllabusPct: chaptersTotal ? Math.round((chaptersDone / chaptersTotal) * 100) : null,
    upcomingExams: typeof menuUpcomingExams === 'function'
      ? menuUpcomingExams(state, todayKey).length : 0,
    notesCount: (state?.notes || []).length,
    insights: aiPerformanceInsights(state, todayKey, {
      graded, sorted, overdue, done, tasks,
    }),
  };
}

function aiPerformanceInsights(state, todayKey, ctx) {
  const insights = [];
  if (!ctx.graded.length) {
    insights.push('No marks saved yet — add marks in Study and this analysis will use your real scores.');
  } else {
    const weakest = ctx.sorted[ctx.sorted.length - 1];
    const strongest = ctx.sorted[0];
    if (strongest && weakest && strongest.id !== weakest.id) {
      insights.push(`${strongest.name} is strongest at ${strongest.averagePct}%; ${weakest.name} needs most attention at ${weakest.averagePct}%.`);
    }
    const target = Number(state?.profile?.targetPercentage);
    const overall = calcOverallPercentage(state.subjects);
    if (target > 0) {
      insights.push(overall >= target
        ? `Overall ${overall}% is at or above your saved ${target}% target.`
        : `Overall ${overall}% is ${Number((target - overall).toFixed(1))} points below your saved ${target}% target.`);
    }
  }
  if (ctx.overdue) insights.push(`${ctx.overdue} item${ctx.overdue === 1 ? ' is' : 's are'} overdue — clear ${ctx.overdue === 1 ? 'it' : 'them'} before starting new work.`);
  if (ctx.tasks.length) insights.push(`${ctx.done}/${ctx.tasks.length} saved tasks/homework are done.`);
  const exams = typeof menuUpcomingExams === 'function'
    ? menuUpcomingExams(state, todayKey) : [];
  if (exams.length && exams[0].dateKey) {
    const days = assistantDaysBetween(todayKey, exams[0].dateKey);
    insights.push(`Next exam: ${exams[0].title} in ${days} day${days === 1 ? '' : 's'} (${plannerFormatShortDate(exams[0].dateKey)}).`);
  }
  return insights;
}

// A realistic local study plan: due work first, then weakest-subject
// chapters, then exam subjects. 25-minute focus blocks, each with
// the real reason it is in the plan.
function aiStudyPlan(state, todayKey) {
  const sessions = [];
  assistantPrioritise(state, todayKey).slice(0, 3).forEach(({ item, reasons }) => {
    sessions.push({
      title: item.title, minutes: 25, kind: 'Due work',
      reason: reasons.join(', ') || item.dueLabel,
    });
  });
  const weak = aiWeakSubjects(state).weakest;
  weak.slice(0, 3).forEach((row) => {
    const subject = (state.subjects || []).find((item) => item.id === row.id);
    const nextChapter = (subject?.chapters || []).find((chapter) => !chapter.done);
    sessions.push({
      title: nextChapter
        ? `${row.name}: ${nextChapter.title}` : `${row.name}: revise saved notes & marks`,
      minutes: 25, kind: 'Weak subject',
      reason: row.reasons[0] || `${row.averagePct}% average`,
    });
  });
  const exams = typeof menuUpcomingExams === 'function'
    ? menuUpcomingExams(state, todayKey).filter((exam) => exam.dateKey) : [];
  exams.slice(0, 2).forEach((exam) => {
    if (sessions.some((session) => session.title.includes(exam.title))) return;
    sessions.push({
      title: `Exam prep: ${exam.title}`, minutes: 25, kind: 'Exam',
      reason: `${assistantDaysBetween(todayKey, exam.dateKey)} days left · ${plannerFormatShortDate(exam.dateKey)}`,
    });
  });
  return {
    dateKey: todayKey,
    sessions: sessions.slice(0, 6),
    totalMinutes: sessions.slice(0, 6)
      .reduce((sum, session) => sum + session.minutes, 0),
  };
}

function aiStudyPlanText(plan) {
  const lines = [`INVICTUS local study plan — ${plan.dateKey}`,
    'Generated on this phone from your saved data (AI not connected).', ''];
  if (!plan.sessions.length) lines.push('Nothing to plan yet — add subjects, chapters or tasks first.');
  plan.sessions.forEach((session, index) => {
    lines.push(`${index + 1}. [${session.minutes} min · ${session.kind}] ${session.title}`);
    lines.push(`   Why: ${session.reason}`);
  });
  return lines.join('\n');
}

// Revision spread over the next 7 days from incomplete/tough
// chapters and weak subjects. Dates are real calendar dates.
function aiRevisionSchedule(state, todayKey) {
  const items = [];
  aiWeakSubjects(state).weakest.forEach((row) => {
    const subject = (state.subjects || []).find((item) => item.id === row.id);
    (subject?.chapters || []).filter((chapter) => !chapter.done)
      .forEach((chapter) => items.push({
        title: `${row.name}: ${chapter.title}`,
        reason: chapter.tough ? 'Marked tough by you' : `${row.name} average ${row.averagePct}%`,
        tough: Boolean(chapter.tough),
      }));
    if (!row.chaptersTotal) items.push({
      title: `${row.name}: revise notes and past marks`,
      reason: `${row.name} average ${row.averagePct}% · no chapters saved`,
      tough: false,
    });
  });
  items.sort((a, b) => Number(b.tough) - Number(a.tough) ||
    a.title.localeCompare(b.title));
  return items.slice(0, 14).map((item, index) => ({
    ...item,
    dateKey: plannerAddDays(todayKey, Math.floor(index / 2)),
    minutes: 25,
  }));
}

function aiExamPrep(state, todayKey) {
  const exams = typeof menuUpcomingExams === 'function'
    ? menuUpcomingExams(state, todayKey) : [];
  const stats = aiSubjectStats(state);
  return exams.map((exam) => {
    const row = stats.find((item) => item.name === exam.subject) || null;
    const daysLeft = exam.dateKey
      ? assistantDaysBetween(todayKey, exam.dateKey) : null;
    return {
      ...exam,
      daysLeft,
      subjectStats: row,
      checklist: [
        row && row.chaptersLeft
          ? `Finish/revise ${row.chaptersLeft} remaining ${row.name} chapter${row.chaptersLeft === 1 ? '' : 's'}`
          : 'Revise your saved notes for this exam',
        row && row.averagePct !== null
          ? `Current ${row.name} average is ${row.averagePct}% — practise the weakest topics first`
          : 'Add past marks so INVICTUS can show your current level',
        row && row.pendingWork
          ? `Clear ${row.pendingWork} pending ${row.name} task${row.pendingWork === 1 ? '' : 's'}`
          : 'No pending subject tasks blocking revision',
        'Make flashcards from your notes (AI Flashcards)',
        'Do one timed practice set, then check mistakes the same day',
        daysLeft !== null && daysLeft <= 1
          ? 'Last day: light revision, pack what you need, sleep early'
          : 'Keep the last day for light revision only',
      ],
    };
  });
}

// Flashcards from HARI's own material only:
// 1) note lines like "Term: definition" or "Term - definition"
// 2) chapter titles (front = chapter, back = subject + status prompt)
// 3) subject notes. Nothing is invented.
function aiFlashcards(state, limit = 30) {
  const cards = [];
  const seen = new Set();
  const push = (front, back, source) => {
    const key = front.toLocaleLowerCase();
    if (!front || !back || seen.has(key) || cards.length >= limit) return;
    seen.add(key);
    cards.push({ front, back, source });
  };
  (state?.notes || []).forEach((note) => {
    String(note.body || '').split('\n').forEach((line) => {
      const match = line.trim().match(/^([^:\-]{2,80})\s*[:\-–]\s*(.{4,300})$/);
      if (match) push(match[1].trim(), match[2].trim(),
        `Your note: ${note.title || 'Untitled note'}`);
    });
  });
  (state?.subjects || []).forEach((subject) => {
    (subject.chapters || []).forEach((chapter) => {
      push(`Explain: ${chapter.title}`,
        `${subject.name} chapter${chapter.done ? ' (completed)' : ' (not completed yet)'}${chapter.tough ? ' · marked tough' : ''}. Say the key points out loud, then check your notes.`,
        `${subject.name} chapters`);
    });
    if (subject.note && subject.note.trim()) {
      push(`${subject.name}: your subject note`, subject.note.trim(),
        `${subject.name} subject note`);
    }
  });
  return cards;
}

function aiHash(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// Quiz from the same local flashcards. Multiple choice only when
// there are enough real answers to use as options; otherwise honest
// short-answer questions. Answer order is deterministic per question.
function aiQuiz(state, limit = 10) {
  const cards = aiFlashcards(state, 60);
  return cards.slice(0, limit).map((card, index) => {
    const others = cards.filter((other) => other.back !== card.back);
    if (others.length < 3) {
      return { ...card, kind: 'short-answer', options: [], answerIndex: -1 };
    }
    const start = aiHash(card.front) % others.length;
    const distractors = [0, 1, 2].map((offset) =>
      others[(start + offset * 7) % others.length].back);
    const options = [...new Set([card.back, ...distractors])].slice(0, 4);
    const shift = aiHash(`${card.front}:${index}`) % options.length;
    const rotated = options.slice(shift).concat(options.slice(0, shift));
    return {
      ...card, kind: 'multiple-choice',
      options: rotated, answerIndex: rotated.indexOf(card.back),
    };
  });
}

function aiNotesOrganiser(state) {
  const notes = state?.notes || [];
  const subjects = state?.subjects || [];
  const bySubject = subjects.map((subject) => ({
    subject: subject.name,
    count: notes.filter((note) => note.subjectId === subject.id).length,
  })).filter((row) => row.count > 0);
  const untagged = notes.filter((note) =>
    !(note.tags || []).length && !note.subjectId);
  const suggestions = untagged.map((note) => {
    const text = `${note.title} ${note.body}`.toLocaleLowerCase();
    const match = subjects.find((subject) =>
      text.includes(subject.name.toLocaleLowerCase()));
    return {
      id: note.id, title: note.title || 'Untitled note',
      suggestedSubject: match ? match.name : '',
      suggestedTag: match ? match.name.toLocaleLowerCase() : 'review',
    };
  });
  return {
    total: notes.length,
    pinned: notes.filter((note) => note.pinned).length,
    daily: notes.filter((note) => note.kind === 'daily').length,
    tags: typeof allNoteTags === 'function' ? allNoteTags(notes) : [],
    bySubject,
    unlinked: notes.filter((note) => !note.subjectId).length,
    suggestions,
  };
}

function aiNotesIndexText(state, todayKey) {
  const organised = aiNotesOrganiser(state);
  const lines = [`INVICTUS notes index — ${todayKey}`,
    'Organised locally from your saved notes (AI not connected).', '',
    `${organised.total} notes · ${organised.pinned} pinned · ${organised.daily} daily · ${organised.unlinked} without a subject`, ''];
  organised.bySubject.forEach((row) =>
    lines.push(`- ${row.subject}: ${row.count} note${row.count === 1 ? '' : 's'}`));
  if (organised.tags.length) {
    lines.push('', `Tags: ${organised.tags.map((tag) => `#${tag.tag} (${tag.count})`).join(' · ')}`);
  }
  if (organised.suggestions.length) {
    lines.push('', 'Suggested links for unlinked notes:');
    organised.suggestions.forEach((item) =>
      lines.push(`- ${item.title} → ${item.suggestedSubject || 'add a subject'} / #${item.suggestedTag}`));
  }
  return lines.join('\n');
}

// Homework helper = prioritise + break down. It never writes the
// homework answers for HARI.
function aiHomeworkHelper(state, todayKey) {
  return assistantPrioritise(state, todayKey)
    .filter(({ item }) => ['homework', 'deadline', 'task'].includes(item.type))
    .slice(0, 8)
    .map(({ item, reasons }) => ({
      item, reasons,
      steps: [
        'Read the question/task once fully before starting',
        item.subtaskTotal
          ? `Finish subtasks (${item.subtaskDone}/${item.subtaskTotal} done)`
          : 'Split it into 2–3 small parts in Planner subtasks',
        'Attempt it yourself first; note the exact step where you get stuck',
        'Check against your notes/textbook, then mark Done',
      ],
    }));
}

function aiRelatedMaterial(state, query) {
  const needle = String(query || '').trim().toLocaleLowerCase();
  if (!needle) return { notes: [], subjects: [] };
  const words = needle.split(/\s+/).filter((word) => word.length > 2);
  const matches = (text) => words.some((word) =>
    String(text || '').toLocaleLowerCase().includes(word));
  return {
    notes: (state?.notes || [])
      .filter((note) => matches(`${note.title} ${note.body} ${(note.tags || []).join(' ')}`))
      .slice(0, 5)
      .map((note) => ({ id: note.id, title: note.title || 'Untitled note' })),
    subjects: (state?.subjects || [])
      .filter((subject) => matches(subject.name) ||
        (subject.chapters || []).some((chapter) => matches(chapter.title)))
      .slice(0, 5)
      .map((subject) => ({
        id: subject.id, name: subject.name,
        chapters: (subject.chapters || [])
          .filter((chapter) => matches(chapter.title))
          .map((chapter) => chapter.title),
      })),
  };
}

// Structured study template — deliberately NOT a fake explanation.
function aiExplainTemplate(state, topic) {
  const clean = String(topic || '').trim().slice(0, 200);
  const related = aiRelatedMaterial(state, clean);
  return {
    topic: clean,
    connected: false,
    related,
    sections: [
      { title: '1. What is it?', prompt: `Write the definition of “${clean || 'this topic'}” in your own words from your textbook/class notes.` },
      { title: '2. Key points', prompt: 'List 3–5 main points, formulas or dates. One line each.' },
      { title: '3. Example', prompt: 'Write one worked example. If it is numerical, show every step.' },
      { title: '4. Common mistakes', prompt: 'Note where students usually lose marks in this topic.' },
      { title: '5. Test yourself', prompt: 'Close the book and explain it out loud for 2 minutes. Note what you forgot.' },
    ],
  };
}

function aiExplainNoteText(template) {
  const lines = [`Explain: ${template.topic || 'Topic'}`,
    'Study template created locally (AI not connected — fill from your textbook/class notes).', ''];
  template.sections.forEach((section) => {
    lines.push(section.title, section.prompt, '');
  });
  if (template.related.notes.length) {
    lines.push(`Related saved notes: ${template.related.notes.map((note) => note.title).join(', ')}`);
  }
  return lines.join('\n');
}

function aiDoubtTemplate(state, question) {
  const clean = String(question || '').trim().slice(0, 500);
  return {
    question: clean,
    connected: false,
    related: aiRelatedMaterial(state, clean),
    steps: [
      'Write what the question is really asking, in one line',
      'List what is given and what you must find/prove',
      'Try the first step yourself and mark the exact line where you get stuck',
      'Check your related saved notes below before asking anyone',
      'Save this doubt, then ask your teacher/friend — or a future connected AI — with your attempt attached',
    ],
  };
}

function aiDoubtNoteText(template) {
  const lines = [`Doubt: ${template.question || 'My question'}`,
    'Saved locally (AI not connected — no answer was invented).', '',
    'My attempt / where I got stuck:', '', 'Steps to work through:'];
  template.steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  if (template.related.notes.length) {
    lines.push('', `Related saved notes: ${template.related.notes.map((note) => note.title).join(', ')}`);
  }
  return lines.join('\n');
}

// Study Assistant overview: the one-screen local summary behind the card.
function aiStudyAssistant(state, todayKey) {
  const performance = aiPerformance(state, todayKey);
  const plan = aiStudyPlan(state, todayKey);
  const weak = aiWeakSubjects(state);
  return {
    performance, plan,
    weakest: weak.weakest[0] || null,
    nextActions: [
      ...plan.sessions.slice(0, 3).map((session) =>
        `${session.title} (${session.minutes} min)`),
      performance.overdue
        ? `Clear ${performance.overdue} overdue item${performance.overdue === 1 ? '' : 's'}` : '',
      weak.noData.length
        ? `Add marks for ${weak.noData.map((row) => row.name).join(', ')} so progress can be tracked` : '',
    ].filter(Boolean).slice(0, 5),
  };
}

// ---- Step 21: share toggles, scoped data, conversation history ----
// Toggles control which of HARI's saved data the LOCAL generators may
// read. Nothing leaves the device either way; turning a category off
// removes it from every generator input (verified in tests).
const AI_SHARE_KEYS = ['subjects', 'marks', 'attendance', 'tasks', 'notes', 'habits', 'goals', 'focus'];
const AI_SHARE_LABELS = {
  subjects: 'Subjects & chapters',
  marks: 'Marks',
  attendance: 'Attendance',
  tasks: 'Tasks & homework',
  notes: 'Notes',
  habits: 'Habits',
  goals: 'Goals',
  focus: 'Focus sessions',
};
const AI_DEPENDENCY_TEXT =
  'Dependency for real cloud AI: an approved AI provider account/API ' +
  'key (or a server proxy that keeps the key secret) plus your ' +
  'explicit consent to send chosen data. None is connected, no key ' +
  'is stored, and INVICTUS will not invent cloud answers.';

function aiShareNormalize(value) {
  const source = value && typeof value === 'object' ? value : {};
  // Step 32: every category defaults OFF; only an explicit saved
  // true (HARI's toggle) enables it.
  return Object.fromEntries(AI_SHARE_KEYS.map((key) =>
    [key, source[key] === true]));
}

function aiScopedState(state) {
  const share = aiShareNormalize(state?.preferences?.aiShare);
  const subjects = !share.subjects ? [] : (state?.subjects || []).map((subject) => ({
    ...subject,
    marks: share.marks ? (subject.marks || []) : [],
    attended: share.attendance ? subject.attended : 0,
    total: share.attendance ? subject.total : 0,
  }));
  // Step 27: allowlist only — goals, habits, expenses, notifications
  // and the rest of the profile never enter AI generators.
  return {
    profile: {
      name: state?.profile?.name || '',
      targetPercentage: state?.profile?.targetPercentage || 0,
    },
    preferences: {
      aiShare: share,
      gradingBands: state?.preferences?.gradingBands || '',
    },
    subjects,
    homework: share.tasks ? (state?.homework || []) : [],
    events: share.tasks ? (state?.events || []) : [],
    timetable: share.tasks ? (state?.timetable || []) : [],
    notes: share.notes ? (state?.notes || []) : [],
    attendanceRecords: share.attendance ? (state?.attendanceRecords || []) : [],
    habits: share.habits ? (state?.habits || []) : [],
    goals: share.goals ? (state?.goals || []) : [],
    focusSessions: share.focus ? (state?.focusSessions || []) : [],
    aiMemory: aiMemoryNormalize(state?.preferences?.aiMemory),
  };
}

const AI_HISTORY_MAX = 30;
const AI_HISTORY_TEXT_MAX = 400;

function aiHistoryNormalize(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' &&
      ['user', 'assistant'].includes(entry.role) &&
      typeof entry.text === 'string' && entry.text.trim())
    .map((entry) => ({
      id: typeof entry.id === 'string' && entry.id ? entry.id.slice(0, 100) : '',
      at: typeof entry.at === 'string' ? entry.at.slice(0, 40) : '',
      featureId: typeof entry.featureId === 'string' ? entry.featureId.slice(0, 60) : '',
      role: entry.role,
      text: entry.text.trim().slice(0, AI_HISTORY_TEXT_MAX),
    }))
    .slice(-AI_HISTORY_MAX);
}

// Append one real exchange (user prompt + local reply) to the saved
// history inside preferences. Capped, so the settings record and
// backups stay small. Clearing is a separate explicit action.
function aiHistoryAppend(state, entries, atIso) {
  const history = aiHistoryNormalize(state?.preferences?.aiHistory);
  const stamp = typeof atIso === 'string' && atIso ? atIso : new Date().toISOString();
  (entries || []).forEach((entry, index) => {
    const text = String(entry?.text || '').trim().slice(0, AI_HISTORY_TEXT_MAX);
    if (!text || !['user', 'assistant'].includes(entry?.role)) return;
    history.push({
      id: `ai-${stamp}-${index}-${history.length}`,
      at: stamp,
      featureId: String(entry.featureId || '').slice(0, 60),
      role: entry.role,
      text,
    });
  });
  return {
    ...state,
    preferences: {
      ...state.preferences,
      aiHistory: history.slice(-AI_HISTORY_MAX),
    },
  };
}

function aiHistoryClear(state) {
  return { ...state, preferences: { ...state.preferences, aiHistory: [] } };
}

// Local prompt router: recognises what HARI asked for and replies
// with a real local summary + the feature to open. Unknown questions
// get an honest template reply — never a fabricated explanation.
function aiLocalReply(state, todayKey, query) {
  const scoped = aiScopedState(state);
  const text = String(query || '').trim().slice(0, 500);
  const lower = text.toLocaleLowerCase();
  const has = (...words) => words.some((word) => lower.includes(word));
  if (!text) return { featureId: '', text: 'Type a question or tap a feature below.' };
  if (has('weak', 'focus subject', 'improve')) {
    const weak = aiWeakSubjects(scoped).weakest[0];
    return { featureId: 'weak-subject-detector', text: weak
      ? `Focus first: ${weak.name} at ${weak.averagePct}% (${weak.reasons.join('; ')}). Opening Weak Subject Detector.`
      : 'No marks are shared/saved yet, so no weak subject can be detected honestly. Opening Weak Subject Detector.' };
  }
  if (has('plan', 'today', 'schedule my study')) {
    const plan = aiStudyPlan(scoped, todayKey);
    return { featureId: 'study-planner', text: plan.sessions.length
      ? `Local plan: ${plan.sessions.length} block(s), ${plan.totalMinutes} minutes. First: ${plan.sessions[0].title}. Opening Study Planner.`
      : 'Nothing to plan from the shared data yet — add subjects, chapters or tasks. Opening Study Planner.' };
  }
  if (has('revision', 'revise')) {
    const schedule = aiRevisionSchedule(scoped, todayKey);
    return { featureId: 'revision-assistant', text: schedule.length
      ? `${schedule.length} revision block(s) over 7 days from your incomplete/tough chapters. Opening Revision Assistant.`
      : 'No revision blocks yet from shared data. Opening Revision Assistant.' };
  }
  if (has('flashcard')) {
    return { featureId: 'flashcards', text: `${aiFlashcards(scoped).length} flashcard(s) from your shared notes/chapters. Opening Flashcards.` };
  }
  if (has('quiz', 'test me')) {
    return { featureId: 'quiz-generator', text: `${aiQuiz(scoped).length} quiz question(s) from your shared material. Opening Quiz Generator.` };
  }
  if (has('exam')) {
    const prep = aiExamPrep(scoped, todayKey);
    return { featureId: 'exam-preparation', text: prep.length
      ? `Next exam: ${prep[0].title}${prep[0].daysLeft !== null ? ` in ${prep[0].daysLeft} day(s)` : ''}. Opening Exam Preparation.`
      : 'No upcoming exams in shared data yet. Opening Exam Preparation.' };
  }
  if (has('homework', 'task')) {
    const helper = aiHomeworkHelper(scoped, todayKey);
    return { featureId: 'homework-helper', text: helper.length
      ? `${helper.length} pending item(s) prioritised. First: ${helper[0].item.title}. Opening Homework Helper.`
      : 'No pending homework/tasks in shared data. Opening Homework Helper.' };
  }
  if (has('performance', 'progress', 'average', 'attendance')) {
    const perf = aiPerformance(scoped, todayKey);
    return { featureId: 'performance-analysis', text:
      `Overall ${perf.overallPct === null ? 'no marks shared/saved' : `${perf.overallPct}%`} · attendance ${perf.attendancePct === null ? 'no data' : `${perf.attendancePct}%`} · ${perf.tasksDone}/${perf.tasksTotal} work done. Opening Performance Analysis.` };
  }
  if (has('note')) {
    const organised = aiNotesOrganiser(scoped);
    return { featureId: 'notes-generator', text: `${organised.total} note(s) shared, ${organised.unlinked} without a subject. Opening Notes Generator.` };
  }
  const template = aiExplainTemplate(scoped, text);
  return { featureId: 'explain-topic', text:
    `AI not connected, so I will not invent an explanation for “${template.topic}”. I built a study template${template.related.notes.length ? ` and found ${template.related.notes.length} related saved note(s)` : ''} — opening Explain Any Topic.` };
}

// Step 25 — secure AI backend: identified, never simulated. The app
// must never hold a provider API key; a backend owned by HARI holds
// the key, checks the Firebase user, rate-limits and logs nothing
// private. Until that backend exists and HARI approves it, INVICTUS
// AI stays local-only and says so.
const AI_BACKEND_SETUP_STEPS = [
  'Create your own backend (e.g. Firebase Cloud Functions) — never put an AI API key in this app or in GitHub.',
  'Store the provider API key only in the backend secret manager.',
  'Backend verifies the signed-in Firebase user on every request and rate-limits per user.',
  'Backend sends only the categories you switched on in AI share toggles, and only after your explicit consent.',
  'Paste the backend HTTPS URL in Settings, then ask Muse to wire and test the connection with you.',
];
function aiBackendUrlValid(value) {
  if (!value) return true;
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.search && !url.hash;
  } catch { return false; }
}

// Step 29: local extractive summary — picks the most central sentences
// from HARI's own notes. No invented content, no cloud AI.
function aiSummariseNotes(state, maxSentences = 5) {
  const notes = (state?.notes || []).filter((n) => String(n.body || '').trim());
  const sentences = [];
  notes.forEach((note) => {
    String(note.body).replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/)
      .map((s) => s.trim()).filter((s) => s.length >= 25)
      .forEach((text) => sentences.push({ text, noteTitle: note.title || 'Note' }));
  });
  if (!sentences.length) return { total: notes.length, lines: [],
    text: 'No note sentences to summarise yet. Write a note with a few full sentences and this local summary will pick its key lines — it never invents content.' };
  const freq = new Map();
  const words = (s) => s.toLocaleLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
  sentences.forEach(({ text }) => words(text).forEach((w) => freq.set(w, (freq.get(w) || 0) + 1)));
  const scored = sentences.map((s, i) => ({ ...s, i,
    score: words(s.text).reduce((sum, w) => sum + (freq.get(w) || 0), 0) / Math.max(1, words(s.text).length) }));
  const picked = [...scored].sort((a, b) => b.score - a.score).slice(0, maxSentences)
    .sort((a, b) => a.i - b.i);
  return { total: notes.length, lines: picked,
    text: [`Local summary of ${notes.length} note(s) — key sentences picked from your own words:`,
      ...picked.map((s) => `• ${s.text} (${s.noteTitle})`)].join('\n') };
}

// ---- Step 31: premium AI intelligence system (local-first) ----
// Architecture: pure generators over aiScopedState() (authorised
// categories only) + Smart Memory preferences the user explicitly
// saved. No cloud call is made; a saved backend URL alone never
// sends data. Reschedule/memory changes return new state and are
// applied by the UI only after explicit confirmation.
const AI_MEMORY_MAX = 20;
function aiMemoryNormalize(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((e) => e && typeof e === 'object' &&
      typeof e.text === 'string' && e.text.trim())
    .map((e, i) => ({ id: typeof e.id === 'string' && e.id ? e.id.slice(0, 100) : `mem-${i}`,
      text: e.text.trim().slice(0, 200),
      at: typeof e.at === 'string' ? e.at.slice(0, 40) : '' }))
    .slice(-AI_MEMORY_MAX);
}
function aiMemoryAdd(state, text, atIso) {
  const clean = String(text || '').trim().slice(0, 200);
  if (!clean) return state;
  const mem = aiMemoryNormalize(state?.preferences?.aiMemory);
  if (mem.some((e) => e.text.toLocaleLowerCase() === clean.toLocaleLowerCase())) return state;
  const at = atIso || new Date().toISOString();
  mem.push({ id: `mem-${at}-${mem.length}`, text: clean, at });
  return { ...state, preferences: { ...state.preferences,
    aiMemory: mem.slice(-AI_MEMORY_MAX) } };
}
function aiMemoryEdit(state, id, text) {
  const clean = String(text || '').trim().slice(0, 200);
  if (!clean) return state;
  return { ...state, preferences: { ...state.preferences,
    aiMemory: aiMemoryNormalize(state?.preferences?.aiMemory)
      .map((e) => e.id === id ? { ...e, text: clean } : e) } };
}
function aiMemoryRemove(state, id) {
  return { ...state, preferences: { ...state.preferences,
    aiMemory: aiMemoryNormalize(state?.preferences?.aiMemory)
      .filter((e) => e.id !== id) } };
}
function aiMemoryClear(state) {
  return { ...state, preferences: { ...state.preferences, aiMemory: [] } };
}

function aiConflicts(state, todayKey) {
  const items = (typeof plannerDayItems === 'function'
    ? plannerDayItems(state, todayKey) : [])
    .filter((i) => !i.done && i.startMinutes !== null && i.startMinutes !== undefined);
  const out = [];
  for (let a = 0; a < items.length; a += 1) {
    for (let b = a + 1; b < items.length; b += 1) {
      const A = items[a]; const B = items[b];
      const endOf = (i) => i.endMinutes ??
        plannerTimeToMinutes(i.raw?.endTime) ?? (i.startMinutes + 60);
      const aEnd = endOf(A); const bEnd = endOf(B);
      if (A.startMinutes < bEnd && B.startMinutes < aEnd) {
        out.push({ a: A.title, b: B.title,
          text: `“${A.title}” overlaps “${B.title}” today — move one or shorten it.` });
      }
    }
  }
  return out;
}
function aiRescheduleProposals(state, todayKey) {
  const tomorrow = plannerAddDays(todayKey, 1);
  return assistantPrioritise(state, todayKey)
    .filter(({ item }) => item.dateKey && item.dateKey < todayKey)
    .slice(0, 8)
    .map(({ item, reasons }) => ({ id: item.id, title: item.title,
      from: item.dateKey, to: tomorrow, reasons }));
}
// Only called by UI after the user confirms the exact list.
function aiApplyReschedule(state, ids, toDateKey) {
  const set = new Set(ids || []);
  if (!set.size || !plannerValidDateKey(toDateKey)) return state;
  return { ...state, homework: (state.homework || []).map((t) =>
    set.has(t.id) && !t.done ? { ...t, dueDate: toDateKey } : t) };
}
function aiSmartReminders(state, todayKey) {
  const out = [];
  assistantPrioritise(state, todayKey).slice(0, 5).forEach(({ item, reasons }) =>
    out.push({ kind: 'work', title: item.title, meta: reasons.join(', ') || item.dueLabel }));
  (typeof menuUpcomingExams === 'function' ? menuUpcomingExams(state, todayKey) : [])
    .slice(0, 3).forEach((e) => out.push({ kind: 'exam', title: e.title,
      meta: e.dateKey ? `${assistantDaysBetween(todayKey, e.dateKey)} day(s) left` : 'Date saved in Exams' }));
  (state.habits || []).filter((h) => !h.archived &&
      !(h.checkIns || []).includes(todayKey)).slice(0, 3)
    .forEach((h) => out.push({ kind: 'habit', title: h.title, meta: 'Habit not checked in today' }));
  aiConflicts(state, todayKey).forEach((c) =>
    out.push({ kind: 'conflict', title: 'Schedule conflict', meta: c.text }));
  return out;
}
function aiMorningBriefing(state, todayKey) {
  const plan = typeof assistantPlanDay === 'function'
    ? assistantPlanDay(state, todayKey) : { classes: [], focus: [], overdue: [], pendingCount: 0 };
  const weak = aiWeakSubjects(state).weakest[0] || null;
  const reminders = aiSmartReminders(state, todayKey);
  const lines = [
    plan.classes.length ? `${plan.classes.length} class(es) today: ${plan.classes.map((c) => c.title).join(', ')}.` : 'No classes saved for today.',
    plan.focus.length ? `First focus: ${plan.focus[0].item.title} (${plan.focus[0].reasons.join(', ')}).` : 'No pending work prioritised — add a task or enjoy a clear day.',
    plan.overdue.length ? `${plan.overdue.length} overdue item(s) need attention.` : 'Nothing overdue.',
    weak ? `Study attention: ${weak.name} at ${weak.averagePct}%.` : 'Add marks to unlock subject attention guidance.',
  ];
  const mem = aiMemoryNormalize(state.aiMemory || state.preferences?.aiMemory);
  if (mem.length) lines.push(`Remembered preference: ${mem[mem.length - 1].text}`);
  return { dateKey: todayKey, lines, reminders,
    pendingCount: plan.pendingCount, conflicts: aiConflicts(state, todayKey) };
}
function aiDailyPlanner(state, todayKey) {
  return { priorities: assistantPrioritise(state, todayKey).slice(0, 8),
    conflicts: aiConflicts(state, todayKey),
    reschedule: aiRescheduleProposals(state, todayKey),
    briefing: aiMorningBriefing(state, todayKey),
    studyPlan: aiStudyPlan(state, todayKey) };
}
function aiPeriodStats(state, todayKey, days) {
  const start = plannerAddDays(todayKey, -(days - 1));
  const inRange = (k) => k && k >= start && k <= todayKey;
  const habits = (state.habits || []).filter((h) => !h.archived);
  const habitCheckIns = habits.reduce((n, h) =>
    n + (h.checkIns || []).filter(inRange).length, 0);
  const focus = (state.focusSessions || []).filter((s) =>
    s.mode === 'focus' && inRange(s.date));
  const focusMinutes = Math.round(focus.reduce((n, s) =>
    n + (Number(s.durationSeconds) || 0), 0) / 60);
  const doneTasks = (state.homework || []).filter((t) => t.done &&
    inRange(String(t.completedAt || '').slice(0, 10))).length;
  return { days, start, habits: habits.length, habitCheckIns,
    habitPossible: habits.length * days, focusSessions: focus.length,
    focusMinutes, doneTasks };
}
function aiLifeCoach(state, todayKey) {
  const week = aiPeriodStats(state, todayKey, 7);
  const month = aiPeriodStats(state, todayKey, 30);
  const goals = (state.goals || []).map((g) => ({
    title: g.title, pct: Number(g.target) > 0
      ? Math.min(100, Math.round((Number(g.current) / Number(g.target)) * 100)) : null,
    targetDate: g.targetDate || null }));
  const recs = [];
  if (!week.habits) recs.push('Switch on Habits sharing and add a habit to get consistency coaching.');
  else if (week.habitCheckIns < week.habits * 3) recs.push('Habit check-ins are low this week — pick one tiny habit and do it today.');
  else recs.push('Habit consistency is building — keep the same time each day.');
  if (!week.focusMinutes) recs.push('No focus minutes this week — try one 25-minute Focus Mode block.');
  else recs.push(`${week.focusMinutes} focus minutes this week — protect that routine.`);
  if (goals.some((g) => g.pct !== null && g.pct < 50)) recs.push('A goal is under 50% — break it into one small step today (Goal Coach).');
  return { week, month, goals, recommendations: recs };
}
function aiInsights(state, todayKey) {
  const perf = aiPerformance(state, todayKey);
  const coach = aiLifeCoach(state, todayKey);
  const upcoming7 = (state.homework || []).filter((t) => !t.done &&
    plannerTaskDateKey(t) && plannerTaskDateKey(t) >= todayKey &&
    plannerTaskDateKey(t) <= plannerAddDays(todayKey, 7)).length;
  const warnings = [];
  if (perf.overdue) warnings.push(`${perf.overdue} overdue item(s) — workload risk.`);
  if (upcoming7 >= 8) warnings.push(`${upcoming7} items due in 7 days — heavy workload, start the top 3 now.`);
  aiConflicts(state, todayKey).forEach((c) => warnings.push(c.text));
  return { performance: perf, coach, upcoming7, warnings,
    lines: [...perf.insights, ...coach.recommendations] };
}
function aiWeeklyReview(state, todayKey) {
  const coach = aiLifeCoach(state, todayKey);
  const ins = aiInsights(state, todayKey);
  return { week: coach.week, lines: [
    `${coach.week.doneTasks} task(s) completed, ${coach.week.focusMinutes} focus minutes, ${coach.week.habitCheckIns} habit check-in(s) in 7 days.`,
    ...ins.lines.slice(0, 4),
    ins.warnings.length ? `Watch: ${ins.warnings.join(' ')}` : 'No workload warnings.',
  ] };
}
function aiFocusMode(state, todayKey) {
  const plan = aiStudyPlan(state, todayKey);
  const first = plan.sessions[0] || null;
  return { first, sessions: plan.sessions,
    text: first ? `Focus on “${first.title}” for ${first.minutes} minutes. Phone aside, one tab, then a 5-minute break.`
      : 'Add a task, chapter or exam and Focus Mode will pick your first block.' };
}
// Extend natural-language router for Step 31 modules.
const aiLocalReplyBase = aiLocalReply;
aiLocalReply = function aiLocalReply31(state, todayKey, query) {
  const lower = String(query || '').toLocaleLowerCase();
  const scoped = aiScopedState(state);
  const has = (...w) => w.some((x) => lower.includes(x));
  const memMatch = String(query || '').match(/^remember(?: that)?\s+(.+)$/i);
  if (memMatch) return { featureId: 'ai-memory', memoryText: memMatch[1].trim().slice(0, 200),
    text: `I can remember “${memMatch[1].trim().slice(0, 200)}” on this phone only — confirm in AI Smart Memory to save it.` };
  if (has('morning briefing', 'briefing')) { const b = aiMorningBriefing(scoped, todayKey);
    return { featureId: 'morning-briefing', text: b.lines.join(' ') }; }
  if (has('reschedule', 'overdue')) { const r = aiRescheduleProposals(scoped, todayKey);
    return { featureId: 'smart-rescheduler', text: r.length
      ? `${r.length} overdue item(s) can move to tomorrow — you confirm before anything changes.` : 'Nothing overdue to reschedule.' }; }
  if (has('reminder')) return { featureId: 'smart-reminders',
    text: `${aiSmartReminders(scoped, todayKey).length} smart reminder(s) from your authorised data.` };
  if (has('weekly review', 'week review')) return { featureId: 'weekly-review',
    text: aiWeeklyReview(scoped, todayKey).lines.join(' ') };
  if (has('life coach', 'habit', 'routine')) return { featureId: 'life-coach',
    text: aiLifeCoach(scoped, todayKey).recommendations.join(' ') };
  if (has('goal coach', 'my goal')) return { featureId: 'goal-coach',
    text: aiLifeCoach(scoped, todayKey).goals.length
      ? aiLifeCoach(scoped, todayKey).goals.map((g) => `${g.title}: ${g.pct === null ? 'no target' : `${g.pct}%`}`).join(' · ')
      : 'No goals shared/saved yet — switch on Goals sharing or add a goal.' };
  if (has('focus mode', 'focus now')) return { featureId: 'focus-mode',
    text: aiFocusMode(scoped, todayKey).text };
  if (has('insight', 'pattern', 'workload')) { const i = aiInsights(scoped, todayKey);
    return { featureId: 'ai-insights', text: [...i.lines, ...i.warnings].slice(0, 3).join(' ') || 'Add real data for insights.' }; }
  if (has('daily planner', 'plan my day', 'conflict')) { const d = aiDailyPlanner(scoped, todayKey);
    return { featureId: 'daily-planner', text: d.priorities.length
      ? `Top priority: ${d.priorities[0].item.title}. ${d.conflicts.length} conflict(s) found.` : 'No pending work to prioritise yet.' }; }
  return aiLocalReplyBase(state, todayKey, query);
};
