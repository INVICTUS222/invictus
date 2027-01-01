// Steps 37-40 — INVICTUS AI Study System (Studley AI-inspired,
// ADD ONLY). Pure logic over HARI's own saved studyItems + existing
// subjects/notes/exams/planner data. No DOM, no network except the
// explicit secure-backend contract at the bottom.
//
// Honesty rules (same as ai.js):
// - Everything generated here is LOCAL and extractive/deterministic:
//   it rearranges HARI's own material, never invents facts, and is
//   labelled "Local" in the UI. It is never called cloud AI.
// - Real cloud answers / OCR / YouTube transcripts / downloadable
//   generated audio need HARI's own secure backend (existing
//   aiBackendUrl setting, key server-side only). Until that backend
//   answers, those routes say "provider required" — never faked.
// - Written-test grading here is a rubric/keyword ESTIMATE, never an
//   official examination result.

const STUDY_KINDS = ['material', 'studynote', 'flashcard', 'quiz',
  'quizResult', 'writtenTest', 'writtenResult', 'solved', 'examPlan',
  'podcast', 'conversation', 'studySession', 'folder', 'context',
  'studyPlan'];

const STUDY_COMMERCE_SUBJECTS = [
  'Book Keeping and Accountancy', 'Economics',
  'Organisation of Commerce and Management', 'Secretarial Practice',
  'English',
];

const STUDY_UPLOAD_MAX_BYTES = 8 * 1024 * 1024; // 8 MB hard cap
const STUDY_TEXT_MAX_CHARS = 9000; // per saved record (DB limits)
const STUDY_TEXT_EXTS = ['txt', 'md', 'markdown', 'csv', 'json',
  'html', 'htm', 'log'];
const STUDY_PROVIDER_EXTS = {
  pdf: 'PDF text extraction',
  doc: 'Word document extraction', docx: 'Word document extraction',
  ppt: 'PowerPoint extraction', pptx: 'PowerPoint extraction',
  png: 'Image OCR', jpg: 'Image OCR', jpeg: 'Image OCR',
  webp: 'Image OCR', heic: 'Image OCR',
  mp3: 'Audio transcription', m4a: 'Audio transcription',
  wav: 'Audio transcription', ogg: 'Audio transcription',
};
const STUDY_LOCAL_LABEL = 'Local generator — built from your own material on this phone. Not cloud AI.';
const STUDY_PROVIDER_TEXT = 'This needs a real AI provider through your own secure backend (Settings → Real AI backend). INVICTUS will not fake it. Your file is saved in the Study Library and can be processed as soon as a backend is connected.';
const STUDY_GRADING_LABEL = 'Estimate only — a local rubric/keyword check against your material. This is not an official examination result.';

