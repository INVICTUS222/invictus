// Step 28: Subject & Subject Combination Management.
// IMPORTANT HONESTY RULE: this catalogue is a customisable starting
// list only. It is NOT verified against any board/college rule book,
// it does not state compulsory/optional requirements for any board,
// and official board/college requirements always win. Students can
// add unlimited custom subjects and change every field.
const SUBJECT_BOARDS = [
  'Maharashtra State Board', 'CBSE', 'ICSE / ISC',
  'Other Indian State Board', 'International Board', 'University / College',
  'Other / Custom',
];
const SUBJECT_STREAMS = [
  'Commerce', 'Science', 'Arts / Humanities', 'General / Other',
  'Vocational', 'Skill-based', 'Languages',
];
const SUBJECT_LEVELS = [
  'Class 1-5', 'Class 6-8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
  'Diploma', 'Undergraduate Year 1', 'Undergraduate Year 2',
  'Undergraduate Year 3', 'Undergraduate Year 4', 'Postgraduate', 'Other',
];
const SUBJECT_SELECTION_TYPES = ['compulsory', 'optional', 'elective'];
const SUBJECT_EXAM_TYPES = ['Theory', 'Practical', 'Theory + Practical', 'Internal', 'Project', 'Viva', 'Other'];

// [name, streams, category] — suggested grouping only, unverified.
const SUBJECT_CATALOGUE_RAW = [
  // Commerce
  ['Accountancy', ['Commerce'], 'Commerce'], ['Book Keeping & Accountancy', ['Commerce'], 'Commerce'],
  ['Business Studies', ['Commerce'], 'Commerce'], ['Organisation of Commerce & Management', ['Commerce'], 'Commerce'],
  ['Economics', ['Commerce', 'Arts / Humanities', 'Science'], 'Commerce'],
  ['Secretarial Practice', ['Commerce'], 'Commerce'], ['Marketing', ['Commerce', 'Vocational'], 'Commerce'],
  ['Entrepreneurship', ['Commerce', 'Skill-based'], 'Commerce'], ['Business Mathematics', ['Commerce'], 'Commerce'],
  ['Statistics', ['Commerce', 'Science', 'Arts / Humanities'], 'Commerce'],
  ['Finance', ['Commerce'], 'Commerce'], ['Banking', ['Commerce', 'Vocational'], 'Commerce'],
  ['Insurance', ['Commerce', 'Vocational'], 'Commerce'], ['Taxation', ['Commerce'], 'Commerce'],
  ['Cost Accounting', ['Commerce'], 'Commerce'], ['Financial Accounting', ['Commerce'], 'Commerce'],
  ['Business Law', ['Commerce'], 'Commerce'], ['Auditing', ['Commerce'], 'Commerce'],
  // Science
  ['Physics', ['Science'], 'Science'], ['Chemistry', ['Science'], 'Science'],
  ['Biology', ['Science'], 'Science'], ['Mathematics', ['Science', 'Commerce', 'General / Other'], 'Science'],
  ['Computer Science', ['Science', 'Skill-based'], 'Science'], ['Information Technology', ['Science', 'Skill-based', 'Vocational'], 'Science'],
  ['Biotechnology', ['Science'], 'Science'], ['Environmental Science', ['Science', 'General / Other'], 'Science'],
  ['Geology', ['Science'], 'Science'], ['Astronomy', ['Science'], 'Science'],
  ['Electronics', ['Science', 'Vocational'], 'Science'], ['Botany', ['Science'], 'Science'],
  ['Zoology', ['Science'], 'Science'], ['Microbiology', ['Science'], 'Science'],
  ['Biochemistry', ['Science'], 'Science'], ['Agriculture', ['Science', 'Vocational'], 'Science'],
  ['Home Science', ['Science', 'Arts / Humanities'], 'Science'], ['Physical Education', ['General / Other', 'Skill-based'], 'General'],
  // Arts / Humanities
  ['History', ['Arts / Humanities'], 'Humanities'], ['Geography', ['Arts / Humanities', 'Science'], 'Humanities'],
  ['Political Science', ['Arts / Humanities'], 'Humanities'], ['Sociology', ['Arts / Humanities'], 'Humanities'],
  ['Psychology', ['Arts / Humanities', 'Science'], 'Humanities'], ['Philosophy', ['Arts / Humanities'], 'Humanities'],
  ['Logic', ['Arts / Humanities'], 'Humanities'], ['Education', ['Arts / Humanities'], 'Humanities'],
  ['Public Administration', ['Arts / Humanities'], 'Humanities'], ['Defence Studies', ['Arts / Humanities'], 'Humanities'],
  ['Music', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Fine Arts', ['Arts / Humanities', 'Skill-based'], 'Arts'],
  ['Drawing & Painting', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Dance', ['Arts / Humanities', 'Skill-based'], 'Arts'],
  ['Drama / Theatre', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Journalism & Mass Communication', ['Arts / Humanities', 'Vocational'], 'Humanities'],
  ['Library Science', ['Arts / Humanities', 'Vocational'], 'Humanities'], ['Social Work', ['Arts / Humanities', 'Vocational'], 'Humanities'],
  // General
  ['General Knowledge', ['General / Other'], 'General'], ['Moral Science / Value Education', ['General / Other'], 'General'],
  ['Environmental Education', ['General / Other'], 'General'], ['Health & Physical Education', ['General / Other'], 'General'],
  ['Art Education', ['General / Other'], 'General'], ['Work Education', ['General / Other', 'Skill-based'], 'General'],
  ['Life Skills', ['General / Other', 'Skill-based'], 'General'], ['Career Guidance', ['General / Other'], 'General'],
  // Vocational
  ['Retail Management', ['Vocational', 'Commerce'], 'Vocational'], ['Tourism & Hospitality', ['Vocational'], 'Vocational'],
  ['Healthcare / Nursing Assistant', ['Vocational'], 'Vocational'], ['Automobile Technology', ['Vocational'], 'Vocational'],
  ['Electrical Technology', ['Vocational'], 'Vocational'], ['Mechanical Technology', ['Vocational'], 'Vocational'],
  ['Civil Construction', ['Vocational'], 'Vocational'], ['Food Production', ['Vocational'], 'Vocational'],
  ['Fashion Design', ['Vocational', 'Skill-based'], 'Vocational'], ['Beauty & Wellness', ['Vocational', 'Skill-based'], 'Vocational'],
  ['Media & Entertainment', ['Vocational'], 'Vocational'], ['Logistics', ['Vocational'], 'Vocational'],
  ['Agriculture & Allied', ['Vocational'], 'Vocational'], ['Apparel & Textiles', ['Vocational'], 'Vocational'],
  // Skill-based
  ['Coding / Programming', ['Skill-based', 'Science'], 'Skill'], ['Web Development', ['Skill-based'], 'Skill'],
  ['Data Science Basics', ['Skill-based'], 'Skill'], ['Artificial Intelligence Basics', ['Skill-based'], 'Skill'],
  ['Digital Literacy', ['Skill-based', 'General / Other'], 'Skill'], ['Financial Literacy', ['Skill-based', 'Commerce'], 'Skill'],
  ['Design Thinking', ['Skill-based'], 'Skill'], ['Photography', ['Skill-based'], 'Skill'],
  ['Video Editing', ['Skill-based'], 'Skill'], ['Public Speaking', ['Skill-based'], 'Skill'],
  ['Yoga', ['Skill-based', 'General / Other'], 'Skill'], ['Sports', ['Skill-based', 'General / Other'], 'Skill'],
  // Languages
  ['English', ['Languages', 'General / Other'], 'Language'], ['Hindi', ['Languages'], 'Language'],
  ['Marathi', ['Languages'], 'Language'], ['Sanskrit', ['Languages'], 'Language'],
  ['Urdu', ['Languages'], 'Language'], ['Gujarati', ['Languages'], 'Language'],
  ['Bengali', ['Languages'], 'Language'], ['Tamil', ['Languages'], 'Language'],
  ['Telugu', ['Languages'], 'Language'], ['Kannada', ['Languages'], 'Language'],
  ['Malayalam', ['Languages'], 'Language'], ['Punjabi', ['Languages'], 'Language'],
  ['Odia', ['Languages'], 'Language'], ['Assamese', ['Languages'], 'Language'],
  ['French', ['Languages'], 'Language'], ['German', ['Languages'], 'Language'],
  ['Spanish', ['Languages'], 'Language'], ['Japanese', ['Languages'], 'Language'],
  ['Chinese (Mandarin)', ['Languages'], 'Language'], ['Arabic', ['Languages'], 'Language'],
  ['Persian', ['Languages'], 'Language'], ['Pali', ['Languages'], 'Language'],
  ['Ardhamagadhi', ['Languages'], 'Language'], ['Sindhi', ['Languages'], 'Language'],
  ['Konkani', ['Languages'], 'Language'], ['Nepali', ['Languages'], 'Language'],
];
const SUBJECT_CATALOGUE = SUBJECT_CATALOGUE_RAW.map(([name, streams, category]) => ({
  name, streams, category, catalogueNote: 'Unverified starting list — check official rules.',
}));

function subjectNormalizeName(name) {
  return String(name || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}
function subjectClean(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}
function subjectFilterCatalogue({ stream = '', query = '', category = '' } = {}) {
  const q = subjectNormalizeName(query);
  return SUBJECT_CATALOGUE.filter((entry) =>
    (!stream || entry.streams.includes(stream)) &&
    (!category || entry.category === category) &&
    (!q || subjectNormalizeName(entry.name).includes(q)));
}
function subjectValidateDraft(draft) {
  const errors = [];
  if (!subjectClean(draft.country)) errors.push('Select or type your country.');
  if (!subjectClean(draft.board)) errors.push('Select your board.');
  if (!subjectClean(draft.level)) errors.push('Select your class / level.');
  if (!subjectClean(draft.stream)) errors.push('Select your stream.');
  const picks = draft.picks || [];
  if (!picks.length) errors.push('Select at least one subject.');
  const seen = new Set();
  for (const pick of picks) {
    const key = subjectNormalizeName(pick.name);
    if (!key) errors.push('A selected subject has no name.');
    if (seen.has(key)) errors.push(`"${pick.name}" is selected twice.`);
    seen.add(key);
    if (!SUBJECT_SELECTION_TYPES.includes(pick.selectionType)) {
      errors.push(`Choose compulsory, optional or elective for "${pick.name}".`);
    }
  }
  return [...new Set(errors)];
}
// Build next state: reuse existing subjects by name (history kept),
// create new ones, archive previously-combined subjects now removed
// (never delete marks/notes/attendance/history).
function subjectApplyCombination(state, draft, idFactory) {
  const errors = subjectValidateDraft(draft);
  if (errors.length) return { errors, state: null };
  const next = JSON.parse(JSON.stringify(state));
  const previousIds = new Set(next.preferences?.subjectCombination?.subjectIds || []);
  const byName = new Map(next.subjects.map((s) => [subjectNormalizeName(s.name), s]));
  const subjectIds = [];
  const types = {};
  for (const pick of draft.picks) {
    let subject = byName.get(subjectNormalizeName(pick.name));
    if (!subject) {
      subject = {
        id: idFactory(), name: subjectClean(pick.name, 120), note: '',
        attended: 0, total: 0, marks: [], chapters: [], archived: false,
        code: '', category: subjectClean(pick.category || ''), teacher: '',
        description: '', credits: 0,
      };
      next.subjects.push(subject);
      byName.set(subjectNormalizeName(subject.name), subject);
    }
    subject.archived = false;
    subject.stream = subjectClean(draft.stream);
    subject.board = subjectClean(draft.board);
    subject.classYear = subjectClean(draft.level);
    subject.academicYear = subjectClean(draft.academicYear || '');
    subject.selectionType = pick.selectionType;
    if (pick.category && !subject.category) subject.category = subjectClean(pick.category);
    subjectIds.push(subject.id);
    types[subject.id] = pick.selectionType;
  }
  let archivedCount = 0;
  for (const subject of next.subjects) {
    if (previousIds.has(subject.id) && !subjectIds.includes(subject.id) && !subject.archived) {
      subject.archived = true; archivedCount += 1;
    }
  }
  const history = Array.isArray(next.preferences?.subjectCombination?.history)
    ? next.preferences.subjectCombination.history.slice(-9) : [];
  next.preferences = {
    ...next.preferences,
    subjectCombination: {
      country: subjectClean(draft.country), board: subjectClean(draft.board),
      institution: subjectClean(draft.institution || ''),
      level: subjectClean(draft.level), stream: subjectClean(draft.stream),
      academicYear: subjectClean(draft.academicYear || ''),
      subjectIds, types, history,
      catalogueVerified: false,
      updatedAt: new Date().toISOString(),
    },
  };
  next.profile = {
    ...next.profile,
    institution: subjectClean(draft.institution || '') || next.profile.institution,
    educationSystem: subjectClean(draft.board),
    className: subjectClean(draft.level),
    academicYear: subjectClean(draft.academicYear || '') || next.profile.academicYear,
    selectedSubjectIds: subjectIds.slice(0, 100),
  };
  return { errors: [], state: next, subjectIds, archivedCount };
}
function subjectArchiveYear(state, { academicYear = '', level = '' } = {}) {
  const next = JSON.parse(JSON.stringify(state));
  const combo = next.preferences?.subjectCombination || {};
  const ids = new Set(combo.subjectIds || []);
  let archivedCount = 0;
  for (const subject of next.subjects) {
    if ((ids.size ? ids.has(subject.id) : !subject.archived) && !subject.archived) {
      subject.archived = true; archivedCount += 1;
    }
  }
  const history = Array.isArray(combo.history) ? combo.history.slice(-9) : [];
  if (ids.size) history.push({ ...combo, history: undefined, archivedAt: new Date().toISOString() });
  next.preferences = {
    ...next.preferences,
    subjectCombination: {
      ...combo, subjectIds: [], types: {}, history,
      academicYear: subjectClean(academicYear), level: subjectClean(level) || combo.level || '',
      updatedAt: new Date().toISOString(),
    },
  };
  next.profile = {
    ...next.profile,
    academicYear: subjectClean(academicYear) || next.profile.academicYear,
    className: subjectClean(level) || next.profile.className,
    selectedSubjectIds: [],
  };
  return { state: next, archivedCount };
}
function subjectCombinationExport(state) {
  const combo = state.preferences?.subjectCombination || {};
  const byId = new Map((state.subjects || []).map((s) => [s.id, s]));
  return {
    app: 'INVICTUS', kind: 'subject-combination', version: 1,
    exportedAt: new Date().toISOString(), catalogueVerified: false,
    country: combo.country || '', board: combo.board || '',
    institution: combo.institution || '', level: combo.level || '',
    stream: combo.stream || '', academicYear: combo.academicYear || '',
    subjects: (combo.subjectIds || []).map((id) => byId.get(id)).filter(Boolean)
      .map((s) => ({
        name: s.name, code: s.code || '', category: s.category || '',
        stream: s.stream || '', board: s.board || '', classYear: s.classYear || '',
        semester: s.semester || '', credits: s.credits || 0,
        maxMarks: s.maxMarks ?? null, passMarks: s.passMarks ?? null,
        examType: s.examType || '', teacher: s.teacher || '',
        note: s.note || '', selectionType: s.selectionType || 'optional',
      })),
  };
}
function subjectParseCombinationImport(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { errors: ['That file is not valid JSON.'] }; }
  if (!data || data.kind !== 'subject-combination' || !Array.isArray(data.subjects)) {
    return { errors: ['That file is not an INVICTUS subject-combination export.'] };
  }
  if (data.subjects.length > 200) return { errors: ['Too many subjects in that file (max 200).'] };
  const draft = {
    country: subjectClean(data.country), board: subjectClean(data.board),
    institution: subjectClean(data.institution), level: subjectClean(data.level),
    stream: subjectClean(data.stream), academicYear: subjectClean(data.academicYear),
    picks: data.subjects.map((s) => ({
      name: subjectClean(s?.name, 120), category: subjectClean(s?.category),
      selectionType: SUBJECT_SELECTION_TYPES.includes(s?.selectionType) ? s.selectionType : 'optional',
    })),
  };
  const errors = subjectValidateDraft(draft);
  return errors.length ? { errors } : { errors: [], draft };
}
// Local guidance only — no cloud AI, no invented board rules.
function subjectRecommendations(draft) {
  const picks = draft.picks || [];
  const byType = (t) => picks.filter((p) => p.selectionType === t).map((p) => p.name);
  const notes = [];
  notes.push(`Your combination: ${picks.length} subject${picks.length === 1 ? '' : 's'} for ${draft.level || 'your class'} · ${draft.stream || 'your stream'} · ${draft.board || 'your board'}.`);
  if (byType('compulsory').length) notes.push(`Marked compulsory by you: ${byType('compulsory').join(', ')}. Confirm these with your school/college — INVICTUS cannot verify board rules.`);
  else notes.push('No subject is marked compulsory yet. Check your official subject list and mark compulsory subjects yourself.');
  if (byType('optional').length) notes.push(`Optional: ${byType('optional').join(', ')}. Optional subjects are the easiest to change later; changing archives the old subject and keeps its history.`);
  if (byType('elective').length) notes.push(`Elective: ${byType('elective').join(', ')}. Electives are good for interest/skill pathways; check timetable clashes with your college.`);
  const names = picks.map((p) => subjectNormalizeName(p.name));
  const has = (n) => names.includes(subjectNormalizeName(n));
  if (has('Accountancy') || has('Book Keeping & Accountancy')) notes.push('Pathway idea: Accountancy + Economics + Business Studies is a common commerce direction toward B.Com / CA / finance study. This is general guidance, not an official requirement.');
  if (has('Physics') && has('Chemistry') && has('Biology')) notes.push('Pathway idea: Physics + Chemistry + Biology is a common direction toward medical/life-science study. Check official eligibility for any course you target.');
  if (has('Physics') && has('Chemistry') && has('Mathematics')) notes.push('Pathway idea: Physics + Chemistry + Mathematics is a common direction toward engineering/technology study. Check official eligibility for any course you target.');
  if (!picks.some((p) => p.category === 'Language')) notes.push('No language subject is selected. Many boards/colleges require a language — please check your official list before saving.');
  if (picks.length > 8) notes.push('That is a heavy load. Make sure your timetable can really fit every subject before saving.');
  notes.push('Official board/college requirements always override this local guidance. The catalogue is unverified and fully customisable.');
  return notes;
}
function subjectDashboardRows(state, todayKey = '') {
  const combo = state.preferences?.subjectCombination || {};
  const ids = new Set(combo.subjectIds || []);
  const selected = (state.subjects || []).filter((s) =>
    ids.size ? ids.has(s.id) && !s.archived : !s.archived);
  return selected.map((subject) => {
    const marks = subject.marks || [];
    const avg = marks.length
      ? Number((marks.reduce((sum, m) => sum + (m.max ? (m.score / m.max) * 100 : 0), 0) / marks.length).toFixed(1))
      : null;
    return {
      subject, avg,
      attendancePct: subject.total ? Math.round((subject.attended / subject.total) * 100) : null,
      homeworkPending: (state.homework || []).filter((t) => t.subjectId === subject.id && !t.done).length,
      timetableCount: (state.timetable || []).filter((e) => e.subjectId === subject.id).length,
      notesCount: (state.notes || []).filter((n) => n.subjectId === subject.id).length,
      upcomingExams: (state.events || []).filter((e) =>
        e.subjectId === subject.id && (!todayKey || String(e.date || '') >= todayKey)).length,
      chaptersDone: (subject.chapters || []).filter((c) => c.done).length,
      chaptersTotal: (subject.chapters || []).length,
    };
  });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SUBJECT_BOARDS, SUBJECT_STREAMS, SUBJECT_LEVELS, SUBJECT_SELECTION_TYPES,
    SUBJECT_EXAM_TYPES, SUBJECT_CATALOGUE, subjectNormalizeName,
    subjectFilterCatalogue, subjectValidateDraft, subjectApplyCombination,
    subjectArchiveYear, subjectCombinationExport, subjectParseCombinationImport,
    subjectRecommendations, subjectDashboardRows,
  };
}
