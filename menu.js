// Step 15 — Menu bar, Main sections, Exams and Reports helpers.
// Pure logic over HARI's real saved records only. The Main sections
// grid follows HARI's photo layout (3 columns, dark cards) with
// original INVICTUS icons drawn in app.js — no copied assets, and
// every tile opens a real screen or a real deep-linked section.

const MENU_MAIN_SECTIONS = [
  { id: 'home', label: 'Home', tab: 'home', focusId: '' },
  { id: 'profile', label: 'Profile', tab: 'profile', focusId: '' },
  { id: 'subjects', label: 'Subjects', tab: 'academics', focusId: 'section-subjects' },
  { id: 'marksheets', label: 'Marksheets', tab: 'academics', focusId: 'section-marksheets' },
  { id: 'timetable', label: 'Timetable', tab: 'planner', focusId: 'section-planner-items', plannerFilter: 'class' },
  { id: 'attendance', label: 'Attendance', tab: 'academics', focusId: 'section-attendance' },
  { id: 'homework', label: 'Homework', tab: 'planner', focusId: 'section-planner-items', plannerFilter: 'homework' },
  { id: 'exams', label: 'Exams', tab: 'exams', focusId: '' },
  { id: 'calendar', label: 'Calendar', tab: 'planner', focusId: 'section-calendar', plannerFilter: 'all' },
  { id: 'goals', label: 'Goals', tab: 'goals', focusId: '' },
  { id: 'analytics', label: 'Analytics', tab: 'progress', focusId: '' },
  { id: 'reports', label: 'Reports', tab: 'reports', focusId: '' },
];

// Extra real screens reachable from the menu; the Step 33 bottom bar
// is Today/Academics/Planner/Life/More (master list).
const MENU_MORE_SECTIONS = [
  { id: 'planner', label: 'Planner', tab: 'planner', focusId: '', plannerFilter: 'all' },
  { id: 'notes', label: 'Notes + AI', tab: 'notes', focusId: '' },
  { id: 'life', label: 'Life + Focus', tab: 'life', focusId: '' },
  // Step 16: HARI's More list (Notifications, Tasks & Deadlines,
  // Target Calculator, Achievements, Backup & Sync, Settings,
  // Help & Support) lives on its own screen, opened from here and
  // from Profile.
  { id: 'more', label: 'More', tab: 'more', focusId: '' },
];

// Step 33: HARI master-list five sections. Existing screens/deep
// links are preserved: AI/Progress/Profile/etc. live under More/Menu.
const MENU_BOTTOM_NAV = [
  { id: 'today', label: 'Today', tab: 'home' },
  { id: 'academics', label: 'Academics', tab: 'academics' },
  { id: 'planner', label: 'Planner', tab: 'planner' },
  { id: 'life', label: 'Life', tab: 'life' },
  { id: 'more', label: 'More', tab: 'more' },
];

// Step 19 — ONE navigation model for sidebar (tablet/desktop),
// the mobile Menu sheet and active-state sync. Primary hierarchy
// A-J exactly as briefed; every item opens a real screen or a real
// deep-linked section, and captions say where it lands so Study vs
// Academics (both on the academics screen) are never confusing:
// Study = subjects/chapters, Academics = marksheets/target.
const NAV_PRIMARY = [
  { id: 'today', label: 'Today', caption: 'Your day at a glance', tab: 'home', focusId: '', icon: 'home' },
  { id: 'academics', label: 'Academics', caption: 'Subjects, marks, attendance', tab: 'academics', focusId: '', icon: 'subjects' },
  { id: 'planner', label: 'Planner', caption: 'Calendar, tasks, timetable', tab: 'planner', focusId: '', plannerFilter: 'all', icon: 'planner' },
  { id: 'life', label: 'Life', caption: 'Habits, finance, journal, focus', tab: 'life', focusId: '', icon: 'life' },
  { id: 'more', label: 'More', caption: 'AI, progress, profile, tools', tab: 'more', focusId: '', icon: 'more' },
];