function studyId(prefix) {
  return typeof plannerMakeId === 'function'
    ? plannerMakeId(prefix || 'study')
    : `${prefix || 'study'}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
function studyItems(state, kind) {
  const all = Array.isArray(state?.studyItems) ? state.studyItems : [];
  return kind ? all.filter((item) => item.kind === kind) : all;
}
function studyById(state, id) {
  return studyItems(state).find((item) => item.id === id) || null;
}
function studyUpsert(state, item, nowIso) {
  const stamp = nowIso || new Date().toISOString();
  const clean = { ...item, updatedAt: stamp,
    createdAt: item.createdAt || stamp };
  const exists = studyItems(state).some((row) => row.id === clean.id);
  return { ...state, studyItems: exists
    ? studyItems(state).map((row) => (row.id === clean.id ? clean : row))
    : [...studyItems(state), clean] };
}
function studyRemove(state, id) {
  return { ...state,
    studyItems: studyItems(state).filter((row) => row.id !== id) };
}
function studySubjectOptions(state) {
  const saved = (state?.subjects || []).filter((s) => !s.archived)
    .map((s) => ({ id: s.id, name: s.name }));
  const names = new Set(saved.map((s) => s.name.toLocaleLowerCase()));
  STUDY_COMMERCE_SUBJECTS.forEach((name) => {
    if (!names.has(name.toLocaleLowerCase())) {
      saved.push({ id: '', name });
    }
  });
  return saved;
}

// ---------- text utilities (extractive, deterministic) ----------
function studyCleanText(text, max = STUDY_TEXT_MAX_CHARS) {
  return String(text || '').replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    .trim().slice(0, max);
}
function studySentences(text) {
  return studyCleanText(text, 60000).replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim()).filter((s) => s.length >= 20);
}
const STUDY_STOP = new Set(('the a an and or of to in is are was were be been being for with on at by from as it its this that these those i you he she we they not but if then than so such into about between through after before when where which who whom what how why can could should would may might must shall will do does did done have has had having there here also more most other some any each every all both few own same only over under again further once during out up down off above below').split(' '));
function studyWords(text) {
  return String(text || '').toLocaleLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)
    .filter((w) => w.length > 3 && !STUDY_STOP.has(w));
}
function studyKeywords(text, limit = 12) {
  const freq = new Map();
  studyWords(text).forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
  return [...freq.entries()].sort((a, b) => b[1] - a[1] ||
    a[0].localeCompare(b[0])).slice(0, limit).map(([w]) => w);
}
function studyDefinitions(text) {
  const out = [];
  const seen = new Set();
  const push = (term, meaning) => {
    const t = String(term || '').trim().replace(/^[-*•\d.)\s]+/, '');
    const m = String(meaning || '').trim();
    if (t.length < 2 || t.length > 70 || m.length < 8 || m.length > 400) return;
    const key = t.toLocaleLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ term: t, meaning: m });
  };
  studyCleanText(text, 60000).split('\n').forEach((line) => {
    const colon = line.match(/^([^:]{2,70})\s*:\s*(.{8,400})$/);
    if (colon && !/^https?$/i.test(colon[1].trim())) {
      push(colon[1], colon[2]);
    }
    const dash = line.match(/^([^–—-]{2,70})\s*[–—-]\s*(.{8,400})$/);
    if (dash) push(dash[1], dash[2]);
  });
  studySentences(text).forEach((sentence) => {
    const m = sentence.match(/^([A-Z][A-Za-z0-9 &/()'’-]{1,60}?)\s+(is|are|means|refers to|is defined as|is called)\s+(.{8,300})$/);
    if (m) push(m[1], `${m[2]} ${m[3]}`.replace(/\.$/, ''));
  });
  return out.slice(0, 60);
}
function studyHeadings(text) {
  return studyCleanText(text, 60000).split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 3 && line.length <= 80 &&
      (/^#{1,6}\s+/.test(line) || /^[A-Z][A-Za-z0-9 &/()'’-]+$/.test(line) &&
        line.split(/\s+/).length <= 8 && !/[.!?]$/.test(line)))
    .map((line) => line.replace(/^#{1,6}\s+/, ''))
    .filter((line, i, arr) => arr.indexOf(line) === i).slice(0, 30);
}
function studySummary(text, maxSentences = 6) {
  const sentences = studySentences(text);
  if (!sentences.length) return [];
  const freq = new Map();
  sentences.forEach((s) => studyWords(s)
    .forEach((w) => freq.set(w, (freq.get(w) || 0) + 1)));
  const scored = sentences.map((s, i) => ({ s, i,
    score: studyWords(s).reduce((sum, w) => sum + (freq.get(w) || 0), 0) /
      Math.max(1, studyWords(s).length) }));
  return [...scored].sort((a, b) => b.score - a.score)
    .slice(0, maxSentences).sort((a, b) => a.i - b.i).map((row) => row.s);
}
function studyHash(text) {
  let h = 0;
  const s = String(text || '');
  for (let i = 0; i < s.length; i += 1) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
function studyShuffleDeterministic(list, seedText) {
  const out = [...list];
  let seed = studyHash(seedText) || 7;
  for (let i = out.length - 1; i > 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- notes generator (local extractive) ----------
function studyGenerateNotes(material) {
  const text = studyCleanText(material?.text || '', 60000);
  const definitions = studyDefinitions(text);
  const headings = studyHeadings(text);
  const keywords = studyKeywords(text, 14);
  const summary = studySummary(text, 6);
  const shortSummary = studySummary(text, 3);
  const sentences = studySentences(text);
  const topics = (headings.length ? headings : keywords.slice(0, 6))
    .map((topic) => {
      const needle = topic.toLocaleLowerCase();
      const lines = sentences.filter((s) =>
        s.toLocaleLowerCase().includes(needle.split(/\s+/)[0])).slice(0, 4);
      return { topic, lines };
    }).filter((row) => row.lines.length);
  const questions = [
    ...definitions.slice(0, 8).map((d) => `Define ${d.term}.`),
    ...headings.slice(0, 6).map((h) => `Explain: ${h}.`),
    ...keywords.slice(0, 4).map((k) =>
      `What is the importance of ${k} in this chapter?`),
  ].filter((q, i, arr) => arr.indexOf(q) === i).slice(0, 15);
  const title = material?.title || 'Study notes';
  const detailed = [
    `# ${title}`, '',
    '## Summary', ...summary.map((s) => `- ${s}`), '',
    '## Key concepts', ...keywords.map((k) => `- ${k}`), '',
    '## Definitions',
    ...(definitions.length
      ? definitions.map((d) => `- **${d.term}**: ${d.meaning}`)
      : ['- No definition lines found in the material. Add lines like “Term: meaning” and regenerate.']),
    '', '## Topic-wise notes',
    ...(topics.length
      ? topics.flatMap((row) => [`### ${row.topic}`,
          ...row.lines.map((line) => `- ${line}`), ''])
      : ['- Add headings to the material for topic-wise notes.']),
    '## Important questions',
    ...questions.map((q, i) => `${i + 1}. ${q}`),
  ].join('\n');
  const short = [
    `# ${title} — short revision`, '',
    ...shortSummary.map((s) => `- ${s}`), '',
    '## Must-know definitions',
    ...definitions.slice(0, 10).map((d) => `- **${d.term}**: ${d.meaning}`),
    '', `Keywords: ${keywords.join(', ')}`,
  ].join('\n');
  return { summary, shortSummary, definitions, headings, keywords,
    topics, questions, detailed: studyCleanText(detailed),
    short: studyCleanText(short),
    empty: !text };
}

// ---------- flashcards + spaced repetition ----------
function studyGenerateFlashcards(material, limit = 40) {
  const text = studyCleanText(material?.text || '', 60000);
  const cards = [];
  const seen = new Set();
  const push = (front, back, cardKind) => {
    const f = String(front || '').trim().slice(0, 300);
    const b = String(back || '').trim().slice(0, 600);
    if (!f || !b || seen.has(f.toLocaleLowerCase())) return;
    seen.add(f.toLocaleLowerCase());
    cards.push({ front: f, back: b, cardKind,
      difficulty: b.length > 160 ? 'hard' : b.length > 80 ? 'medium' : 'easy' });
  };
  studyDefinitions(text).forEach((d) => {
    push(`What is ${d.term}?`, d.meaning, 'definition');
    push(`_____ : ${d.meaning}`, d.term, 'cloze');
  });
  studySentences(text).slice(0, 40).forEach((sentence) => {
    const words = studyKeywords(sentence, 3);
    if (words.length && sentence.length <= 220) {
      const key = words[0];
      const cloze = sentence.replace(new RegExp(`\\b${key}\\b`, 'i'), '_____');
      if (cloze !== sentence) push(cloze, key, 'cloze');
    }
  });
  studyHeadings(text).forEach((h) => {
    const line = studySentences(text).find((s) =>
      s.toLocaleLowerCase().includes(h.toLocaleLowerCase().split(/\s+/)[0]));
    if (line) push(`Explain: ${h}`, line, 'qa');
  });
  return cards.slice(0, limit);
}
// SM-2-like scheduling. grade: 0 again, 1 hard, 2 good, 3 easy.
function studySrsNext(card, grade, todayKey) {
  const prevInterval = Number(card?.intervalDays) || 0;
  const prevEase = Number(card?.ease) || 2.5;
  const reps = Number(card?.reps) || 0;
  let interval; let ease = prevEase; let status;
  if (grade <= 0) { interval = 1; ease = Math.max(1.3, prevEase - 0.2); status = 'learning'; }
  else if (grade === 1) { interval = Math.max(1, Math.round(prevInterval * 1.2) || 1); ease = Math.max(1.3, prevEase - 0.15); status = 'learning'; }
  else if (grade === 2) { interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(3, Math.round(prevInterval * ease)); status = interval >= 21 ? 'known' : 'learning'; }
  else { interval = reps === 0 ? 4 : Math.max(4, Math.round(prevInterval * ease * 1.3)); ease = Math.min(2.8, prevEase + 0.15); status = interval >= 21 ? 'known' : 'learning'; }
  const due = typeof plannerAddDays === 'function'
    ? plannerAddDays(todayKey, interval) : todayKey;
  return { intervalDays: interval, ease: Math.round(ease * 100) / 100,
    reps: grade <= 0 ? 0 : reps + 1,
    lapses: (Number(card?.lapses) || 0) + (grade <= 0 ? 1 : 0),
    dueDate: due, status,
    mastery: Math.min(100, Math.round(
      (grade <= 0 ? 10 : 30 + interval * 3 + reps * 8))) };
}
function studyDueCards(state, todayKey) {
  return studyItems(state, 'flashcard')
    .filter((card) => !card.dueDate || card.dueDate <= todayKey)
    .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
}
function studyFlashcardStats(state, todayKey) {
  const cards = studyItems(state, 'flashcard');
  const byStatus = { known: 0, learning: 0, difficult: 0, new: 0 };
  cards.forEach((card) => {
    const key = card.status === 'known' ? 'known'
      : card.status === 'difficult' ? 'difficult'
      : card.reps ? 'learning' : 'new';
    byStatus[key] += 1;
  });
  return { total: cards.length, due: studyDueCards(state, todayKey).length,
    overdue: cards.filter((c) => c.dueDate && c.dueDate < todayKey).length,
    ...byStatus,
    masteryPct: cards.length ? Math.round(cards.reduce(
      (sum, c) => sum + (Number(c.mastery) || 0), 0) / cards.length) : null };
}

