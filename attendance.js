
function calcSubjectAttendancePct(subject) {
  if (!subject.total) return 0;
  return Math.round((subject.attended / subject.total) * 100);
}

function calcOverallAttendance(subjects) {
  const active = (subjects || []).filter((s) => !s.archived);
  const attended = active.reduce((sum, s) => sum + s.attended, 0);
  const total = active.reduce((sum, s) => sum + s.total, 0);
  const pct = total ? Math.round((attended / total) * 100) : 0;
  return { attended, total, pct };
}

// status: 'present' | 'absent' | 'leave' | 'cancelled'. Leave and
// cancelled classes are recorded but never count in the percentage.
function recordAttendance(db, subjectId, present) {
  const status = typeof present === 'string' ? present : (present ? 'present' : 'absent');
  const counted = status === 'present' || status === 'absent';
  const nextSubjects = db.subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      attended: status === 'present' ? sub.attended + 1 : sub.attended,
      total: counted ? sub.total + 1 : sub.total,
    };
  });
  return { ...db, subjects: nextSubjects };
}
