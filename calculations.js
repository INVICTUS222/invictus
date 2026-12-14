function calcSubjectAverage(subject) {
  if (!subject.marks || !subject.marks.length) return 0;
  const totalPct = subject.marks.reduce((sum, m) => sum + (m.score / (m.max || 100)) * 100, 0);
  return Number((totalPct / subject.marks.length).toFixed(1));
}

function calcOverallPercentage(subjects) {
  if (!subjects || !subjects.length) return 0;
  const sum = subjects.reduce((acc, s) => acc + calcSubjectAverage(s), 0);
  return Number((sum / subjects.length).toFixed(1));
}

function calcCgpaFromPercentage(pct) {
  return Number(Math.min(10, pct / 10).toFixed(2));
}

function calcSyllabusCompletion(subject) {
  if (!subject.chapters || !subject.chapters.length) return 0;
  const doneCount = subject.chapters.filter((c) => c.done).length;
  return Math.round((doneCount / subject.chapters.length) * 100);
}

function findWeakestSubject(subjects) {
  if (!subjects || !subjects.length) return null;
  return [...subjects].sort((a, b) => calcSubjectAverage(a) - calcSubjectAverage(b))[0];
}