// ---------- quiz generator ----------
function studyGenerateQuiz(material, options = {}) {
  const limit = Math.min(30, Math.max(3, Number(options.limit) || 10));
  const difficulty = options.difficulty || 'mixed';
  const types = options.types?.length ? options.types
    : ['mcq', 'truefalse', 'fill', 'match'];
  const text = studyCleanText(material?.text || '', 60000);
  const definitions = studyDefinitions(text);
  const questions = [];
  const meanings = definitions.map((d) => d.meaning);
  definitions.forEach((d, index) => {
    if (questions.length >= limit) return;
    const type = types[index % types.length];
    if (type === 'mcq' && meanings.length >= 4) {
      const distractors = studyShuffleDeterministic(
        meanings.filter((m) => m !== d.meaning), d.term).slice(0, 3);
      const opts = studyShuffleDeterministic(
        [d.meaning, ...distractors], `${d.term}-opts`);
      questions.push({ qtype: 'mcq', difficulty: d.meaning.length > 140 ? 'hard' : 'medium',
        question: `What is ${d.term}?`, options: opts,
        answerIndex: opts.indexOf(d.meaning),
        explanation: `From your material: ${d.term} — ${d.meaning}` });
    } else if (type === 'truefalse') {
      const truthful = index % 2 === 0;
      const other = definitions[(index + 1) % definitions.length];
      questions.push({ qtype: 'truefalse', difficulty: 'easy',
        question: `True or false: ${d.term} — ${truthful ? d.meaning : (other?.meaning || d.meaning)}`,
        options: ['True', 'False'], answerIndex: truthful ? 0 : 1,
        explanation: `From your material: ${d.term} — ${d.meaning}` });
    } else if (type === 'fill') {
      questions.push({ qtype: 'fill', difficulty: 'medium',
        question: `Fill in the blank: _____ — ${d.meaning}`,
        options: [], answerText: d.term,
        explanation: `Answer: ${d.term}. From your material.` });
    }
  });
  if (types.includes('match') && definitions.length >= 4 &&
      questions.length < limit) {
    const pairs = definitions.slice(0, 4)
      .map((d) => ({ left: d.term, right: d.meaning }));
    questions.push({ qtype: 'match', difficulty: 'medium',
      question: 'Match the following terms with their meanings.',
      pairs, options: studyShuffleDeterministic(
        pairs.map((p) => p.right), 'match-opts'),
      explanation: pairs.map((p) => `${p.left} → ${p.right}`).join('; ') });
  }
  const filtered = difficulty === 'mixed' ? questions
    : questions.filter((q) => q.difficulty === difficulty);
  return (filtered.length >= 3 ? filtered : questions).slice(0, limit);
}
function studyCheckQuizAnswer(question, answer) {
  if (!question) return false;
  if (question.qtype === 'fill') {
    return String(answer || '').trim().toLocaleLowerCase() ===
      String(question.answerText || '').trim().toLocaleLowerCase();
  }
  if (question.qtype === 'match') {
    if (!Array.isArray(answer)) return false;
    return question.pairs.every((pair, i) => answer[i] === pair.right);
  }
  return Number(answer) === question.answerIndex;
}

