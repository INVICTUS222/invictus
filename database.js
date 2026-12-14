const INVICTUS_STORAGE_KEY = 'invictus_vanilla_db_v1';

const DEFAULT_INVICTUS_DB = {
  profile: {
    name: 'Matt',
    classDivision: 'Class 11 · FYJC',
    institution: 'KES Shroff College',
    academicYear: '2026–27',
    educationSystem: 'Maharashtra State Board / HSC',
    gradingSystem: 'Percentage & 10-Point CGPA',
    targetPercentage: 85,
  },
  preferences: {
    darkMode: true,
    remindersEnabled: true,
  },
  streakDays: 9,
  completedPomodoros: 14,
  points: 1240,
  subjects: [
    {
      id: 'econ',
      name: 'Economics',
      attended: 26,
      total: 30,
      chapters: [
        { id: 'c1', title: 'Basic Concepts in Economics', tough: false, done: true },
        { id: 'c2', title: 'Money & Inflation', tough: true, done: true },
        { id: 'c3', title: 'Economy of Maharashtra', tough: false, done: false },
      ],
      marks: [
        { id: 'm1', exam: 'Unit Test 1', score: 82, max: 100 },
        { id: 'm2', exam: 'First Term', score: 86, max: 100 },
      ],
      note: 'Revise infrastructure metrics and inflation control tools.',
    },
    {
      id: 'ocm',
      name: 'Organisation of Commerce',
      attended: 24,
      total: 28,
      chapters: [
        { id: 'c4', title: 'Forms of Business Organisation', tough: false, done: true },
        { id: 'c5', title: 'Business Services & Insurance', tough: true, done: false },
      ],
      marks: [
        { id: 'm3', exam: 'Unit Test 1', score: 80, max: 100 },
        { id: 'm4', exam: 'Class Test', score: 85, max: 100 },
      ],
      note: 'Compare sole proprietorship, partnership, and joint stock company.',
    },
    {
      id: 'bk',
      name: 'Book-Keeping & Accountancy',
      attended: 22,
      total: 26,
      chapters: [
        { id: 'c6', title: 'Introduction to Book-Keeping', tough: false, done: true },
        { id: 'c7', title: 'Journal & Subsidiary Books', tough: true, done: false },
      ],
      marks: [
        { id: 'm5', exam: 'Unit Test 1', score: 78, max: 100 },
        { id: 'm6', exam: 'Ledger Test', score: 84, max: 100 },
      ],
      note: 'Practice debit/credit rules across nominal and real accounts.',
    },
  ],
  timetable: [
    { id: 't1', time: '08:30 – 09:20', title: 'Economics', tag: 'Class' },
    { id: 't2', time: '09:20 – 10:10', title: 'Book-Keeping & Accountancy', tag: 'Class' },
    { id: 't3', time: '10:10 – 10:30', title: 'Morning Break', tag: 'Break' },
    { id: 't4', time: '10:30 – 11:20', title: 'Organisation of Commerce', tag: 'Class' },
  ],
  homework: [
    { id: 'h1', subject: 'Economics', title: 'Chapter review questions on Money', due: 'Tomorrow', priority: 'High', done: false },
    { id: 'h2', subject: 'Book-Keeping & Accountancy', title: 'Journal entries practice set 3', due: 'In 2 days', priority: 'High', done: false },
    { id: 'h3', subject: 'Organisation of Commerce', title: 'Summary notes on insurance types', due: 'Friday', priority: 'Medium', done: true },
  ],
  events: [
    { id: 'ev1', date: 'Dec 16', title: 'Accountancy Practice Test', type: 'Exam' },
    { id: 'ev2', date: 'Dec 20', title: 'Revision Block', type: 'Study' },
    { id: 'ev3', date: 'Dec 25', title: 'Holiday', type: 'Holiday' },
  ],
  goals: [
    { id: 'g1', title: 'Complete 85% Term Syllabus', current: 72, target: 85 },
    { id: 'g2', title: '25 Study Hours This Month', current: 18, target: 25 },
  ],
  notifications: [
    { id: 'n1', text: 'Economics assignment due tomorrow', read: false },
    { id: 'n2', text: 'Overall attendance is above 85%', read: false },
  ],
};

function loadInvictusDb() {
  try {
    const raw = localStorage.getItem(INVICTUS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_INVICTUS_DB);
    return { ...structuredClone(DEFAULT_INVICTUS_DB), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_INVICTUS_DB);
  }
}

function saveInvictusDb(db) {
  try {
    localStorage.setItem(INVICTUS_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage write errors
  }
}

function resetInvictusDb() {
  localStorage.removeItem(INVICTUS_STORAGE_KEY);
  return structuredClone(DEFAULT_INVICTUS_DB);
}