// Organised "More": everything else real, grouped once, no repeats
// of the primary list and no generic duplicate links.
const NAV_MORE = [
  { id: 'invictus-ai', label: 'INVICTUS AI', caption: 'Assistant, tutor, notes', tab: 'notes', focusId: '', icon: 'ai' },
  { id: 'ai-study', label: 'AI Study System', caption: 'Assistant, notes, flashcards, quiz, tutor', tab: 'ai-study', focusId: '', icon: 'ai' },
  { id: 'global-edu', label: 'Global Education', caption: 'Country, board, class & 6 subjects', tab: 'global-edu', focusId: '', icon: 'subjects' },
  { id: 'progress', label: 'Progress', caption: 'Analytics & trends', tab: 'progress', focusId: '', icon: 'analytics' },
  { id: 'profile', label: 'Profile', caption: 'You & your account', tab: 'profile', focusId: '', icon: 'profile' },
  { id: 'notifications', label: 'Notifications', caption: 'Reminders in app', tab: 'notifications', focusId: '', icon: 'notifications' },
  { id: 'settings', label: 'Settings', caption: 'Theme, lock & preferences', tab: 'profile', focusId: 'section-settings', icon: 'settings' },
  { id: 'study', label: 'Study subjects', caption: 'Subjects & chapters', tab: 'academics', focusId: 'section-subjects', icon: 'subjects' },
  { id: 'attendance', label: 'Attendance', caption: 'Classes & threshold', tab: 'academics', focusId: 'section-attendance', icon: 'attendance' },
  { id: 'timetable-calendar', label: 'Timetable & Calendar', caption: 'Classes, events, month', tab: 'planner', focusId: 'section-calendar', plannerFilter: 'all', icon: 'calendar' },
  { id: 'subject-combination', label: 'My Subject Combination', caption: 'Board, class, stream & subjects', tab: 'academics', focusId: 'section-subject-combination', icon: 'subjects' },
  { id: 'exams', label: 'Exams', caption: 'Upcoming exams', tab: 'exams', focusId: '', icon: 'exams' },
  { id: 'goals', label: 'Goals', caption: 'Goals & achievements', tab: 'goals', focusId: '', icon: 'goals' },
  { id: 'reports', label: 'Reports', caption: 'Your real report', tab: 'reports', focusId: '', icon: 'reports' },
  { id: 'tasks-deadlines', label: 'Tasks & Deadlines', caption: 'Pending work first', tab: 'tasks-deadlines', focusId: '', icon: 'tasks-deadlines' },
  { id: 'backup-sync', label: 'Backup & Sync', caption: 'Export, import, rollback', tab: 'backup-sync', focusId: '', icon: 'backup-sync' },
  { id: 'help-support', label: 'Help & Support', caption: 'Install, offline, backup', tab: 'help-support', focusId: '', icon: 'help-support' },
  { id: 'wellness', label: 'Wellness', caption: 'Sleep, mood, water, exercise', tab: 'wellness', focusId: '', icon: 'wellness' },
  { id: 'inbox', label: 'Inbox', caption: 'Quick capture, sort later', tab: 'inbox', focusId: '', icon: 'inbox' },
  { id: 'tools', label: 'Tools', caption: 'Calculator and stopwatch', tab: 'tools', focusId: '', icon: 'tools' },
  { id: 'search', label: 'Search', caption: 'Search everything saved', tab: 'search', focusId: '', icon: 'search' },
  { id: 'saved', label: 'Saved', caption: 'Pinned and starred', tab: 'saved', focusId: '', icon: 'saved' },
  { id: 'recycle-bin', label: 'Recycle Bin', caption: 'Restore deleted items', tab: 'recycle-bin', focusId: '', icon: 'recycle-bin' },
  { id: 'master', label: 'Master Centre', caption: 'Routines, wishlist, vault & more', tab: 'master', focusId: 'section-master', icon: 'more' },
  { id: 'routines', label: 'Routines', caption: 'Morning & evening', tab: 'master', focusId: 'section-routines', icon: 'more' },
  { id: 'wishlist', label: 'Wishlist', caption: 'Things you want', tab: 'master', focusId: 'section-wishlist', icon: 'more' },
  { id: 'vault', label: 'Document Vault', caption: 'Metadata & links only', tab: 'master', focusId: 'section-vault', icon: 'more' },
  { id: 'priority-matrix', label: 'Priority Matrix', caption: 'Do / schedule / delegate / later', tab: 'master', focusId: 'section-matrix', icon: 'more' },
  { id: 'data-health', label: 'Data Health', caption: 'Backup, recovery, integrity', tab: 'master', focusId: 'section-health', icon: 'more' },
  { id: 'yearly-calendar', label: 'Yearly Calendar', caption: 'Your year at a glance', tab: 'master', focusId: 'section-yearly', icon: 'more' },
  { id: 'activity', label: 'Activity History', caption: 'What changed, when', tab: 'master', focusId: 'section-activity', icon: 'more' },
  { id: 'archive', label: 'Archive Centre', caption: 'Archived records', tab: 'master', focusId: 'section-archive', icon: 'more' },
  { id: 'debt', label: 'Debt Tracker', caption: 'Owe / owed to you', tab: 'master', focusId: 'section-debt', icon: 'more' },
  { id: 'clock', label: 'Alarm & World Clock', caption: 'Alarms and time zones', tab: 'master', focusId: 'section-clock', icon: 'more' },
  { id: 'meditation', label: 'Meditation', caption: 'Calm breathing timer', tab: 'master', focusId: 'section-meditation', icon: 'more' },
  { id: 'diagnostics', label: 'Diagnostics', caption: 'App & data checks', tab: 'master', focusId: 'section-diagnostics', icon: 'more' },
];