// ---------- written tests ----------
function studyGenerateWrittenTest(material, options = {}) {
  const text = studyCleanText(material?.text || '', 60000);
  const definitions = studyDefinitions(text);
  const headings = studyHeadings(text);
  const sentences = studySentences(text);
  const count = Math.min(20, Math.max(3, Number(options.count) || 8));
  const kinds = options.kinds?.length ? options.kinds
    : ['short', 'definition', 'explain', 'difference', 'long', 'case'];
  const questions = [];
  const modelFor = (needle) => sentences.filter((s) =>
    s.toLocaleLowerCase().includes(String(needle).toLocaleLowerCase()
      .split(/\s+/)[0])).slice(0, 4).join(' ');
  definitions.slice(0, 8).forEach((d) => {
    if (kinds.includes('definition')) {
      questions.push({ qkind: 'definition', marks: 2,
        question: `Define ${d.term}.`, modelAnswer: d.meaning,
        keywords: studyKeywords(`${d.term} ${d.meaning}`, 6) });
    }
    if (kinds.includes('short')) {
      questions.push({ qkind: 'short', marks: 3,
        question: `Write a short note on ${d.term}.`,
        modelAnswer: modelFor(d.term) || d.meaning,
        keywords: studyKeywords(`${d.term} ${d.meaning}`, 8) });
    }
  });
  headings.slice(0, 6).forEach((h) => {
    if (kinds.includes('explain')) {
      questions.push({ qkind: 'explain', marks: 5,
        question: `Explain the concept: ${h}.`,
        modelAnswer: modelFor(h), keywords: studyKeywords(h, 6) });
    }
    if (kinds.includes('long')) {
      questions.push({ qkind: 'long', marks: 8,
        question: `Discuss in detail: ${h}. Give suitable points from the chapter.`,
        modelAnswer: modelFor(h), keywords: studyKeywords(h, 8) });
    }
  });
  if (kinds.includes('difference') && definitions.length >= 2) {
    for (let i = 0; i + 1 < definitions.length && i < 4; i += 2) {
      const a = definitions[i]; const b = definitions[i + 1];
      questions.push({ qkind: 'difference', marks: 4,
        question: `Distinguish between ${a.term} and ${b.term}.`,
        modelAnswer: `${a.term}: ${a.meaning} ${b.term}: ${b.meaning}`,
        keywords: studyKeywords(`${a.term} ${b.term}`, 6) });
    }
  }
  if (kinds.includes('case') && sentences.length) {
    questions.push({ qkind: 'case', marks: 5,
      question: `Case: ${sentences[0]} Based on your chapter, explain what concept this shows and why it matters.`,
      modelAnswer: sentences.slice(0, 3).join(' '),
      keywords: studyKeywords(sentences[0], 8) });
  }
  const picked = studyShuffleDeterministic(questions,
    material?.title || 'written').slice(0, count);
  return { questions: picked,
    totalMarks: picked.reduce((sum, q) => sum + q.marks, 0) };
}
function studyEvaluateWritten(question, answerText) {
  const answer = String(answerText || '').trim();
  const words = answer.split(/\s+/).filter(Boolean).length;
  const keywords = question?.keywords?.length ? question.keywords
    : studyKeywords(question?.modelAnswer || '', 8);
  const lower = answer.toLocaleLowerCase();
  const covered = keywords.filter((k) => lower.includes(k));
  const missing = keywords.filter((k) => !lower.includes(k));
  const coverage = keywords.length ? covered.length / keywords.length : 0;
  const expectedWords = Math.max(25, (question?.marks || 3) * 25);
  const lengthScore = Math.min(1, words / expectedWords);
  const structure = /[.!?]/.test(answer) && words >= 15 ? 1 : words >= 8 ? 0.6 : 0.2;
  const pct = Math.round((coverage * 0.6 + lengthScore * 0.25 +
    structure * 0.15) * 100);
  const marks = Math.round(((question?.marks || 0) * pct) / 100 * 2) / 2;
  return { pct, marks, words, covered, missing,
    feedback: [
      coverage >= 0.7 ? 'Good keyword coverage from the chapter.'
        : `Add these missing points: ${missing.slice(0, 5).join(', ') || 'key terms from the model answer'}.`,
      lengthScore >= 0.8 ? 'Answer length suits the marks.'
        : `Write more: about ${expectedWords} words expected for ${question?.marks || 3} marks (you wrote ${words}).`,
      structure >= 1 ? 'Clear sentences.' : 'Use complete sentences and separate points.',
    ],
    label: STUDY_GRADING_LABEL };
}

