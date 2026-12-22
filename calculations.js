function calcSubjectAverage(subject) {
  if (!subject.marks || !subject.marks.length) return 0;
  const totalPct = subject.marks.reduce((sum, m) => sum + (m.score / (m.max || 100)) * 100, 0);
  return Number((totalPct / subject.marks.length).toFixed(1));
}

function calcOverallPercentage(subjects) {
  // A subject with no marks yet is "no data", not 0%. Including it would
  // punish the average merely for organising a new subject.
  const graded = (subjects || []).filter((s) => s.marks && s.marks.length);
  if (!graded.length) return 0;
  const sum = graded.reduce((acc, s) => acc + calcSubjectAverage(s), 0);
  return Number((sum / graded.length).toFixed(1));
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
  const graded = (subjects || []).filter((s) => s.marks && s.marks.length);
  if (!graded.length) return null;
  return [...graded].sort((a, b) => calcSubjectAverage(a) - calcSubjectAverage(b))[0];
}


function calcAssessmentPercentage(mark) {
  const max = Number(mark?.max);
  const score = Number(mark?.score);
  if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0) return null;
  return Number(((score / max) * 100).toFixed(1));
}

function getAssessmentDateKey(mark) {
  const raw = typeof mark?.date === 'string' && mark.date ? mark.date
    : (typeof mark?.createdAt === 'string' ? mark.createdAt.slice(0, 10) : '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day ? raw : null;
}

function buildAcademicIntervals(subjects) {
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const groups = new Map();
  (subjects || []).forEach((subject) => {
    (subject.marks || []).forEach((mark) => {
      const pct = calcAssessmentPercentage(mark);
      if (pct === null) return;
      const dateKey = getAssessmentDateKey(mark);
      const key = dateKey ? dateKey.slice(0, 7) : 'undated';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ subject, mark, pct, dateKey });
    });
  });
  return [...groups.entries()]
    .sort(([a], [b]) => (a === 'undated' ? 1 : b === 'undated' ? -1 : a.localeCompare(b)))
    .map(([key, entries]) => {
      entries.sort((a, b) => String(a.dateKey || '').localeCompare(String(b.dateKey || '')));
      const average = Number((entries.reduce((sum, e) => sum + e.pct, 0) / entries.length).toFixed(1));
      const label = key === 'undated' ? 'Undated'
        : `${monthNames[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
      const shortLabel = key === 'undated' ? 'Undated' : monthNames[Number(key.slice(5, 7)) - 1];
      return { key, label, shortLabel, entries, count: entries.length, average };
    });
}

function calcTargetMarks(input) {
  const targetPct = Number(input?.targetPct);
  const currentScore = Number(input?.currentScore);
  const currentMax = Number(input?.currentMax);
  const remainingMax = Number(input?.remainingMax);
  if (![targetPct, currentScore, currentMax, remainingMax].every(Number.isFinite) ||
      targetPct <= 0 || targetPct > 100 || currentScore < 0 || currentMax <= 0 ||
      currentScore > currentMax || remainingMax < 0) return null;
  const totalMax = currentMax + remainingMax;
  const neededRaw = (targetPct / 100) * totalMax - currentScore;
  const needed = Math.max(0, Math.ceil(neededRaw));
  return {
    targetPct, currentScore, currentMax, remainingMax, totalMax, needed,
    possible: needed <= remainingMax,
    alreadyReached: neededRaw <= 0,
    neededPctOfRemaining: remainingMax > 0
      ? Number(((needed / remainingMax) * 100).toFixed(1)) : null,
  };
}

function calcAttendanceThreshold(attended, total, thresholdPct) {
  const a = Number(attended); const t = Number(total); const th = Number(thresholdPct);
  if (![a, t, th].every(Number.isFinite) || a < 0 || t < 0 || a > t || th <= 0 || th > 100) return null;
  if (t === 0) return { attended: a, total: t, thresholdPct: th, pct: null, safeToMiss: null, mustAttend: null };
  const pct = Number(((a / t) * 100).toFixed(1));
  if (pct >= th) {
    const safeToMiss = th === 100 ? 0 : Math.max(0, Math.floor(a / (th / 100) - t));
    return { attended: a, total: t, thresholdPct: th, pct, safeToMiss, mustAttend: 0 };
  }
  const mustAttend = th === 100 ? null
    : Math.max(0, Math.ceil(((th / 100) * t - a) / (1 - th / 100)));
  return { attended: a, total: t, thresholdPct: th, pct, safeToMiss: 0, mustAttend };
}
