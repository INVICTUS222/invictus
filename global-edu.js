// Step 42 — Worldwide Education & Complete Curriculum Database +
// Advanced Student Education Profile & 6-Subject Selection.
// Pure data/logic (no DOM). Add-only: reuses Step 41 subject catalogue.
// HONESTY: board/subject/textbook data carries a verification status.
// Nothing is 'verified' without an official source. No invented
// subjects, textbooks, syllabus or board rules; no dummy links.

const EDU_MAX_SUBJECTS = 6;
const EDU_STATUSES = ['verified', 'partially-verified',
  'awaiting-verification', 'not-yet-supported'];
const EDU_STATUS_LABELS = {
  'verified': 'Verified',
  'partially-verified': 'Partially verified',
  'awaiting-verification': 'Awaiting verification',
  'not-yet-supported': 'Not yet supported',
};
const EDU_SUBJECT_GROUPS = ['Compulsory', 'Core', 'Optional',
  'Elective', 'Vocational', 'Additional'];
const EDU_LEVELS = [
  { id: 'level-kindergarten', name: 'Kindergarten / Pre-primary' },
  { id: 'level-primary', name: 'Primary education' },
  { id: 'level-elementary', name: 'Elementary education' },
  { id: 'level-middle', name: 'Middle school' },
  { id: 'level-secondary', name: 'Secondary education' },
  { id: 'level-higher-secondary', name: 'Higher / Senior secondary' },
  { id: 'level-undergraduate', name: 'Undergraduate' },
  { id: 'level-postgraduate', name: 'Postgraduate' },
  { id: 'level-vocational', name: 'Vocational education' },
  { id: 'level-technical', name: 'Technical education' },
];
const EDU_GRADES = [
  'Nursery', 'KG / Kindergarten',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`),
  ...Array.from({ length: 13 }, (_, i) => `Year ${i + 1}`),
  'GCSE', 'IGCSE', 'AS Level', 'A Level',
  'IB PYP', 'IB MYP', 'IB Diploma Programme', 'IB Career-related Programme',
  'Diploma', 'Undergraduate Year 1', 'Undergraduate Year 2',
  'Undergraduate Year 3', 'Undergraduate Year 4', 'Postgraduate', 'Other',
].map((name, i) => ({ id: `grade-${i}`, name }));
const EDU_STREAMS = ['Commerce', 'Science', 'Arts / Humanities',
  'General / Other', 'Vocational', 'Technical', 'Languages',
  'Not applicable yet'];
const EDU_MEDIUMS = ['English', 'Hindi', 'Marathi', 'Urdu', 'Gujarati',
  'Bengali', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Punjabi',
  'Odia', 'Assamese', 'Sanskrit', 'Arabic', 'French', 'German',
  'Spanish', 'Portuguese', 'Mandarin Chinese', 'Japanese', 'Korean',
  'Other / custom'];
// Suggested example combinations (brief examples only — NOT board rules).
const EDU_EXAMPLE_COMBOS = {
  Commerce: ['English', 'Book Keeping & Accountancy', 'Economics',
    'Organisation of Commerce & Management', 'Secretarial Practice',
    'Mathematics'],
  Science: ['English', 'Physics', 'Chemistry', 'Mathematics',
    'Biology', 'Computer Science'],
  'Arts / Humanities': ['English', 'History', 'Geography',
    'Political Science', 'Psychology', 'Sociology'],
};
// Textbook seed: ONLY verifiable records. Unknown fields stay blank
// with awaiting-verification status. Authorised links only.
const EDU_TEXTBOOKS = [{
  id: 'textbook-mh-sp-xi',
  title: 'Secretarial Practice — Standard XI',
  subject: 'Secretarial Practice', countryCode: 'IN',
  region: 'Maharashtra', boardId: 'board-in-msbshe-maharashtra',
  boardName: 'Maharashtra State Board (MSBSHSE)',
  grade: 'Class 11', stream: 'Commerce', medium: 'English',
  author: '', publisher: 'Maharashtra State Bureau of Textbook Production and Curriculum Research',
  edition: '', year: '', isbn: '', coverUrl: '', officialUrl: '',
  pdfUrl: '', referenceBooks: [], practiceBooks: [], workbooks: [],
  pastPapers: [], status: 'partially-verified',
  source: "HARI's own textbook PDF (Maharashtra State Bureau, Secretarial Practice Standard XI); edition/ISBN not yet verified.",
  chapters: ['Secretary', 'Joint Stock Company',
    'Formation of a company', 'Documents related to formation',
    'Members', 'Directors and Key Managerial Personnel',
    'Company Meetings-I', 'Company Meetings-II',
    'Business Communication Skills of Secretary',
    'Correspondence with Directors', 'Correspondence with Banks',
    'Correspondence with Statutory Authorities'],
}];
// Entity registry (scalable schema; seed data grows by verification).
const EDU_ENTITIES = ['Countries', 'Regions', 'EducationBoards',
  'Qualifications', 'AcademicLevels', 'Grades', 'Streams', 'Subjects',
  'SubjectCombinations', 'CurriculumVersions', 'Syllabus', 'Textbooks',
  'Publishers', 'Authors', 'Chapters', 'LearningResources',
  'Examinations', 'StudentCurriculumSelections'];

function eduClean(v, max = 200) {
  return String(v ?? '').trim().slice(0, max);
}
function eduNorm(v) {
  return eduClean(v).toLocaleLowerCase().replace(/\s+/g, ' ');
}
function eduCountry(code) {
  return EDU_COUNTRIES.find((c) => c.code === code) || null;
}
function eduRegionsFor(code) {
  return EDU_REGIONS[code] || [];
}
function eduSearchCountries(query = '', limit = 40) {
  const q = eduNorm(query);
  return EDU_COUNTRIES
    .filter((c) => !q || eduNorm(c.name).includes(q) ||
      c.code.toLocaleLowerCase() === q)
    .slice(0, limit);
}
// Boards relevant to a country (+region): national/state boards of the
// country plus international boards. Other countries without seeded
// boards return international boards only, honestly labelled.
function eduBoardsFor(countryCode, region = '') {
  const out = [];
  for (const b of EDU_BOARDS) {
    if (b.scope === 'international') { out.push(b); continue; }
    if (b.countryCode !== countryCode) continue;
    if (b.scope === 'state' && region && b.region !== region) continue;
    out.push(b);
  }
  const rank = { state: 0, national: 1, international: 2 };
  return out.sort((a, b) => (rank[a.scope] - rank[b.scope]) ||
    a.name.localeCompare(b.name));
}
function eduSearchBoards(query = '', countryCode = '', region = '',
  limit = 60) {
  const q = eduNorm(query);
  return eduBoardsFor(countryCode, region)
    .filter((b) => !q || eduNorm(b.name).includes(q) ||
      eduNorm(b.abbreviation).includes(q) ||
      eduNorm(b.region).includes(q))
    .slice(0, limit);
}
function eduBoardById(id) {
  return EDU_BOARDS.find((b) => b.id === id) || null;
}
// --- 6-subject selection rules (UI + save layer both enforce) ---
function eduValidateSubjectSelection(picks, { draft = false } = {}) {
  const errors = [];
  if (!Array.isArray(picks)) return ['Subjects must be a list.'];
  if (!draft && picks.length < 1) {
    errors.push('Select at least 1 subject.');
  }
  if (picks.length > EDU_MAX_SUBJECTS) {
    errors.push('You have selected the maximum of 6 subjects.');
  }
  const seen = new Set();
  for (const pick of picks) {
    const name = eduClean(pick?.name, 120);
    if (!name) errors.push('A selected subject has no name.');
    const key = eduNorm(name);
    if (seen.has(key)) errors.push(`"${name}" is selected twice.`);
    seen.add(key);
    if (pick?.group && !EDU_SUBJECT_GROUPS.includes(pick.group)) {
      errors.push(`"${name}" has an unknown subject group.`);
    }
  }
  return [...new Set(errors)];
}
// Toggle one subject; a seventh is refused with the exact message and
// nothing is silently removed.
function eduToggleSubject(picks, name, group = 'Core') {
  const clean = eduClean(name, 120);
  const key = eduNorm(clean);
  const existing = picks.findIndex((p) => eduNorm(p.name) === key);
  if (existing >= 0) {
    return { picks: picks.filter((_, i) => i !== existing),
      changed: true, message: '' };
  }
  if (picks.length >= EDU_MAX_SUBJECTS) {
    return { picks, changed: false,
      message: 'You have selected the maximum of 6 subjects.' };
  }
  return { picks: [...picks, { name: clean, group }],
    changed: true, message: '' };
}
function eduValidateEducationProfile(profile) {
  const errors = [];
  if (!profile || typeof profile !== 'object') {
    return ['Education profile is missing.'];
  }
  if (!eduCountry(profile.countryCode)) {
    errors.push('Select your country.');
  }
  if (!eduClean(profile.boardId) && !eduClean(profile.boardName)) {
    errors.push('Select your education board.');
  }
  if (profile.boardId && !eduBoardById(profile.boardId) &&
      !profile.boardRequested) {
    errors.push('That board is not in the verified directory. Request it instead of selecting it as verified.');
  }
  if (!eduClean(profile.grade)) errors.push('Select your class / grade.');
  errors.push(...eduValidateSubjectSelection(profile.subjects || []));
  return [...new Set(errors)];
}
// Save layer: rejects >6 even if UI is bypassed. Reuses/creates real
// subject records (history kept, removed combo subjects archived by
// existing combination logic), stores profile in preferences.
function eduApplyEducationProfile(state, profile, idFactory) {
  const errors = eduValidateEducationProfile(profile);
  if (errors.length) return { errors, state: null };
  const board = eduBoardById(profile.boardId);
  const picks = (profile.subjects || []).map((p) => ({
    name: eduClean(p.name, 120),
    category: (typeof subjectCatalogueEntry === 'function'
      ? subjectCatalogueEntry(p.name)?.category : '') || '',
    selectionType: p.group === 'Compulsory' ? 'compulsory'
      : p.group === 'Elective' ? 'elective' : 'optional',
    group: EDU_SUBJECT_GROUPS.includes(p.group) ? p.group : 'Core',
  }));
  let next = JSON.parse(JSON.stringify(state));
  if (typeof subjectApplyCombination === 'function') {
    const applied = subjectApplyCombination(next, {
      country: eduCountry(profile.countryCode)?.name || '',
      board: board ? `${board.name} (${board.abbreviation})`
        : eduClean(profile.boardName),
      institution: eduClean(profile.institution || ''),
      level: eduClean(profile.grade),
      stream: eduClean(profile.stream || 'General / Other'),
      academicYear: eduClean(profile.academicYear || ''),
      picks,
    }, idFactory);
    if (applied.errors?.length) return { errors: applied.errors, state: null };
    next = applied.state;
  }
  const subjectIds = picks.map((pick) => next.subjects.find((s) =>
    eduNorm(s.name) === eduNorm(pick.name))?.id).filter(Boolean);
  next.preferences = {
    ...next.preferences,
    educationProfile: {
      version: 1,
      countryCode: profile.countryCode,
      countryName: eduCountry(profile.countryCode)?.name || '',
      region: eduClean(profile.region || ''),
      city: eduClean(profile.city || ''),
      boardId: board ? board.id : '',
      boardName: board ? board.name : eduClean(profile.boardName),
      boardAbbreviation: board ? board.abbreviation : '',
      boardStatus: board ? board.status : 'awaiting-verification',
      boardRequested: Boolean(profile.boardRequested),
      level: eduClean(profile.level || ''),
      grade: eduClean(profile.grade),
      academicYear: eduClean(profile.academicYear || ''),
      stream: eduClean(profile.stream || ''),
      curriculum: eduClean(profile.curriculum || ''),
      medium: eduClean(profile.medium || ''),
      qualification: eduClean(profile.qualification || ''),
      subjects: picks.map((p, i) => ({ name: p.name, group: p.group,
        subjectId: subjectIds[i] || '' })),
      subjectIds,
      updatedAt: new Date().toISOString(),
    },
  };
  next.profile = {
    ...next.profile,
    className: eduClean(profile.grade) || next.profile.className,
    academicYear: eduClean(profile.academicYear || '') ||
      next.profile.academicYear,
    educationSystem: board
      ? `${board.abbreviation} · ${eduCountry(profile.countryCode)?.name || ''}`
      : next.profile.educationSystem,
    selectedSubjectIds: subjectIds,
  };
  return { errors: [], state: next };
}
function eduProfile(state) {
  return state?.preferences?.educationProfile || null;
}
function eduRequestBoard(state, request) {
  const name = eduClean(request?.boardName, 160);
  if (!name) return { errors: ['Type the board name.'], state: null };
  const next = JSON.parse(JSON.stringify(state));
  const list = Array.isArray(next.preferences?.boardRequests)
    ? next.preferences.boardRequests : [];
  if (list.some((r) => eduNorm(r.boardName) === eduNorm(name) &&
      r.countryCode === request.countryCode)) {
    return { errors: ['That board request is already saved.'], state: null };
  }
  list.push({
    id: `board-request-${Date.now()}`,
    boardName: name, countryCode: eduClean(request.countryCode, 4),
    region: eduClean(request.region || ''),
    note: eduClean(request.note || '', 300),
    status: 'awaiting-verification',
    requestedAt: new Date().toISOString(),
  });
  next.preferences = { ...next.preferences,
    boardRequests: list.slice(-50) };
  return { errors: [], state: next };
}
// Global search across countries/regions/boards/subjects/textbooks.
function eduGlobalSearch(query = '', limit = 40) {
  const q = eduNorm(query);
  if (!q) return [];
  const out = [];
  for (const c of EDU_COUNTRIES) {
    if (eduNorm(c.name).includes(q)) {
      out.push({ kind: 'Country', label: c.name, detail: c.code });
    }
  }
  for (const [code, regions] of Object.entries(EDU_REGIONS)) {
    for (const region of regions) {
      if (eduNorm(region).includes(q)) {
        out.push({ kind: 'State / Region', label: region,
          detail: eduCountry(code)?.name || code });
      }
    }
  }
  for (const b of EDU_BOARDS) {
    if (eduNorm(b.name).includes(q) ||
        eduNorm(b.abbreviation).includes(q)) {
      out.push({ kind: 'Education board',
        label: `${b.name} (${b.abbreviation})`,
        detail: `${b.region || eduCountry(b.countryCode)?.name || 'International'} · ${EDU_STATUS_LABELS[b.status]}` });
    }
  }
  if (typeof subjectSearchCatalogue === 'function') {
    for (const s of subjectSearchCatalogue(query, { limit: 15 })) {
      out.push({ kind: 'Subject', label: s.name, detail: s.category });
    }
  }
  for (const t of EDU_TEXTBOOKS) {
    if (eduNorm(t.title).includes(q) || eduNorm(t.subject).includes(q) ||
        eduNorm(t.publisher).includes(q)) {
      out.push({ kind: 'Textbook', label: t.title,
        detail: `${t.subject} · ${t.grade} · ${EDU_STATUS_LABELS[t.status]}` });
    }
  }
  return out.slice(0, limit);
}
function eduCoverageSummary() {
  const byStatus = Object.fromEntries(EDU_STATUSES.map((s) => [s, 0]));
  for (const b of EDU_BOARDS) byStatus[b.status] += 1;
  const indiaStates = new Set(EDU_BOARDS
    .filter((b) => b.countryCode === 'IN' && b.scope === 'state')
    .map((b) => b.region));
  return {
    countries: EDU_COUNTRIES.length,
    regions: Object.values(EDU_REGIONS)
      .reduce((sum, list) => sum + list.length, 0),
    regionCountries: Object.keys(EDU_REGIONS).length,
    boards: EDU_BOARDS.length,
    byStatus,
    indiaStatesCovered: EDU_INDIA_STATES
      .filter((s) => indiaStates.has(s)).length,
    indiaUtsCovered: EDU_INDIA_UTS
      .filter((s) => indiaStates.has(s)).length,
    textbooks: EDU_TEXTBOOKS.length,
    subjects: typeof SUBJECT_CATALOGUE !== 'undefined'
      ? SUBJECT_CATALOGUE.length : 0,
  };
}
function eduTextbooksFor(profile) {
  if (!profile) return [];
  const names = new Set((profile.subjects || [])
    .map((s) => eduNorm(s.name)));
  return EDU_TEXTBOOKS.filter((t) =>
    t.countryCode === profile.countryCode &&
    (!t.region || !profile.region || t.region === profile.region) &&
    names.has(eduNorm(t.subject)));
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EDU_MAX_SUBJECTS, EDU_STATUSES, EDU_STATUS_LABELS,
    EDU_SUBJECT_GROUPS, EDU_LEVELS, EDU_GRADES, EDU_STREAMS, EDU_MEDIUMS,
    EDU_EXAMPLE_COMBOS, EDU_TEXTBOOKS, EDU_ENTITIES, eduCountry,
    eduRegionsFor, eduSearchCountries, eduBoardsFor, eduSearchBoards,
    eduBoardById, eduValidateSubjectSelection, eduToggleSubject,
    eduValidateEducationProfile, eduApplyEducationProfile, eduProfile,
    eduRequestBoard, eduGlobalSearch, eduCoverageSummary,
    eduTextbooksFor };
}