const NAV_ALL = [...NAV_PRIMARY, ...NAV_MORE];

// Which primary/secondary item represents a screen when navigation
// happened some other way (bottom bar, in-page button, Alerts).
const NAV_TAB_DEFAULT = {
  home: 'today', academics: 'academics', planner: 'planner',
  life: 'life', more: 'more', notes: 'invictus-ai',
  'ai-feature': 'invictus-ai', 'ai-study': 'ai-study', 'global-edu': 'global-edu', progress: 'progress', profile: 'profile',
  notifications: 'notifications', exams: 'exams', goals: 'goals',
  reports: 'reports', 'tasks-deadlines': 'tasks-deadlines',
  'backup-sync': 'backup-sync', 'help-support': 'help-support',
  wellness: 'wellness', inbox: 'inbox', tools: 'tools',
  search: 'search', saved: 'saved', 'recycle-bin': 'recycle-bin', master: 'master',
};

function navDefaultSectionId(tab) {
  return NAV_TAB_DEFAULT[tab] || '';
}

// Mobile bottom bar (Today/Academics/Planner/Life/More):
// which bottom tab lights up for a given screen. Screens with no
// bottom home return '' so nothing is highlighted incorrectly.
// AI feature screens light AI (previously nothing lit up).
function navBottomTab(tab) {
  return {
    home: 'home', academics: 'academics', planner: 'planner',
    'tasks-deadlines': 'planner', exams: 'planner',
    life: 'life', goals: 'life', wellness: 'life',
    more: 'more', notes: 'more', 'ai-feature': 'more', 'ai-study': 'more', 'global-edu': 'more',
    progress: 'more', profile: 'more', notifications: 'more',
    reports: 'more', 'backup-sync': 'more', 'help-support': 'more',
    inbox: 'more', tools: 'more', search: 'more', saved: 'more',
    'recycle-bin': 'more', master: 'more',
  }[tab] || '';
}

function menuSectionById(id) {
  return [...NAV_ALL, ...MENU_MAIN_SECTIONS, ...MENU_MORE_SECTIONS]
    .find((section) => section.id === id) || null;
}

const MENU_EXAM_WORDS = /\b(exam|exams|test|quiz|viva|practical|assessment)\b/i;

function menuIsExamEvent(event) {
  if (!event) return false;
  return String(event.type || '').toLocaleLowerCase() === 'exam' ||
    MENU_EXAM_WORDS.test(String(event.title || ''));
}

function menuIsExamTask(task) {
  if (!task || task.done) return false;
  return MENU_EXAM_WORDS.test(String(task.title || ''));
}

