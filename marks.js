function addExamScore(db, subjectId, examName, score, maxScore = 100, date = null, options = {}) {
  const cleanMax = Number(maxScore) > 0 ? Number(maxScore) : 100;
  const cleanScore = Math.max(0, Math.min(cleanMax, Number(score)));
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    const entry = {
      id: `m-${Date.now()}`,
      exam: examName.trim() || 'Assessment',
      score: cleanScore,
      max: cleanMax,
      date: typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      type: MARK_TYPES.includes(options.type) ? options.type : 'custom',
      weight: Number(options.weight) > 0 ? Math.min(100, Number(options.weight)) : 1,
    };
    return { ...sub, marks: [...sub.marks, entry] };
  });
  return { ...db, subjects: nextSubjects };
}

function addSubjectRecord(db, name) {
  const cleanName = name.trim();
  if (!cleanName) return db;
  const newSub = {
    id: `sub-${Date.now()}`,
    name: cleanName,
    attended: 0,
    total: 0,
    chapters: [],
    marks: [],
    note: '',
  };
  return { ...db, subjects: [...db.subjects, newSub] };
}

function toggleChapterStatus(db, subjectId, chapterId) {
  let points = Number(db.points) || 0;
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: sub.chapters.map((ch) => {
        if (ch.id !== chapterId) return ch;
        const done = !ch.done;
        // Step 9 XP: once per chapter, never twice on toggle.
        const award = done && ch.xpAwarded !== true;
        if (award) points += INVICTUS_XP_RULES.chapter;
        return { ...ch, done, xpAwarded: ch.xpAwarded === true || award };
      }),
    };
  });
  return { ...db, subjects: nextSubjects, points };
}

function addChapterToSubject(db, subjectId, title, tough = false) {
  if (!title.trim()) return db;
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: [
        ...sub.chapters,
        { id: `ch-${Date.now()}`, title: title.trim(), tough, done: false, xpAwarded: false },
      ],
    };
  });
  return { ...db, subjects: nextSubjects };
}

function updateSubjectNote(db, subjectId, note) {
  const nextSubjects = db.subjects.map((sub) =>
    sub.id === subjectId ? { ...sub, note } : sub
  );
  return { ...db, subjects: nextSubjects };
}

// Step 23 — subject details + archive (history-preserving delete).
function updateSubjectDetails(db, subjectId, patch = {}) {
  const clean = (v, max) => String(v || '').trim().slice(0, max);
  return { ...db, subjects: db.subjects.map((sub) => sub.id !== subjectId ? sub : {
    ...sub,
    code: clean(patch.code, 30), category: clean(patch.category, 60),
    teacher: clean(patch.teacher, 80), description: clean(patch.description, 500),
    credits: Number(patch.credits) > 0 ? Math.min(30, Number(patch.credits)) : 0,
    // Step 28 fields (only overwritten when the form sends them).
    ...(patch.stream !== undefined ? { stream: clean(patch.stream, 80) } : {}),
    ...(patch.board !== undefined ? { board: clean(patch.board, 120) } : {}),
    ...(patch.classYear !== undefined ? { classYear: clean(patch.classYear, 80) } : {}),
    ...(patch.semester !== undefined ? { semester: clean(patch.semester, 40) } : {}),
    ...(patch.examType !== undefined ? { examType: clean(patch.examType, 60) } : {}),
    ...(patch.note !== undefined ? { note: clean(patch.note, 1000) } : {}),
    ...(patch.selectionType !== undefined &&
      ['compulsory', 'optional', 'elective'].includes(patch.selectionType)
      ? { selectionType: patch.selectionType } : {}),
    ...(patch.maxMarks !== undefined
      ? { maxMarks: Number(patch.maxMarks) > 0 ? Math.min(100000, Number(patch.maxMarks)) : null } : {}),
    ...(patch.passMarks !== undefined
      ? { passMarks: patch.passMarks !== '' && Number(patch.passMarks) >= 0
          ? Math.min(100000, Number(patch.passMarks)) : null } : {}),
    ...(patch.targetMarks !== undefined
      ? { targetMarks: Number(patch.targetMarks) > 0 ? Math.min(100000, Number(patch.targetMarks)) : null } : {}),
  }) };
}
// Archiving never deletes marks/chapters/attendance/tasks: the subject
// and its full history stay saved and can be restored any time.
function setSubjectArchived(db, subjectId, archived) {
  return { ...db, subjects: db.subjects.map((sub) =>
    sub.id === subjectId ? { ...sub, archived: Boolean(archived) } : sub) };
}
function subjectShareText(subject, bands) {
  const lines = [`INVICTUS marks — ${subject.name}`];
  if (subject.code) lines.push(`Code: ${subject.code}`);
  const weighted = calcWeightedSubjectAverage(subject);
  lines.push(weighted === null ? 'No marks yet'
    : `Weighted average: ${weighted}% (${subject.marks.length} assessment(s))`);
  const band = weighted === null ? null : gradeForPercentage(weighted, bands || []);
  if (band) lines.push(`Grade by your rule: ${band.grade}`);
  for (const mark of subject.marks || []) {
    lines.push(`- ${mark.exam} (${markTypeLabel(mark.type)}): ${mark.score}/${mark.max}` +
      ` · ${calcAssessmentPercentage(mark)}% · weight ${Number(mark.weight) > 0 ? mark.weight : 1}` +
      `${mark.date ? ` · ${mark.date}` : ''}`);
  }
  return lines.join('\n');
}

// Step 29: correct typos without losing history.
function updateExamScore(db, subjectId, markId, patch = {}) {
  return { ...db, subjects: db.subjects.map((sub) => sub.id !== subjectId ? sub : {
    ...sub, marks: sub.marks.map((m) => {
      if (m.id !== markId) return m;
      const max = Number(patch.max) > 0 ? Number(patch.max) : m.max;
      return { ...m, exam: String(patch.exam || '').trim() || m.exam,
        score: Math.max(0, Math.min(max, Number(patch.score))),
        max, date: /^\d{4}-\d{2}-\d{2}$/.test(patch.date || '') ? patch.date : null,
        type: MARK_TYPES.includes(patch.type) ? patch.type : m.type,
        weight: Number(patch.weight) > 0 ? Math.min(100, Number(patch.weight)) : 1 };
    }) }) };
}
function deleteExamScore(db, subjectId, markId) {
  return { ...db, subjects: db.subjects.map((sub) => sub.id !== subjectId ? sub
    : { ...sub, marks: sub.marks.filter((m) => m.id !== markId) }) };
}
function renameChapter(db, subjectId, chapterId, title) {
  const clean = String(title || '').trim(); if (!clean) return db;
  return { ...db, subjects: db.subjects.map((sub) => sub.id !== subjectId ? sub
    : { ...sub, chapters: sub.chapters.map((c) => c.id === chapterId ? { ...c, title: clean } : c) }) };
}
function deleteChapter(db, subjectId, chapterId) {
  return { ...db, subjects: db.subjects.map((sub) => sub.id !== subjectId ? sub
    : { ...sub, chapters: sub.chapters.filter((c) => c.id !== chapterId) }) };
}