// ---------- AI Solve (local) ----------
function studySafeArithmetic(expression) {
  const clean = String(expression || '').replace(/,/g, '')
    .replace(/×/g, '*').replace(/÷/g, '/').trim();
  if (!clean || clean.length > 120 || !/^[0-9+\-*/().\s%]+$/.test(clean)) {
    return null;
  }
  // Tiny recursive-descent parser — never eval.
  let pos = 0;
  const peek = () => clean[pos];
  function skipSpaces() { while (peek() === ' ') pos += 1; }
  function parseExpr() {
    let value = parseTerm();
    skipSpaces();
    while (peek() === '+' || peek() === '-') {
      const op = clean[pos]; pos += 1;
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
      skipSpaces();
    }
    return value;
  }
  function parseTerm() {
    let value = parseFactor();
    skipSpaces();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = clean[pos]; pos += 1;
      const rhs = parseFactor();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('div0');
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
      skipSpaces();
    }
    return value;
  }
  function parseFactor() {
    while (peek() === ' ') pos += 1;
    if (peek() === '(') {
      pos += 1;
      const value = parseExpr();
      while (peek() === ' ') pos += 1;
      if (peek() !== ')') throw new Error('paren');
      pos += 1;
      return value;
    }
    if (peek() === '-') { pos += 1; return -parseFactor(); }
    if (peek() === '+') { pos += 1; return parseFactor(); }
    const match = clean.slice(pos).match(/^\d+(\.\d+)?/);
    if (!match) throw new Error('num');
    pos += match[0].length;
    return Number(match[0]);
  }
  try {
    const value = parseExpr();
    while (peek() === ' ') pos += 1;
    if (pos !== clean.length || !Number.isFinite(value)) return null;
    return Math.round(value * 10000) / 10000;
  } catch { return null; }
}
function studySearchMaterial(state, query, limit = 5) {
  const words = studyWords(query);
  if (!words.length) return [];
  const sources = [
    ...studyItems(state, 'material').map((m) => ({
      title: m.title, text: m.text || '', source: 'Study Library',
      subjectName: m.subjectName || '' })),
    ...studyItems(state, 'studynote').map((m) => ({
      title: m.title, text: m.body || '', source: 'Study notes',
      subjectName: m.subjectName || '' })),
    ...(state?.notes || []).map((n) => ({
      title: n.title || 'Note', text: n.body || '', source: 'Notes',
      subjectName: '' })),
  ];
  return sources.map((row) => {
    const lower = `${row.title} ${row.text}`.toLocaleLowerCase();
    const hits = words.filter((w) => lower.includes(w)).length;
    const lines = studySentences(row.text).filter((s) =>
      words.some((w) => s.toLocaleLowerCase().includes(w))).slice(0, 3);
    return { ...row, hits, lines };
  }).filter((row) => row.hits > 0 && row.lines.length)
    .sort((a, b) => b.hits - a.hits).slice(0, limit);
}
function studySolveLocal(state, question, subjectName = '') {
  const q = String(question || '').trim().slice(0, 1000);
  const steps = [];
  const arithmetic = q.match(/[\d][\d\s+\-*/().%×÷,]*[\d)]/);
  if (arithmetic && /[+\-*/×÷%]/.test(arithmetic[0])) {
    const value = studySafeArithmetic(arithmetic[0]);
    if (value !== null) {
      steps.push(`Step 1: Take the numbers from the question: ${arithmetic[0].trim()}`);
      steps.push('Step 2: Apply BODMAS — brackets first, then division/multiplication, then addition/subtraction.');
      steps.push(`Step 3: Answer = ${value}`);
      return { solved: true, kind: 'arithmetic', steps,
        concept: 'Order of operations (BODMAS).',
        alternatives: ['Check by doing the reverse operation.'] };
    }
  }
  const pct = q.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/i);
  if (pct) {
    const value = Math.round(Number(pct[1]) * Number(pct[2])) / 100;
    return { solved: true, kind: 'percentage',
      steps: [`Step 1: ${pct[1]}% means ${pct[1]}/100.`,
        `Step 2: (${pct[1]}/100) × ${pct[2]} = ${value}.`,
        `Step 3: Answer = ${value}`],
      concept: 'Percentage of a quantity.',
      alternatives: [`Also: 10% of ${pct[2]} is ${Number(pct[2]) / 10}; scale from there.`] };
  }
  const lower = q.toLocaleLowerCase();
  if (/journal|debit|credit|accounting equation|assets.*liabilit/.test(lower)) {
    steps.push('Step 1: Identify the two accounts affected by the transaction.');
    steps.push('Step 2: Classify each account — Personal, Real or Nominal.');
    steps.push('Step 3: Apply the rule: Personal — debit the receiver, credit the giver. Real — debit what comes in, credit what goes out. Nominal — debit expenses/losses, credit incomes/gains.');
    steps.push('Step 4: Write the journal entry with narration, and check total debit = total credit.');
    return { solved: true, kind: 'accountancy-method', steps,
      concept: 'Golden rules of accounting; accounting equation: Assets = Liabilities + Capital.',
      alternatives: ['Modern approach: Assets/Expenses increase on debit side; Liabilities/Capital/Income increase on credit side.'] };
  }
  const found = studySearchMaterial(state, q, 3);
  if (found.length) {
    found.forEach((row, i) => {
      steps.push(`From your material “${row.title}” (${row.source}):`);
      row.lines.forEach((line) => steps.push(`• ${line}`));
      if (i === 0) steps.push('Step-by-step: read the lines above, underline the key term, then write the answer in your own words using those points.');
    });
    return { solved: true, kind: 'material', steps,
      concept: `Related to ${subjectName || found[0].subjectName || 'your saved material'}.`,
      alternatives: [] };
  }
  return { solved: false, kind: 'none', steps: [
    'I could not solve this from your saved material, and no cloud AI backend is connected — so I will not invent an answer.',
    'Add the chapter material in Study Library (paste text or upload a text file), or connect your secure AI backend in Settings, then ask again.',
  ], concept: '', alternatives: [] };
}

// ---------- Study Assistant (local) ----------
function studyAssistantAnswer(state, query, options = {}) {
  const q = String(query || '').trim().slice(0, 1000);
  const mode = options.mode || 'normal'; // normal|simplify|eli10|steps
  const subjectName = options.subjectName || '';
  const chapter = options.chapter || '';
  if (!q) return { answered: false, text: 'Type your doubt first.' };
  const solve = studySolveLocal(state, q, subjectName);
  if (solve.solved && solve.kind !== 'material') {
    return { answered: true, source: 'local-solve',
      text: [...solve.steps, solve.concept ? `Concept: ${solve.concept}` : '']
        .filter(Boolean).join('\n') };
  }
  const scoped = `${subjectName} ${chapter} ${q}`;
  const found = studySearchMaterial(state, scoped, 3);
  if (found.length) {
    const lines = found.flatMap((row) => row.lines);
    let body;
    if (mode === 'eli10') {
      body = `Simple words: ${lines[0]}\nThink of it like this — the main idea is: ${studyKeywords(lines.join(' '), 4).join(', ')}. Read the example lines below slowly.`;
    } else if (mode === 'simplify') {
      body = `In short: ${studySummary(lines.join(' '), 2).join(' ')}`;
    } else if (mode === 'steps') {
      body = lines.map((line, i) => `Step ${i + 1}: ${line}`).join('\n');
    } else {
      body = lines.join('\n');
    }
    return { answered: true, source: 'material',
      text: `${body}\n\n(From your saved material: ${found.map((r) => r.title).join(', ')}. ${STUDY_LOCAL_LABEL})`,
      followUps: ['Explain like I’m 10', 'Give step-by-step',
        'Make flashcards from this', 'Quiz me on this'] };
  }
  const definitions = studyDefinitions(
    studyItems(state, 'material').map((m) => m.text || '').join('\n'));
  const term = definitions.find((d) =>
    q.toLocaleLowerCase().includes(d.term.toLocaleLowerCase()));
  if (term) {
    return { answered: true, source: 'material',
      text: `${term.term}: ${term.meaning}\n\n(${STUDY_LOCAL_LABEL})`,
      followUps: ['Make flashcards from this', 'Quiz me on this'] };
  }
  return { answered: false, source: 'none',
    text: `I cannot answer “${q}” from your saved material yet, and no cloud AI backend is connected — I will not invent an explanation.\n\nDo one of these:\n1. Add the chapter in Study Library (paste text / upload .txt or .md), then ask again.\n2. Connect your secure AI backend in Settings → Real AI backend for cloud answers.`,
    followUps: ['Open Study Library', 'Open Settings'] };
}
function studyRecommendations(state, todayKey) {
  const out = [];
  const due = studyDueCards(state, todayKey).length;
  if (due) out.push({ title: `Revise ${due} due flashcard${due === 1 ? '' : 's'}`,
    detail: 'Spaced repetition queue is ready.', module: 'flashcards' });
  const weak = typeof aiWeakSubjects === 'function'
    ? aiWeakSubjects(state).weakest[0] : null;
  if (weak) out.push({ title: `Focus on ${weak.name}`,
    detail: `Lowest average at ${weak.averagePct}%. Make notes/flashcards from its chapter material.`,
    module: 'notes' });
  const exams = typeof menuUpcomingExams === 'function'
    ? menuUpcomingExams(state, todayKey) : [];
  if (exams.length) out.push({ title: `Prepare for ${exams[0].title}`,
    detail: exams[0].dateKey ? `On ${exams[0].dateKey}. Open Exam Preparation for the revision plan.` : 'Open Exam Preparation.',
    module: 'exam' });
  if (!studyItems(state, 'material').length) {
    out.push({ title: 'Add your first chapter material',
      detail: 'Paste chapter text or upload a .txt/.md file — notes, flashcards and quizzes generate from it locally.',
      module: 'library' });
  }
  const quizResults = studyItems(state, 'quizResult');
  if (quizResults.length) {
    const last = quizResults[quizResults.length - 1];
    if (last.pct !== undefined && last.pct < 60) {
      out.push({ title: 'Retake your last quiz after revision',
        detail: `Last score ${last.pct}%. Revise weak topics first.`,
        module: 'quiz' });
    }
  }
  if (!out.length) out.push({ title: 'Ask the Study Assistant a doubt',
    detail: 'Answers come from your saved material, honestly labelled.',
    module: 'assistant' });
  return out.slice(0, 5);
}