// Upcoming exams from real records only: events saved as exams (or
// clearly named as one) plus pending exam-named tasks/deadlines.
// Past marks are results, not upcoming exams, so they never appear.
function menuUpcomingExams(state, todayKey) {
  const events = (state?.events || [])
    .filter(menuIsExamEvent)
    .map((event) => ({
      id: `event:${event.id}`,
      title: event.title,
      subject: event.subject || '',
      dateKey: plannerValidDateKey(event.date) ? event.date : null,
      savedDateText: plannerValidDateKey(event.date) ? '' : (event.date || ''),
      timeLabel: plannerValidTime(event.startTime)
        ? `${event.startTime}${plannerValidTime(event.endTime) ? ` – ${event.endTime}` : ''}`
        : '',
      source: 'Event',
    }));
  const tasks = (state?.homework || [])
    .filter(menuIsExamTask)
    .map((task) => ({
      id: `task:${task.id}`,
      title: task.title,
      subject: task.subject || '',
      dateKey: plannerTaskDateKey(task),
      savedDateText: plannerTaskDateKey(task) ? '' : (task.due || ''),
      timeLabel: plannerValidTime(task.dueTime) ? task.dueTime : '',
      source: plannerTypeLabelSafe(task.kind),
    }));
  return [...events, ...tasks]
    .filter((exam) => !exam.dateKey || exam.dateKey >= todayKey)
    .sort((a, b) => {
      if (a.dateKey && b.dateKey) return a.dateKey.localeCompare(b.dateKey) ||
        a.title.localeCompare(b.title);
      if (a.dateKey) return -1;
      if (b.dateKey) return 1;
      return a.title.localeCompare(b.title);
    });
}

function plannerTypeLabelSafe(kind) {
  return { task: 'Task', homework: 'Homework', deadline: 'Deadline' }[kind] || 'Task';
}

// One honest report from real marks, attendance, homework and goals.
// No grading rule is assumed: percentages are plain score/max maths.
function menuBuildReport(state, todayKey) {
  const subjects = (state?.subjects || []).filter((s) => !s.archived);
  const rows = subjects.map((subject) => {
    const marks = subject.marks || [];
    const scored = marks.reduce((sum, mark) => sum + (Number(mark.score) || 0), 0);
    const max = marks.reduce((sum, mark) => sum + (Number(mark.max) || 100), 0);
    return {
      id: subject.id,
      name: subject.name,
      marksCount: marks.length,
      scored,
      max,
      averagePct: marks.length ? calcSubjectAverage(subject) : null,
      attendancePct: subject.total ? calcSubjectAttendancePct(subject) : null,
      attended: subject.attended || 0,
      totalClasses: subject.total || 0,
      syllabusPct: (subject.chapters || []).length
        ? calcSyllabusCompletion(subject) : null,
    };
  });
  const graded = rows.filter((row) => row.marksCount > 0);
  const homework = state?.homework || [];
  const goals = state?.goals || [];
  return {
    generatedFor: todayKey,
    name: state?.profile?.name || '',
    overallPct: graded.length ? calcOverallPercentage(subjects) : null,
    weakest: graded.length
      ? [...graded].sort((a, b) => a.averagePct - b.averagePct)[0] : null,
    strongest: graded.length
      ? [...graded].sort((a, b) => b.averagePct - a.averagePct)[0] : null,
    subjects: rows,
    attendance: calcOverallAttendance(subjects),
    homeworkDone: homework.filter((task) => task.done).length,
    homeworkTotal: homework.length,
    goalsDone: goals.filter((goal) =>
      Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)).length,
    goalsTotal: goals.length,
    upcomingExams: menuUpcomingExams(state, todayKey).length,
  };
}

function menuReportText(report) {
  const lines = [
    `INVICTUS Report — ${report.name || 'Student'}`,
    `Date: ${report.generatedFor}`,
    report.overallPct === null
      ? 'Overall average: no marks saved yet'
      : `Overall average: ${report.overallPct}%`,
    report.attendance.total
      ? `Attendance: ${report.attendance.pct}% (${report.attendance.attended}/${report.attendance.total})`
      : 'Attendance: no classes recorded yet',
    `Homework/tasks: ${report.homeworkDone}/${report.homeworkTotal} done`,
    `Goals: ${report.goalsDone}/${report.goalsTotal} reached`,
    `Upcoming exams: ${report.upcomingExams}`,
    '',
    'Subjects:',
  ];
  if (!report.subjects.length) lines.push('- No subjects saved yet');
  report.subjects.forEach((row) => {
    lines.push(`- ${row.name}: ${row.averagePct === null ? 'no marks yet'
      : `${row.averagePct}% (${row.scored}/${row.max}, ${row.marksCount} mark${row.marksCount === 1 ? '' : 's'})`}` +
      `${row.attendancePct === null ? '' : ` · attendance ${row.attendancePct}%`}` +
      `${row.syllabusPct === null ? '' : ` · syllabus ${row.syllabusPct}%`}`);
  });
  return lines.join('\n');
}
