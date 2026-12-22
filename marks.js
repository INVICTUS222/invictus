function addExamScore(db, subjectId, examName, score, maxScore = 100, date = null) {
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