// ---------- uploads ----------
function studyClassifyFile(name, sizeBytes) {
  const cleanName = String(name || '').trim();
  const ext = (cleanName.split('.').pop() || '').toLocaleLowerCase();
  if (!cleanName) return { route: 'reject', reason: 'No file name.' };
  if (Number(sizeBytes) > STUDY_UPLOAD_MAX_BYTES) {
    return { route: 'reject',
      reason: `File is larger than ${Math.round(STUDY_UPLOAD_MAX_BYTES / 1024 / 1024)} MB. Split it or paste the important text instead.` };
  }
  if (STUDY_TEXT_EXTS.includes(ext)) {
    return { route: 'text', ext,
      reason: 'Text file — INVICTUS extracts the text on this phone.' };
  }
  if (STUDY_PROVIDER_EXTS[ext]) {
    return { route: 'provider', ext, needs: STUDY_PROVIDER_EXTS[ext],
      reason: `${STUDY_PROVIDER_EXTS[ext]} needs your secure AI backend. The file details are saved in the library; nothing is faked.` };
  }
  return { route: 'reject', ext,
    reason: `“.${ext}” files are not supported. Use .txt/.md for instant local notes, or PDF/Word/PowerPoint/image/audio with a connected backend.` };
}
function studyExtractText(name, rawText) {
  const ext = (String(name || '').split('.').pop() || '').toLocaleLowerCase();
  let text = String(rawText || '');
  if (ext === 'html' || ext === 'htm') {
    text = text.replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, '\n')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  } else if (ext === 'json') {
    try {
      const parsed = JSON.parse(text);
      const collect = (value, out) => {
        if (typeof value === 'string') out.push(value);
        else if (Array.isArray(value)) value.forEach((v) => collect(v, out));
        else if (value && typeof value === 'object') {
          Object.values(value).forEach((v) => collect(v, out));
        }
        return out;
      };
      text = collect(parsed, []).join('\n');
    } catch { /* keep raw text */ }
  } else if (ext === 'csv') {
    text = text.split('\n').map((line) =>
      line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''))
        .filter(Boolean).join(': ')).join('\n');
  }
  const truncated = text.length > STUDY_TEXT_MAX_CHARS;
  return { text: studyCleanText(text), truncated,
    chars: Math.min(text.length, STUDY_TEXT_MAX_CHARS) };
}
function studyYoutubeId(url) {
  const match = String(url || '').match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  return match ? match[1] : '';
}

