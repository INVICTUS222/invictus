function calcSubjectAverage(subject) {
  if (!subject.marks || !subject.marks.length) return 0;
  const totalPct = subject.marks.reduce((sum, m) => sum + (m.score / (m.max || 100)) * 100, 0);
  return Number((totalPct / subject.marks.length).toFixed(1));
}

function calcOverallPercentage(subjects) {
  // A subject with no marks yet is "no data", not 0%. Including it would
  // punish the average merely for organising a new subject.
  const graded = (subjects || []).filter((s) => !s.archived && s.marks && s.marks.length);
  if (!graded.length) return 0;
  const sum = graded.reduce((acc, s) => acc + calcSubjectAverage(s), 0);
  return Number((sum / graded.length).toFixed(1));
}

// Step 23: no assumed CGPA formula. GPA/CGPA come only from HARI's
// own grading bands (calcGradePointAverage / calcCreditCgpa below).

function calcSyllabusCompletion(subject) {
  if (!subject.chapters || !subject.chapters.length) return 0;
  const doneCount = subject.chapters.filter((c) => c.done).length;
  return Math.round((doneCount / subject.chapters.length) * 100);
}

function findWeakestSubject(subjects) {
  const graded = (subjects || []).filter((s) => !s.archived && s.marks && s.marks.length);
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
  (subjects || []).filter((s) => !s.archived).forEach((subject) => {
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

// Step 20 — user-configured grading only. INVICTUS never assumes a
// college grade/GPA/CGPA rule: bands exist only if HARI typed them,
// one per line as "minimum% grade points" (points optional), e.g.
// "90 A+ 4" / "80 A 3.7" / "0 F 0". No bands = percentage only.
function parseGradingBands(text) {
  const bands = [];
  const errors = [];
  String(text || '').split(/\n+/).map((line) => line.trim()).filter(Boolean)
    .forEach((line, index) => {
      const parts = line.split(/[\s,]+/).filter(Boolean);
      const minPct = Number(parts[0]);
      const grade = parts[1] || '';
      const points = parts.length > 2 ? Number(parts[2]) : null;
      if (!Number.isFinite(minPct) || minPct < 0 || minPct > 100 || !grade ||
          (parts.length > 2 && (!Number.isFinite(points) || points < 0))) {
        errors.push(`Line ${index + 1}: use "minimum% grade points", e.g. 90 A+ 4`);
        return;
      }
      if (bands.some((band) => band.minPct === minPct)) {
        errors.push(`Line ${index + 1}: ${minPct}% is already used by another band.`);
        return;
      }
      bands.push({ minPct, grade: grade.slice(0, 12), points });
    });
  bands.sort((a, b) => b.minPct - a.minPct);
  return { bands, errors };
}

function gradeForPercentage(pct, bands) {
  if (!Number.isFinite(Number(pct)) || !Array.isArray(bands) || !bands.length) return null;
  return bands.find((band) => Number(pct) >= band.minPct) || null;
}

// Unweighted mean of grade points across subjects that have marks,
// using only HARI's own bands. Returns null (shown as "not set")
// unless every graded subject maps to a band with points, so a
// partial rule never produces a misleading GPA/CGPA number.
function calcGradePointAverage(subjects, bands) {
  const graded = (subjects || []).filter((s) => !s.archived && s.marks && s.marks.length);
  if (!graded.length || !Array.isArray(bands) || !bands.length) return null;
  let total = 0;
  for (const subject of graded) {
    const band = gradeForPercentage(calcSubjectAverage(subject), bands);
    if (!band || band.points === null || !Number.isFinite(band.points)) return null;
    total += band.points;
  }
  return Number((total / graded.length).toFixed(2));
}

// Step 20 — dated attendance only (state.attendanceRecords).
// Baseline counters from before dated records exist are NOT placed
// on any day/month; they stay in the overall subject totals.
function attendanceMonthlySummary(records, monthKey) {
  const days = {};
  let present = 0; let absent = 0; let cancelled = 0; let leave = 0;
  (records || []).forEach((record) => {
    if (!record || typeof record.date !== 'string' ||
        record.date.slice(0, 7) !== monthKey) return;
    const day = record.date;
    days[day] = days[day] || { present: 0, absent: 0, cancelled: 0, leave: 0 };
    if (record.status === 'present') { days[day].present += 1; present += 1; }
    else if (record.status === 'absent') { days[day].absent += 1; absent += 1; }
    else if (record.status === 'cancelled') { days[day].cancelled += 1; cancelled += 1; }
    else if (record.status === 'leave') { days[day].leave += 1; leave += 1; }
  });
  const counted = present + absent;
  return {
    monthKey, days, present, absent, cancelled, leave,
    pct: counted ? Number(((present / counted) * 100).toFixed(1)) : null,
  };
}

function attendanceHistory(records, subjects, limit = 14) {
  const nameById = new Map((subjects || []).map((s) => [s.id, s.name]));
  return [...(records || [])]
    .filter((record) => record && typeof record.date === 'string')
    .sort((a, b) => b.date.localeCompare(a.date) ||
      String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, limit)
    .map((record) => ({
      id: record.id,
      dateKey: record.date,
      status: record.status,
      subjectId: record.subjectId,
      subjectName: nameById.get(record.subjectId) || 'Subject removed',
    }));
}

// Step 23 — typed/weighted marks. Weight is HARI's own number
// (default 1 = equal weight, exactly the old behaviour).
const MARK_TYPES = ['theory', 'practical', 'internal', 'external', 'assignment', 'custom'];
function markTypeLabel(type) {
  return { theory: 'Theory', practical: 'Practical', internal: 'Internal',
    external: 'External', assignment: 'Assignment', custom: 'Custom' }[type] || 'Assessment';
}
function calcWeightedSubjectAverage(subject) {
  const marks = (subject?.marks || []).filter((m) => calcAssessmentPercentage(m) !== null);
  if (!marks.length) return null;
  let weighted = 0; let weights = 0;
  for (const mark of marks) {
    const weight = Number(mark.weight) > 0 ? Number(mark.weight) : 1;
    weighted += calcAssessmentPercentage(mark) * weight;
    weights += weight;
  }
  return Number((weighted / weights).toFixed(1));
}
function marksByType(subjects) {
  const groups = new Map();
  for (const subject of (subjects || []).filter((s) => !s.archived)) {
    for (const mark of subject.marks || []) {
      const pct = calcAssessmentPercentage(mark);
      if (pct === null) continue;
      const type = MARK_TYPES.includes(mark.type) ? mark.type : 'custom';
      const group = groups.get(type) || { type, label: markTypeLabel(type), count: 0, totalPct: 0 };
      group.count += 1; group.totalPct += pct; groups.set(type, group);
    }
  }
  return [...groups.values()].map((g) => ({
    ...g, averagePct: Number((g.totalPct / g.count).toFixed(1)),
  })).sort((a, b) => a.label.localeCompare(b.label));
}
// Credit-weighted CGPA using ONLY HARI's bands + subject credits.
// Null unless every graded subject has credits > 0 and maps to points.
function calcCreditCgpa(subjects, bands) {
  const graded = (subjects || []).filter((s) => !s.archived && s.marks && s.marks.length);
  if (!graded.length || !bands?.length) return null;
  let points = 0; let credits = 0;
  for (const subject of graded) {
    const credit = Number(subject.credits);
    const band = gradeForPercentage(calcWeightedSubjectAverage(subject), bands);
    if (!(credit > 0) || !band || band.points === null) return null;
    points += band.points * credit; credits += credit;
  }
  return Number((points / credits).toFixed(2));
}
