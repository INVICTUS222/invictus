
function calcSubjectAttendancePct(subject) {
  if (!subject.total) return 0;
  return Math.round((subject.attended / subject.total) * 100);
}

function calcOverallAttendance(subjects) {
  const attended = subjects.reduce((sum, s) => sum + s.attended, 0);
  const total = subjects.reduce((sum, s) => sum + s.total, 0);
  const pct = total ? Math.round((attended / total) * 100) : 0;
  return { attended, total, pct };
}

function recordAttendance(db, subjectId, present) {
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      attended: present ? sub.attended + 1 : sub.attended,
      total: sub.total + 1,
    };
  });
  return { ...db, subjects: nextSubjects };
}