// ---------- exam preparation + study planner ----------
function studyExamReadiness(state, examPlan, todayKey) {
  const topics = examPlan?.topics || [];
  const done = topics.filter((t) => t.done).length;
  const syllabusPct = topics.length ? Math.round(done / topics.length * 100) : null;
  const quizResults = studyItems(state, 'quizResult')
    .filter((r) => !examPlan?.subjectName ||
      r.subjectName === examPlan.subjectName);
  const quizAvg = quizResults.length ? Math.round(
    quizResults.reduce((s, r) => s + (Number(r.pct) || 0), 0) /
    quizResults.length) : null;
  const cards = studyFlashcardStats(state, todayKey);
  const parts = [syllabusPct, quizAvg, cards.masteryPct]
    .filter((v) => v !== null && v !== undefined);
  return { syllabusPct, quizAvg, masteryPct: cards.masteryPct,
    readinessPct: parts.length
      ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null,
    topicsDone: done, topicsTotal: topics.length,
    daysLeft: examPlan?.examDate && typeof plannerAddDays === 'function'
      ? Math.round((new Date(`${examPlan.examDate}T00:00:00`) -
          new Date(`${todayKey}T00:00:00`)) / 86400000) : null };
}
function studyRevisionSchedule(state, examPlan, todayKey, minutesPerDay = 90) {
  const topics = (examPlan?.topics || []).filter((t) => !t.done);
  const readiness = studyExamReadiness(state, examPlan, todayKey);
  const days = readiness.daysLeft !== null && readiness.daysLeft > 0
    ? Math.min(readiness.daysLeft, 30) : 7;
  const perDay = Math.max(1, Math.ceil(topics.length / days));
  const plan = [];
  for (let day = 0; day < days && day * perDay < topics.length; day += 1) {
    const slice = topics.slice(day * perDay, (day + 1) * perDay);
    plan.push({ dateKey: plannerAddDays(todayKey, day),
      minutes: minutesPerDay,
      sessions: slice.map((topic) => ({
        title: `Revise: ${topic.title}`,
        subjectName: examPlan?.subjectName || '',
        minutes: Math.max(20, Math.round(minutesPerDay / slice.length)),
        kind: day >= days - 2 ? 'last-minute' : 'revision' })) });
  }
  if (!topics.length) {
    plan.push({ dateKey: todayKey, minutes: minutesPerDay, sessions: [{
      title: 'Mock test + flashcards revision',
      subjectName: examPlan?.subjectName || '', minutes: minutesPerDay,
      kind: 'mock' }] });
  }
  return plan;
}
function studyGeneratePlan(state, options = {}) {
  const todayKey = options.todayKey;
  const days = options.weekly ? 7 : 1;
  const minutesPerDay = Math.min(600, Math.max(30,
    Number(options.minutesPerDay) || 120));
  const exams = typeof menuUpcomingExams === 'function'
    ? menuUpcomingExams(state, todayKey) : [];
  const weak = typeof aiWeakSubjects === 'function'
    ? aiWeakSubjects(state).weakest : [];
  const incomplete = [];
  (state?.subjects || []).filter((s) => !s.archived).forEach((subject) => {
    (subject.chapters || []).filter((c) => !c.done).forEach((chapter) => {
      incomplete.push({ subjectName: subject.name,
        title: chapter.title || chapter.name || 'Chapter',
        weak: weak.some((w) => w.name === subject.name) });
    });
  });
  incomplete.sort((a, b) => Number(b.weak) - Number(a.weak));
  const due = studyDueCards(state, todayKey).length;
  const plan = [];
  let cursor = 0;
  for (let day = 0; day < days; day += 1) {
    const sessions = [];
    let remaining = minutesPerDay;
    if (due && day === 0) {
      sessions.push({ title: `Flashcard revision (${due} due)`,
        subjectName: '', minutes: Math.min(30, remaining), kind: 'srs' });
      remaining -= sessions[0].minutes;
    }
    if (exams.length && day === 0) {
      sessions.push({ title: `Exam prep: ${exams[0].title}`,
        subjectName: exams[0].subject || '',
        minutes: Math.min(45, remaining), kind: 'exam' });
      remaining -= sessions[sessions.length - 1].minutes;
    }
    while (remaining >= 25 && cursor < incomplete.length) {
      const item = incomplete[cursor]; cursor += 1;
      const minutes = Math.min(50, remaining);
      sessions.push({ title: `${item.subjectName}: ${item.title}`,
        subjectName: item.subjectName, minutes,
        kind: item.weak ? 'weak-topic' : 'chapter' });
      remaining -= minutes;
    }
    if (!sessions.length) {
      sessions.push({ title: 'Revision: read your study notes + one quiz',
        subjectName: '', minutes: Math.min(45, minutesPerDay),
        kind: 'revision' });
    }
    plan.push({ dateKey: plannerAddDays(todayKey, day), sessions,
      totalMinutes: sessions.reduce((s, x) => s + x.minutes, 0) });
  }
  return plan;
}

// ---------- podcast script (browser TTS reads this) ----------
function studyPodcastScript(material, twoHost = true) {
  const notes = studyGenerateNotes(material);
  const title = material?.title || 'your chapter';
  const lines = [];
  if (twoHost) {
    lines.push({ host: 'A', text: `Welcome to your INVICTUS audio lesson on ${title}.` });
    lines.push({ host: 'B', text: 'We will go point by point from your own material. Listen, pause, and repeat the key terms.' });
    notes.summary.forEach((line, i) => {
      lines.push({ host: i % 2 ? 'B' : 'A', text: line });
    });
    notes.definitions.slice(0, 8).forEach((d, i) => {
      lines.push({ host: i % 2 ? 'A' : 'B',
        text: `Key term: ${d.term}. It means: ${d.meaning}.` });
    });
    lines.push({ host: 'A', text: 'That is the lesson. Now try the flashcards and quiz for this chapter.' });
  } else {
    lines.push({ host: 'A', text: `Audio lesson: ${title}.` });
    notes.summary.forEach((line) => lines.push({ host: 'A', text: line }));
    notes.definitions.slice(0, 8).forEach((d) =>
      lines.push({ host: 'A', text: `${d.term}: ${d.meaning}.` }));
  }
  return lines.filter((line) => line.text && line.text.length > 3);
}

// ---------- analytics (actual saved data only) ----------
function studyAnalytics(state, todayKey) {
  const sessions = studyItems(state, 'studySession');
  const quizResults = studyItems(state, 'quizResult');
  const writtenResults = studyItems(state, 'writtenResult');
  const cards = studyFlashcardStats(state, todayKey);
  const focus = (state?.focusSessions || [])
    .filter((s) => s.mode === 'focus');
  const studyMinutes = Math.round(
    sessions.reduce((s, x) => s + (Number(x.minutes) || 0), 0) +
    focus.reduce((s, x) => s + (Number(x.durationSeconds) || 0) / 60, 0));
  const avg = (rows) => rows.length ? Math.round(
    rows.reduce((s, r) => s + (Number(r.pct) || 0), 0) / rows.length) : null;
  const bucket = (days) => {
    const start = plannerAddDays(todayKey, -(days - 1));
    const inRange = (iso) => {
      const key = String(iso || '').slice(0, 10);
      return key >= start && key <= todayKey;
    };
    return {
      sessions: sessions.filter((s) => inRange(s.createdAt)).length +
        focus.filter((s) => inRange(s.date)).length,
      quizzes: quizResults.filter((r) => inRange(r.createdAt)).length,
      quizAvg: avg(quizResults.filter((r) => inRange(r.createdAt))),
      written: writtenResults.filter((r) => inRange(r.createdAt)).length,
    };
  };
  const subjectRows = studySubjectOptions(state).map((subject) => {
    const quizzes = quizResults.filter((r) => r.subjectName === subject.name);
    const materialCount = studyItems(state, 'material')
      .filter((m) => m.subjectName === subject.name).length;
    const saved = (state?.subjects || []).find((s) => s.name === subject.name);
    const chapters = saved?.chapters || [];
    return { name: subject.name, quizAvg: avg(quizzes),
      quizzes: quizzes.length, materials: materialCount,
      chaptersDone: chapters.filter((c) => c.done).length,
      chaptersTotal: chapters.length };
  }).filter((row) => row.quizzes || row.materials || row.chaptersTotal);
  const graded = subjectRows.filter((r) => r.quizAvg !== null)
    .sort((a, b) => a.quizAvg - b.quizAvg);
  const suggestions = [];
  if (graded.length && graded[0].quizAvg < 60) {
    suggestions.push(`Weakest by quiz score: ${graded[0].name} (${graded[0].quizAvg}%). Revise its flashcards, then retake a quiz.`);
  }
  if (cards.due) suggestions.push(`${cards.due} flashcards are due — clear the daily queue to keep memory strong.`);
  if (!sessions.length && !focus.length) {
    suggestions.push('No study sessions recorded yet — start a Focus timer or log a study session.');
  }
  if (!quizResults.length) {
    suggestions.push('Take your first quiz from chapter material to unlock weak-topic analysis.');
  }
  return { studyMinutes, sessions: sessions.length + focus.length,
    completedSets: quizResults.length + writtenResults.length,
    quizAvg: avg(quizResults), writtenAvg: avg(writtenResults),
    quizCount: quizResults.length, writtenCount: writtenResults.length,
    cards, week: bucket(7), month: bucket(30), subjectRows,
    weakest: graded[0] || null,
    strongest: graded.length ? graded[graded.length - 1] : null,
    suggestions };
}

