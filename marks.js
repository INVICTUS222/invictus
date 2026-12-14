function addExamScore(db, subjectId, examName, score, maxScore = 100) {
  const cleanScore = Math.max(0, Math.min(maxScore, Number(score)));
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    const entry = {
      id: `m-${Date.now()}`,
      exam: examName.trim() || 'Assessment',
      score: cleanScore,
      max: maxScore,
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
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: sub.chapters.map((ch) =>
        ch.id === chapterId ? { ...ch, done: !ch.done } : ch
      ),
    };
  });
  return { ...db, subjects: nextSubjects };
}

function addChapterToSubject(db, subjectId, title, tough = false) {
  if (!title.trim()) return db;
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: [
        ...sub.chapters,
        { id: `ch-${Date.now()}`, title: title.trim(), tough, done: false },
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