// ---------- personalisation context ----------
function studyContext(state) {
  const saved = studyItems(state, 'context')[0] || {};
  return {
    id: saved.id || 'study-context',
    kind: 'context', title: 'AI learning context',
    level: saved.level || state?.profile?.className || '',
    syllabus: saved.syllabus || state?.profile?.educationSystem || '',
    preferences: saved.preferences || '',
    weakTopics: saved.weakTopics || '',
    dailyMinutes: Number(saved.dailyMinutes) || 120,
    revisionPerDay: Number(saved.revisionPerDay) || 20,
    subjects: (state?.subjects || []).filter((s) => !s.archived)
      .map((s) => s.name),
    // Step 42: curriculum context from the education profile.
    education: state?.preferences?.educationProfile ? {
      country: state.preferences.educationProfile.countryName,
      region: state.preferences.educationProfile.region,
      board: state.preferences.educationProfile.boardName,
      boardStatus: state.preferences.educationProfile.boardStatus,
      grade: state.preferences.educationProfile.grade,
      stream: state.preferences.educationProfile.stream,
      medium: state.preferences.educationProfile.medium,
      subjects: (state.preferences.educationProfile.subjects || [])
        .map((s) => s.name),
      curriculumNote: state.preferences.educationProfile.boardStatus === 'verified'
        ? 'Board data verified.'
        : 'Reliable board syllabus information is not yet verified in INVICTUS; do not guess board-specific rules.',
    } : null,
    completedChapters: (state?.subjects || []).reduce((sum, s) =>
      sum + (s.chapters || []).filter((c) => c.done).length, 0),
  };
}

// Step 44: sanitised markdown-lite (escape first, then bold/code/
// lists/headings). No raw HTML ever passes through.
function studyMarkdownHtml(text, escapeFn) {
  const esc = escapeFn || ((v) => String(v).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;',
      '"': '&quot;', "'": '&#39;' }[c])));
  return esc(String(text || '')).split('\n').map((line) => {
    let html = line
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    if (/^#{1,3} /.test(html)) return `<strong>${html.replace(/^#{1,3} /, '')}</strong>`;
    if (/^[-*] /.test(html)) return `• ${html.slice(2)}`;
    return html;
  }).join('<br>');
}
// ---------- secure backend contract ----------
// POST {app, version, task, subject, chapter, mode, question,
// material} to HARI's own HTTPS backend (aiBackendUrl). The backend
// holds the provider key, verifies the Firebase user, rate-limits.
// Expected JSON reply: {answer: string} (or {text}). Anything else
// is an honest error. Material is sent ONLY after the UI shows a
// permission preview and HARI confirms.
function studyBackendPreview(task, payload) {
  const materialChars = String(payload?.material || '').length;
  return [
    `Task: ${task}`,
    payload?.subject ? `Subject: ${payload.subject}` : '',
    payload?.chapter ? `Chapter: ${payload.chapter}` : '',
    payload?.question ? `Question: ${String(payload.question).slice(0, 300)}` : '',
    materialChars ? `Material: ${materialChars} characters of your saved text will be sent to your backend.` : 'No material text will be sent.',
    'Your API key stays on your backend — it is never in this app.',
  ].filter(Boolean).join('\n');
}
async function studyBackendRequest(state, task, payload, fetchImpl, signal) {
  const url = String(state?.preferences?.aiBackendUrl || '').trim();
  if (!url || (typeof aiBackendUrlValid === 'function' &&
      !aiBackendUrlValid(url))) {
    return { ok: false, error: 'AI service is not configured yet.' };
  }
  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return { ok: false, error: 'Please check your internet connection.' };
  const controller = typeof AbortController === 'function'
    ? new AbortController() : null;
  if (signal && controller) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  const timer = controller
    ? setTimeout(() => controller.abort(), 45000) : null;
  try {
    const token = typeof InvictusAuth !== 'undefined' &&
      InvictusAuth.getIdToken ? await InvictusAuth.getIdToken() : null;
    const response = await doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ app: 'INVICTUS', version: 1, task,
        subject: payload?.subject || '', chapter: payload?.chapter || '',
        mode: payload?.mode || '', question: String(payload?.question || '').slice(0, 4000),
        material: String(payload?.material || '').slice(0, STUDY_TEXT_MAX_CHARS),
        educationProfile: state?.preferences?.educationProfile || null,
        history: Array.isArray(payload?.history) ? payload.history.slice(-10) : [],
        file: payload?.file || null }),
      signal: controller?.signal,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      return { ok: false, error: data?.error ||
        'AI is temporarily unavailable. Please try again.' };
    }
    const data = await response.json().catch(() => null);
    const answer = data?.answer || data?.text || '';
    if (!answer || typeof answer !== 'string') {
      return { ok: false, error: 'AI is temporarily unavailable. Please try again.' };
    }
    return { ok: true, answer: answer.slice(0, 9500) };
  } catch (error) {
    return { ok: false, error: error?.name === 'AbortError'
      ? 'AI is temporarily unavailable. Please try again.'
      : 'Please check your internet connection.' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
