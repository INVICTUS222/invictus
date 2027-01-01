let state = null;
let confirmedState = null;
let activeTab = 'home';
let selectedSubjectId = '';
let subjectSearchQuery = '';
let academicIntervalKey = 'all';
let targetCalc = { targetPct: '', currentScore: '', currentMax: '', remainingMax: '', result: null, error: '', touched: false };
let plannerMonth = '';
let plannerSelectedDate = '';
let plannerQuickOpen = false;
let plannerQuickType = 'task';
let plannerFilter = 'all';
let plannerView = 'day'; // Step 20: day | week | month
let attendanceMonth = '';
let gradingDraft = null; // null = show saved rule
let plannerDraft = { title: '', date: '', time: '', endTime: '', subjectId: '', subjectName: '', priority: 'Medium', subtasks: '', room: '', teacher: '', classKind: 'class', classRecurrence: 'weekly', taskRecurrence: 'none' };
let plannerAttachment = null;
let plannerEditing = null; // {type,id} Step 29 edit-in-place
let editingMarkId = '';
let attendanceDate = '';
let noteSubjectFilter = '';
let noteAttachment = null;
let plannerSearchQuery = '';
let plannerPriorityFilter = '';
let noteSearchQuery = '';
let noteTagFilter = '';
let editingNoteId = '';
let noteDraft = { title: '', body: '', tags: '', subjectId: '', subjectName: '', pinned: false };
let dailyNoteDate = '';
let dailyDraft = '';
let dailyDraftTouched = false;
let quickCreateDraft = '';
let assistantPanel = 'plan';
let assistantDraft = '';
let assistantReply = '';
// Step 14 chat/voice UI state. The thread is session-only on purpose:
// commands and replies are not saved as fake chat history. Voice state
// mirrors the real Web Speech API lifecycle; no audio is ever stored.
let chatThread = [];
let chatSearchQuery = '';
let voiceState = 'idle'; // idle | listening | error | unsupported
let voiceMessage = '';
let voiceInterim = '';
let voiceRecognition = null;
let progressPeriod = 'week';
let editingGoalId = '';
let goalDraft = { title: '', current: '0', target: '', unit: '', targetDate: '', category: '' };
let lifeTimer = {
  mode: 'focus', minutes: 25, remainingSeconds: 25 * 60,
  running: false, endsAt: null, startedAt: null, sessionId: null,
  label: '', subjectId: '', subjectName: '',
};
let lifeTimerInterval = null;
let lifeTimerFinishing = false;
let editingHabitId = '';
let habitDraft = { title: '', note: '', targetDaysPerWeek: '7' };
let expenseMonth = '';
let editingExpenseId = '';
let expenseDraft = { kind: 'expense', title: '', amount: '', category: '', date: '', note: '', accountId: '' };
let budgetDraft = null;
let journalDate = '';
let journalDraft = '';
let journalDraftTouched = false;
let databaseRevision = 0;
let appStatusMessage = '';
let appStatusIsError = false;
let appCommitQueue = Promise.resolve();
let appCommitGeneration = 0; // Step 27: invalidates queued commits after a failed save
let pendingExternalReload = false;
let recoveryInfo = null;
let startupError = null;
// Step 11 onboarding UI state. The saved flag lives in preferences;
// these only control what is on screen right now.
let onboardingOpen = false;
let onboardingStep = 0;
let onboardingDraft = null;
// Step 13 account UI state. Session-only on purpose: the email/name
// drafts live in memory for form convenience, but a password is NEVER
// kept in a variable beyond the submit handler, never saved to
// IndexedDB/localStorage, and the password fields always render empty.
// accountUser is only ever a real Firebase user summary (or null) —
// with the placeholder config it stays null and nothing is faked.
let accountMode = 'welcome'; // welcome | login | signup | forgot
let accountUser = null;
let accountConfigured = false;
let accountBusy = '';
let accountMessage = '';
let accountMessageIsError = false;
let accountEmailDraft = '';
let accountNameDraft = '';
let accountConfirmLogout = false;
let accountConfirmDelete = false;
let accountRememberMe = true;
let accountTermsAccepted = false;
let accountLegal = ''; // '' | 'terms' | 'privacy' (in-app readable text)
// Step 43: per-account data spaces. activeSpaceUid tracks which
// IndexedDB space is loaded (null = guest/legacy, never auto-claimed).
let activeSpaceUid = null;
let accountSpaceSwitching = false;
async function switchAccountSpace(user) {
  const uid = user?.uid || null;
  if (uid === activeSpaceUid || accountSpaceSwitching) return;
  accountSpaceSwitching = true;
  try {
    await queueAppOperation(async () => {
      await InvictusDB.setAccountSpace(uid);
      state = await InvictusDB.loadState();
      confirmedState = state;
      databaseRevision = await InvictusDB.getRevision();
      activeSpaceUid = uid;
      selectedSubjectId = state.subjects[0]?.id || '';
      eduDraft = null; eduStep = 1;
      appUnlocked = false; journalUnlocked = false;
    });
    if (user) {
      accountRegistryRemember(window.localStorage, user);
      setAppStatus(`Signed in as ${user.email}. Showing only this account's data on this device.`);
    }
  } catch (error) {
    setAppStatus(`Could not switch account data space: ${error.message}`, true);
  } finally {
    accountSpaceSwitching = false;
    if (state) renderApp();
  }
}
let pinFailures = 0; let pinLockedUntil = 0;
// Step 15 menu state. menuOpen shows the Main sections sheet;
// pendingFocusId deep-links to a real section after navigation.
let menuOpen = false;
let pendingFocusId = '';
// Step 19: which navigation item is current, so sidebar, Menu
// sheet and bottom bar highlight in sync (deep links included).
let activeSectionId = 'today';
let examDraft = { title: '', subjectId: '', subjectName: '', date: '', time: '' };
// Step 17 INVICTUS AI UI state (session-only drafts).
let aiFeatureId = 'study-assistant';
let aiTopicDraft = '';
let aiDoubtDraft = '';
let aiPromptDraft = ''; // Step 21 AI prompt box (history itself is saved)
let aiMemoryDraft = ''; // Step 31 Smart Memory input
// Step 32 session-only UI state for Wellness/Inbox/Tools/Search.
let globalSearchQuery = '';
let calcDraft = '';
let calcResult = '';
let calcError = '';
let stopwatch = { running: false, startedAt: null, elapsedMs: 0, laps: [] };
let stopwatchInterval = null;
// Step 33 session UI: quick-add sheet, tools drafts, lock session.
let quickAddOpen = false;
let toolDraft = { pctPart:'', pctWhole:'', attAttended:'', attTotal:'', attTarget:'75',
  birthDate:'', countdownDate:'', countdownLabel:'', convValue:'', convFrom:'km', convTo:'mile',
  tempValue:'', tempFrom:'c' };
let toolResult = '';
let toolError = '';
let appUnlocked = false; // session only; PIN never kept
let journalUnlocked = false;
let lockError = '';
let onlineNow = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
let updateAvailable = false;
window.addEventListener?.('online', () => { onlineNow = true; if (state) renderApp(); });
window.addEventListener?.('offline', () => { onlineNow = false; if (state) renderApp(); });
window.addEventListener?.('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'k' && state) {
    event.preventDefault(); commandOpen = true; renderApp();
    document.getElementById('commandInput')?.focus();
  }
  if (event.key === 'Escape' && commandOpen) { commandOpen = false; commandQuery=''; renderApp(); }
});
window.addEventListener?.('invictus-update-available', () => { updateAvailable = true; if (state) renderApp(); });
// Step 28 subject-combination wizard draft (session-only until Save).
let comboDraft = null;
let comboSearchQuery = '';
let comboShowAllStreams = false;
let comboShowRecommendations = false;
// Step 30: Android Chrome install prompt (real event only; iOS has
// no such event, so instructions are shown instead). Never faked.
let deferredInstallPrompt = null;
let installOutcome = '';
window.addEventListener?.('beforeinstallprompt', (event) => {
  event.preventDefault(); deferredInstallPrompt = event;
  if (state && activeTab === 'profile') renderApp();
});
window.addEventListener?.('appinstalled', () => {
  deferredInstallPrompt = null; installOutcome = 'installed';
  if (state) renderApp();
});
// Step 32 reliability: a render/runtime error must never blank the
// app silently — surface it in the status card and keep data intact.
window.addEventListener?.('error', (event) => {
  try {
    setAppStatus(`Something went wrong: ${event.message || 'unknown error'}. Your saved data is unchanged — reload if the screen looks wrong.`, true);
    if (state) renderApp();
  } catch { /* never loop on error handling */ }
});
window.addEventListener?.('unhandledrejection', (event) => {
  try {
    setAppStatus(`Something went wrong: ${event.reason?.message || 'unknown error'}. Your saved data is unchanged.`, true);
    if (state) renderApp();
  } catch { /* never loop on error handling */ }
});
function invictusIsStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}
function invictusPlatformLabel() {
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone/iPad';
  return 'this device';
}
// Step 30: ?tab= deep links (Android manifest shortcuts + sharing).
(function applyTabDeepLink() {
  try {
    const tab = new URLSearchParams(location.search).get('tab');
    const allowed = ['home','academics','notes','progress','profile','planner','life','more','goals','exams','reports','notifications','tasks-deadlines','backup-sync','help-support','wellness','inbox','tools','search','saved','recycle-bin','master','ai-study','global-edu'];
    const aliases = { today:'home', study:'academics', ai:'notes' };
    if (allowed.includes(tab)) activeTab = tab;
    else if (aliases[tab]) activeTab = aliases[tab];
  } catch (e) { /* ignore */ }
})();
function comboDraftFromState() {
  const combo = state.preferences.subjectCombination || {};
  const byId = new Map(state.subjects.map((s) => [s.id, s]));
  return {
    country: combo.country || '',
    board: combo.board || (SUBJECT_BOARDS.find((b) =>
      String(state.profile.educationSystem || '').toLowerCase().includes(b.split(' ')[0].toLowerCase())) || ''),
    institution: combo.institution || state.profile.institution || '',
    level: combo.level || state.profile.className ||
      (SUBJECT_LEVELS.find((l) => String(state.profile.classDivision || '').includes(l)) || ''),
    stream: combo.stream || '', academicYear: combo.academicYear || state.profile.academicYear || '',
    picks: (combo.subjectIds || []).map((id) => byId.get(id)).filter(Boolean)
      .map((s) => ({ name: s.name, category: s.category || '',
        selectionType: s.selectionType || combo.types?.[s.id] || 'optional' })),
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Step 19: one calm empty state everywhere (icon dot, title, one
// honest line). Text is always real-state wording, never sample data.
// Step 23: real share sheet where the browser offers it, honest
// download fallback otherwise. Nothing is uploaded by INVICTUS.
async function shareText(title, text, filename) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return 'Shared.'; }
    catch (error) { if (error?.name === 'AbortError') return ''; }
  }
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  // Step 27: delay revocation so slower browsers can start the download.
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'Share sheet not available here, so a text file was downloaded instead.';
}

function emptyStateHtml(title, text) {
  return `<div class="empty-state" role="status">
    <span class="empty-state-dot" aria-hidden="true"></span>
    <strong>${escapeHtml(title)}</strong>
    <p>${escapeHtml(text)}</p>
  </div>`;
}

function setAppStatus(message, isError = false) {
  appStatusMessage = message || '';
  appStatusIsError = Boolean(isError);
}

function renderStatus() {
  if (!appStatusMessage && !pendingExternalReload) return '';
  return `
    <div class="card status-card" role="${appStatusIsError ? 'alert' : 'status'}">
      <p class="muted">${escapeHtml(appStatusMessage)}</p>
      ${pendingExternalReload
        ? '<button type="button" class="btn-secondary" id="reloadExternalBtn">Reload latest data</button>'
        : ''}
    </div>`;
}

function queueAppOperation(operation) {
  const run = appCommitQueue.then(operation, operation);
  appCommitQueue = run.catch(() => {});
  return run;
}

function appIsTyping() {
  const el = document.activeElement;
  return Boolean(el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

function commit(nextState, successMessage = '', options = {}) {
  const generation = appCommitGeneration;
  state = nextState;
  if (!options.skipRender) renderApp();
  return queueAppOperation(async () => {
    // Step 27: a queued commit built on a failed earlier save must not
    // resurrect that failed state in IndexedDB after the UI reverted.
    if (generation !== appCommitGeneration) return null;
    try {
      const result = await InvictusDB.saveState(nextState, {
        expectedRevision: databaseRevision,
      });
      databaseRevision = result.revision;
      confirmedState = result.state;
      // Preserve the optimistic object if a newer queued edit is already on
      // screen; otherwise adopt the database-normalised confirmed state.
      if (state === nextState) state = result.state;
      if (successMessage) setAppStatus(successMessage);
      else if (appStatusIsError) setAppStatus('');
      // Step 27: never wipe in-progress typing with the post-save render.
      if (!options.skipRender && !appIsTyping()) renderApp();
      return result;
    } catch (error) {
      appCommitGeneration += 1;
      state = confirmedState;
      if (selectedSubjectId &&
          !state.subjects.some((subject) => subject.id === selectedSubjectId)) {
        selectedSubjectId = state.subjects[0]?.id || '';
      }
      setAppStatus(
        `Could not save: ${error.message} Your last confirmed data was restored.`,
        true
      );
      renderApp();
      throw error;
    }
  }).catch(() => null);
}

function performDbOperation(operation, successMessage = '') {
  return queueAppOperation(async () => {
    try {
      const result = await operation();
      state = await InvictusDB.loadState();
      confirmedState = state;
      databaseRevision = await InvictusDB.getRevision();
      if (selectedSubjectId &&
          !state.subjects.some((subject) => subject.id === selectedSubjectId)) {
        selectedSubjectId = state.subjects[0]?.id || '';
      }
      if (successMessage) setAppStatus(successMessage);
      else if (appStatusIsError) setAppStatus('');
      if (!appIsTyping()) renderApp();
      return result;
    } catch (error) {
      setAppStatus(`Could not save: ${error.message}`, true);
      renderApp();
      return null;
    }
  });
}

function applyTheme() {
  if (!state) return;
  document.body.classList.toggle('invictus-light', !state.preferences.darkMode);
  // Step 27: native controls/status bar follow the chosen theme.
  document.documentElement.style.colorScheme =
    state.preferences.darkMode ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', state.preferences.darkMode ? '#0b0714' : '#f3efff');
  // Step 21: purple accent customisation + saved language preference.
  document.body.dataset.accent = settingsNormalizeAccent(state.preferences.accent);
  document.documentElement.lang = settingsNormalizeLanguage(state.preferences.language);
  // Step 34: Hindi/Marathi core bottom-nav labels (honest partial UI).
  if (typeof masterT === 'function') {
    const navLabels = { home:'today', academics:'academics', planner:'planner', life:'life', more:'more' };
    document.querySelectorAll('.bottom-nav [data-tab] .nav-label').forEach((el) => {
      const key = navLabels[el.closest('[data-tab]')?.dataset.tab];
      if (key) el.textContent = masterT(state, key);
    });
  }
  document.getElementById('boardLabel').textContent =
    state.profile.educationSystem || state.profile.institution ||
    'Personal Life Management';
  document.getElementById('welcomeTitle').textContent = `Hello, ${state.profile.name}!`;
  const brandBadge = document.getElementById('brandBadge');
  if (brandBadge) brandBadge.textContent = profileInitials(state.profile.name);
  document.getElementById('streakPill').textContent = `${goalStreaks(state, plannerTodayKey()).current}d streak`;

  const unread = state.notifications.filter((n) => !n.read).length +
    (state.preferences.remindersEnabled && typeof moreNotificationFeed === 'function'
      ? moreNotificationFeed(state, plannerTodayKey()).length : 0);
  const badge = document.getElementById('unreadBadge');
  badge.textContent = String(unread);
  badge.classList.toggle('hidden', unread === 0);
}

// Step 20 — Home like HARI's photo (original INVICTUS version):
// "Hey <real name>", purple Today's focus card, real
// current/in-progress/completed stats, Next real item, then only
// the important grouped sections. No sample name/content.
// Step 30: real-data setup checklist. Shows only until the core
// setup is done, so example-data confusion has one clear path:
// profile -> subject combination -> marks -> timetable.
function setupChecklistHtml() {
  const combo = state.preferences.subjectCombination || {};
  const activeSubjects = state.subjects.filter((s) => !s.archived);
  const steps = [
    { done: profileSetupProgress(state.profile).percent >= 60,
      label: 'Fill your profile (college, class, year)', tab: 'profile', cta: 'Open Profile' },
    { done: (combo.subjectIds || []).length > 0 || activeSubjects.length > 0,
      label: 'Choose your subject combination in Study', tab: 'academics', cta: 'Choose subjects' },
    { done: activeSubjects.some((s) => s.marks.length),
      label: 'Add your real marks — percentage updates itself', tab: 'academics', cta: 'Add marks' },
    { done: (state.timetableEntries || []).length > 0,
      label: 'Add your class timetable', tab: 'planner', cta: 'Open Planner' },
  ];
  if (steps.every((s) => s.done)) return '';
  const doneCount = steps.filter((s) => s.done).length;
  return `<section class="card setup-checklist" aria-label="Set up your real data">
    <div class="section-head"><h2 class="section-title">Set up your real data</h2>
    <span class="muted">${doneCount}/${steps.length} done</span></div>
    <p class="muted">Everything in INVICTUS comes from data you enter — there is no example data to remove. Finish these steps and Home, Study, Progress and AI all use your real numbers.</p>
    ${steps.map((s) => `<div class="row-item setup-step ${s.done ? 'is-done' : ''}">
      <div><strong>${s.done ? '✓' : '○'} ${escapeHtml(s.label)}</strong></div>
      ${s.done ? '' : `<button type="button" class="chip-btn" data-home-tab="${s.tab}">${s.cta}</button>`}
    </div>`).join('')}
  </section>`;
}
function renderHome() {
  const todayKey = plannerTodayKey();
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const firstName = String(state.profile.name || 'HARI').trim().split(/\s+/)[0];
  const avgPct = calcOverallPercentage(state.subjects);
  const att = calcOverallAttendance(state.subjects);
  const hasMarks = state.subjects.some((s) => !s.archived && (s.marks || []).length);
  const pendingHomework = state.homework.filter((h) => !h.done);
  const stats = homeTodayStats(state, todayKey, nowMinutes);
  const next = plannerNextItem(state, todayKey, nowMinutes);
  const todayItems = plannerDayItems(state, todayKey);
  const todayClasses = todayItems.filter((i) => i.type === 'class' || i.type === 'event');
  const focusToday = lifeFocusSummary(state, todayKey);
  const weak = aiWeakSubjects(aiScopedState(state)).weakest[0] || null;
  const exams = menuUpcomingExams(state, todayKey);
  const reminders = moreDueReminders(state, todayKey);
  const chaptersTotal = state.subjects.filter((s) => !s.archived).reduce((n, s) => n + (s.chapters || []).length, 0);
  const chaptersDone = state.subjects.filter((s) => !s.archived).reduce(
    (n, s) => n + (s.chapters || []).filter((c) => c.done).length, 0);
  const syllabusPct = chaptersTotal ? Math.round((chaptersDone / chaptersTotal) * 100) : null;
  const tomorrowKey = plannerAddDays(todayKey, 1);
  const bringTomorrow = plannerDayItems(state, tomorrowKey).filter((i) => !i.done);
  const absentCount = Math.max(0, att.total - att.attended);
  const gradeCards = state.subjects.filter((x) => !x.archived && (x.marks || []).length)
    .map((x) => ({ subject: x, avg: calcSubjectAverage(x),
      last: x.marks[x.marks.length - 1] }))
    .sort((a, b) => b.avg - a.avg).slice(0, 6);
  const widgets = dashboardWidgetsNormalize(state.preferences.dashboardWidgets);
  const profileBits = [state.profile.classDivision, state.profile.institution,
    state.profile.academicYear].filter(Boolean);
  const focusLine = next
    ? `${next.title}${next.timeLabel ? ` · ${next.timeLabel}` : ''} (${next.whenLabel})`
    : stats.inProgress
      ? `${stats.inProgress} item${stats.inProgress === 1 ? '' : 's'} need attention today`
      : 'Nothing scheduled — add your first real class, task or exam';

  return `
    <section class="home-greet" aria-label="Welcome">
      <div>
        <p class="home-greet-date">${escapeHtml(plannerFormatDate(todayKey))}</p>
        <h2 class="home-greet-title">Hey ${escapeHtml(firstName)}</h2>
        <p class="muted">${profileBits.length ? escapeHtml(profileBits.join(' · '))
          : 'Your academics and day, in one private place.'}</p>
      </div>
      <button type="button" class="home-avatar" data-home-tab="profile"
        aria-label="Open profile">${state.profile.photoDataUrl
          ? `<img class="home-avatar-img" src="${escapeHtml(state.profile.photoDataUrl)}" alt="" />`
          : escapeHtml(profileInitials(state.profile.name))}</button>
    </section>

    ${setupChecklistHtml()}

    <details class="card widget-customize">
      <summary>Customize dashboard</summary>
      <p class="muted">Show or hide Home widgets. Hiding never deletes data.</p>
      ${DASHBOARD_WIDGETS.map((widget) => toggleRowHtml(widget.label,
        widgets[widget.id] ? 'Shown on Home' : 'Hidden on Home',
        widgets[widget.id], `data-widget="${widget.id}"`)).join('')}
    </details>

    <div class="home-widgets">
    ${state.subjects.length === 0 ? `
    <div class="card home-welcome">
      <h2 class="section-title">Welcome to your INVICTUS</h2>
      <p class="muted">Clean personal setup — no sample marks or fake progress. Add your first real subject, then your timetable and tasks.</p>
      <p class="muted">Profile setup: ${profileSetupProgress(state.profile).percent}% complete${profileSetupProgress(state.profile).missingLabels.length ? ` — still to add: ${escapeHtml(profileSetupProgress(state.profile).missingLabels.join(', '))}` : ''}.</p>
      <div class="chip-row">
        <button type="button" class="btn-primary" data-home-tab="academics">Choose my subjects</button>
        <button type="button" class="btn-secondary" data-home-tab="profile">Profile setup</button>
      </div>
    </div>` : ''}

    ${widgets.focus ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('focus'):0}">` : ''}
    ${widgets.focus ? `
    <section class="home-focus-card" aria-label="Today's focus">
      <p class="home-focus-kicker">Today's focus</p>
      <h3 class="home-focus-title">${escapeHtml(focusLine)}</h3>
      <p class="home-focus-sub">${weak
        ? `Local suggestion: revise ${escapeHtml(weak.name)} (${escapeHtml(weak.averagePct)}% average) in a 25-minute block.`
        : hasMarks ? 'Keep the streak going with one focused study block.'
        : 'Add marks in Study and INVICTUS will suggest what to revise first.'}</p>
      <div class="home-focus-actions">
        <button type="button" class="btn-primary home-focus-btn" data-home-tab="planner">Open Planner</button>
        <button type="button" class="btn-secondary home-focus-btn" data-home-tab="life">Focus timer</button>
      </div>
    </section>` : ''}
    ${widgets.focus ? '</div>' : ''}

    ${widgets.stats ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('stats'):0}">` : ''}
    ${widgets.stats ? `
    <section class="home-stats" aria-label="Today in numbers">
      <div class="home-stat"><strong>${stats.current}</strong><span>Current</span><small>classes/events left today</small></div>
      <div class="home-stat"><strong>${stats.inProgress}</strong><span>In progress</span><small>due, overdue or starred</small></div>
      <div class="home-stat"><strong>${stats.completed}</strong><span>Completed</span><small>tasks done today</small></div>
    </section>` : ''}
    ${widgets.stats ? '</div>' : ''}

    ${widgets.next ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('next'):0}">` : ''}
    ${widgets.next ? `
    <section class="card home-next" aria-label="Next up">
      <div class="section-head">
        <h2 class="section-title">Next up</h2>
        <button type="button" class="text-link" data-home-tab="planner">See Timetable</button>
      </div>
      ${next ? `<div class="row-item"><div><strong>${escapeHtml(next.title)}</strong>
          <div class="muted">${escapeHtml(next.whenLabel)}${next.timeLabel ? ` · ${escapeHtml(next.timeLabel)}` : ''} · ${escapeHtml(plannerTypeLabel(next.type))}${next.meta ? ` · ${escapeHtml(next.meta)}` : ''}</div></div>
          <span class="type-chip chip-${escapeHtml(next.type)}">${escapeHtml(plannerTypeLabel(next.type))}</span></div>`
        : emptyStateHtml('Nothing coming up', 'No class, event, homework or deadline is scheduled. Add one in Planner and it will appear here.')}
      ${todayClasses.length ? todayClasses.slice(0, 4).map((item) => `
        <div class="row-item"><div><strong>${escapeHtml(item.title)}</strong>
          <div class="muted">${escapeHtml(item.timeLabel || 'Time not set')} · ${escapeHtml(item.meta || '')}</div></div>
          <span class="type-chip chip-${escapeHtml(item.type)}">${escapeHtml(plannerTypeLabel(item.type))}</span></div>`).join('')
        : '<p class="muted">No classes or events in today\'s timetable.</p>'}
    </section>` : ''}
    ${widgets.next ? '</div>' : ''}

    ${widgets.average ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('average'):0}">` : ''}
    ${widgets.average ? `
    <section class="home-hero" aria-label="Average and tomorrow">
      <div class="average-card">
        <p class="stat-label">Average</p>
        <div class="average-ring" style="--ring:${hasMarks ? Math.max(0, Math.min(100, avgPct)) : 0}" role="img" aria-label="${hasMarks ? `Average ${avgPct} percent` : 'No marks yet'}">
          <span>${hasMarks ? `${avgPct}%` : '—'}</span>
        </div>
        <p class="stat-sub">${hasMarks ? 'From your saved marks' : 'No marks yet'}${syllabusPct !== null ? ` · Syllabus ${syllabusPct}%` : ''}</p>
        <button type="button" class="text-link" data-home-tab="academics">Performance graph</button>
      </div>
      <div class="bring-card">
        <h2 class="section-title">Bring Tomorrow</h2>
        ${bringTomorrow.length ? `<ul class="bring-list">
          ${bringTomorrow.slice(0, 5).map((item) => `<li>
            <span class="bring-check" aria-hidden="true"></span>
            <span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml([item.timeLabel, plannerTypeLabel(item.type), item.meta].filter(Boolean).join(' · '))}</small></span>
          </li>`).join('')}</ul>`
          : '<p class="muted">Nothing scheduled tomorrow yet. Add a class, homework or event in Planner and it will appear here on its real date.</p>'}
      </div>
    </section>` : ''}
    ${widgets.average ? '</div>' : ''}

    ${widgets.counters ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('counters'):0}">` : ''}
    ${widgets.counters ? `
    <section class="counter-row" aria-label="Attendance and homework counters">
      <div class="counter-pill"><strong>${absentCount}</strong><span>absent</span></div>
      <div class="counter-pill"><strong>${att.attended}</strong><span>present</span></div>
      <div class="counter-pill"><strong>${att.total ? `${att.pct}%` : '—'}</strong><span>attendance</span></div>
      <div class="counter-pill"><strong>${pendingHomework.length}</strong><span>homework pending</span></div>
    </section>
    <p class="muted home-note">Late and exits are not stored, so INVICTUS does not invent those numbers. Focus today: ${focusToday.todayCount ? escapeHtml(lifeFormatDuration(focusToday.todaySeconds)) : 'no session yet'}.</p>` : ''}
    ${widgets.counters ? '</div>' : ''}

    ${(exams.length || reminders.length) && widgets.watch ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('watch'):0}">` : ''}
    ${widgets.watch && (exams.length || reminders.length) ? `
    <section class="card" aria-label="Exams and reminders">
      <div class="section-head"><h2 class="section-title">Watch out</h2>
        <button type="button" class="text-link" data-home-tab="exams">Exams</button></div>
      ${exams.slice(0, 2).map((exam) => `<div class="row-item"><div><strong>${escapeHtml(exam.title)}</strong>
        <div class="muted">Exam · ${escapeHtml(exam.dateKey ? plannerFormatDate(exam.dateKey) : `Saved date: ${exam.savedDateText || 'none'}`)}${exam.timeLabel ? ` · ${escapeHtml(exam.timeLabel)}` : ''}</div></div></div>`).join('')}
      ${reminders.slice(0, 3).map((r) => `<div class="row-item"><div><strong>${escapeHtml(r.title)}</strong>
        <div class="muted">${escapeHtml(r.label)}</div></div></div>`).join('')}
    </section>` : ''}
    ${(widgets.watch && (exams.length || reminders.length)) ? '</div>' : ''}

    ${widgets.ai ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('ai'):0}">${renderInvictusAiCard()}</div>` : ''}

    ${widgets.homework ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('homework'):0}">` : ''}
    ${widgets.homework ? `
    <section class="card" aria-label="Homework and quick add">
      <div class="section-head">
        <h2 class="section-title">Homework & tasks</h2>
        <button type="button" class="text-link" data-home-tab="planner">See More</button>
      </div>
      ${pendingHomework.length ? pendingHomework.slice(0, 4).map((h) => `
        <div class="row-item"><div><strong>${escapeHtml(h.title)}</strong>
          <div class="muted">${escapeHtml(h.subject || 'General')} · ${escapeHtml(plannerDueLabel(h, todayKey))}</div></div>
          <button type="button" class="chip-btn" data-toggle-hw="${escapeHtml(h.id)}">Mark Done</button></div>`).join('')
        : '<p class="muted">No pending homework. Add your first real task below.</p>'}
      <div class="form-row home-quick-add">
        <input class="input" id="quickHwInput" placeholder="Add task for tomorrow..." aria-label="Quick add task" />
        <button type="button" class="btn-primary" id="quickHwBtn">Add</button>
      </div>
      <div class="chip-row">
        <button type="button" class="chip-btn" data-home-section="attendance">Mark attendance</button>
        <button type="button" class="chip-btn" data-home-tab="notes">AI</button>
        <button type="button" class="chip-btn" data-home-tab="goals">Goals</button>
        <button type="button" class="chip-btn" data-home-tab="reports">Report / PDF</button>
      </div>
    </section>` : ''}
    ${widgets.homework ? '</div>' : ''}

    ${widgets.life ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('life'):0}">` : ''}
    ${widgets.life ? (() => {
      const activeHabits = (state.habits || []).filter((h) => !h.archived);
      const habitsDone = activeHabits.filter((h) => habitStats(h, todayKey).doneToday).length;
      const goalRows = progressGoalRows(state, todayKey).slice(0, 3);
      const budget = expenseMonthSummary(state, plannerMonthKey(todayKey));
      const dailyPct = (() => { const total = stats.inProgress + stats.completed + activeHabits.length;
        const done = stats.completed + habitsDone;
        return total ? Math.round((done / total) * 100) : null; })();
      return `<section class="card" aria-label="Habits goals and expenses">
      <div class="section-head"><h2 class="section-title">Habits · Goals · Expenses</h2>
      <button type="button" class="text-link" data-home-tab="life">Open Life</button></div>
      <p class="muted">Daily progress: <strong>${dailyPct === null ? 'nothing scheduled yet' : `${dailyPct}%`}</strong> (tasks done + habits checked in, from your real records)</p>
      <div class="home-stats">
        <div class="home-stat"><strong>${habitsDone}/${activeHabits.length}</strong><span>Habits today</span><small>${activeHabits.length ? 'checked in' : 'add in Life'}</small></div>
        <div class="home-stat"><strong>${goalRows.length ? `${goalRows[0].pct}%` : '—'}</strong><span>Top goal</span><small>${goalRows.length ? escapeHtml(goalRows[0].title) : 'add a goal'}</small></div>
        <div class="home-stat"><strong>${escapeHtml(lifeFormatMoney(budget.expenseTotal))}</strong><span>Spent this month</span><small>${budget.budgetLimit !== null ? `${escapeHtml(lifeFormatMoney(Math.max(0, budget.budgetRemaining)))} budget left` : 'no budget limit set'}</small></div>
      </div>
      ${goalRows.map((g) => `<div class="row-item"><div><strong>${escapeHtml(g.title)}</strong><div class="muted">${escapeHtml(g.current)}/${escapeHtml(g.target)} ${escapeHtml(g.unit || '')} · ${escapeHtml(g.pct)}%</div></div></div>`).join('')}
    </section>`; })() : ''}
    ${widgets.life ? '</div>' : ''}

    ${widgets.grades ? `<div class="home-widget" style="order:${typeof masterDashboardOrder==='function'?masterDashboardOrder(state).indexOf('grades'):0}">` : ''}
    ${widgets.grades ? `
    <section class="card" aria-label="Grades">
      <div class="section-head">
        <h2 class="section-title">Grades</h2>
        <button type="button" class="text-link" data-home-tab="academics">See Study</button>
      </div>
      ${gradeCards.length ? `<div class="home-card-grid">
        ${gradeCards.map(({ subject, avg, last }) => `
          <button type="button" class="mini-card grade-card" data-home-grade="${escapeHtml(subject.id)}">
            <span class="score-circle" style="--score:${Math.max(0, Math.min(100, avg))}"><span>${escapeHtml(avg)}%</span></span>
            <strong>${escapeHtml(subject.name)}</strong>
            <p>Last: ${escapeHtml(last.exam)} · ${escapeHtml(last.score)}/${escapeHtml(last.max)}</p>
          </button>`).join('')}
      </div>` : '<p class="muted">No grades yet. Add marks in Study and your real subject cards will appear here.</p>'}
    </section>` : ''}
    ${widgets.grades ? '</div>' : ''}
    </div>
  `;
}

function renderPerformanceGraph(points) {
  if (!points.length) {
    return '<p class="muted">No marks in this interval yet. Add a dated assessment below and your real performance line will appear here.</p>';
  }
  const width = 320; const height = 150; const padX = 24; const padTop = 18; const padBottom = 28;
  const plotW = width - padX * 2; const plotH = height - padTop - padBottom;
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : padX + (plotW * index) / (points.length - 1);
    const y = padTop + plotH - (Math.max(0, Math.min(100, point.value)) / 100) * plotH;
    return { ...point, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });
  const line = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${padX},${padTop + plotH} ${line} ${width - padX},${padTop + plotH}`;
  const summary = coords.map((c) => `${c.label}: ${c.value}%`).join(', ');
  return `
    <svg class="performance-graph" viewBox="0 0 ${width} ${height}" role="img" aria-label="Performance graph. ${escapeHtml(summary)}">
      <title>Performance graph</title><desc>${escapeHtml(summary)}</desc>
      ${[0, 50, 100].map((grid) => {
        const y = padTop + plotH - (grid / 100) * plotH;
        return `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" class="graph-grid" /><text x="2" y="${y + 3}" class="graph-axis">${grid}</text>`;
      }).join('')}
      <polygon points="${area}" class="graph-area" />
      ${coords.length > 1 ? `<polyline points="${line}" class="graph-line" />` : ''}
      ${coords.map((c) => `
        <circle cx="${c.x}" cy="${c.y}" r="4" class="graph-dot" />
        <text x="${c.x}" y="${Math.max(10, c.y - 9)}" text-anchor="middle" class="graph-value">${escapeHtml(c.value)}%</text>
        <text x="${c.x}" y="${height - 8}" text-anchor="middle" class="graph-axis">${escapeHtml(c.label)}</text>`).join('')}
    </svg>`;
}

// Step 41: searchable world-subject picker. Value is a subject NAME;
// saving resolves it through subjectEnsureInState so a catalogue or
// custom subject becomes/reuses a real subject record (real id, My
// Subjects) with no duplicates. Empty = General / no subject.
function subjectPickerHtml(id, selectedName = '', placeholder = 'Search any subject… (BK, OC, SP)') {
  return `<div class="subject-picker">
    <input class="input subject-picker-input" id="${escapeHtml(id)}" type="text"
      autocomplete="off" maxlength="120" role="combobox" aria-expanded="false"
      aria-controls="${escapeHtml(id)}Results" aria-label="Subject — search the world catalogue or type a custom subject"
      placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(selectedName || '')}" />
    <div class="subject-picker-results" id="${escapeHtml(id)}Results" role="listbox" hidden></div>
  </div>`;
}
function subjectNameForId(subjectId) {
  return state?.subjects.find((x) => x.id === subjectId)?.name || '';
}
function bindSubjectPickers() {
  document.querySelectorAll('.subject-picker-input').forEach((input) => {
    const results = document.getElementById(`${input.id}Results`);
    if (!results) return;
    const renderResults = () => {
      const query = input.value.trim();
      const mine = (state?.subjects || []).filter((x) => !x.archived)
        .filter((x) => !query || subjectNormalizeName(x.name).includes(subjectNormalizeName(query)))
        .slice(0, 12);
      const mineNames = new Set(mine.map((x) => subjectNormalizeName(x.name)));
      const catalogue = subjectSearchCatalogue(query, { limit: 40 })
        .filter((e) => !mineNames.has(subjectNormalizeName(e.name)));
      const exact = subjectCatalogueEntry(query)
        || (state?.subjects || []).some((x) => subjectNormalizeName(x.name) === subjectNormalizeName(query));
      const row = (name, sub) => `<button type="button" class="subject-picker-row" role="option"
        data-subject-pick="${escapeHtml(name)}"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(sub)}</small></button>`;
      results.innerHTML = [
        row('', 'General / no subject'),
        ...mine.map((x) => row(x.name, 'My subject')),
        ...catalogue.map((e) => row(e.name, e.category)),
        ...(query && !exact ? [row(query, 'Add as custom subject')] : []),
      ].join('');
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      results.querySelectorAll('[data-subject-pick]').forEach((btn) => {
        btn.onmousedown = (event) => {
          event.preventDefault();
          input.value = btn.dataset.subjectPick || '';
          results.hidden = true;
          input.setAttribute('aria-expanded', 'false');
          input.dispatchEvent(new Event('change', { bubbles: true }));
        };
      });
    };
    input.onfocus = renderResults;
    input.oninput = renderResults;
    input.onkeydown = (event) => {
      if (event.key === 'Escape') { results.hidden = true; input.setAttribute('aria-expanded', 'false'); }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        results.querySelector('.subject-picker-row')?.focus();
      }
    };
    input.onblur = () => setTimeout(() => { results.hidden = true; }, 150);
  });
}
function ensureSubjectForSave(baseState, subjectName) {
  return subjectEnsureInState(baseState, subjectName || '',
    () => invictusMakeId('subject'));
}

// Step 28: subject combination wizard + personalised dashboard.
function renderSubjectCombination() {
  if (!comboDraft) comboDraft = comboDraftFromState();
  const draft = comboDraft;
  const picked = new Map(draft.picks.map((p) => [subjectNormalizeName(p.name), p]));
  const catalogue = subjectFilterCatalogue({
    stream: comboShowAllStreams ? '' : draft.stream, query: comboSearchQuery,
  });
  const rows = subjectDashboardRows(state, plannerTodayKey());
  const combo = state.preferences.subjectCombination || {};
  const opt = (value, current) =>
    `<option value="${escapeHtml(value)}" ${value === current ? 'selected' : ''}>${escapeHtml(value)}</option>`;
  return `
    <section class="card combo-card" id="section-subject-combination" tabindex="-1" aria-label="My subject combination">
      <div class="section-head"><h2 class="section-title">My Subject Combination</h2>
      <span class="muted">${draft.picks.length} selected</span></div>
      <p class="muted">Choose your country, board, school/college, class and stream, then pick compulsory, optional and elective subjects. The catalogue below is an <strong>unverified starting list</strong> — INVICTUS does not invent board rules. Check your official subject list; you can customise everything and add unlimited custom subjects.</p>
      <div class="form-row">
        <input class="input" id="comboCountry" placeholder="1. Country" aria-label="Country" value="${escapeHtml(draft.country)}" />
        <select class="input select" id="comboBoard" aria-label="Education board">
          <option value="">2. Select board…</option>${SUBJECT_BOARDS.map((b) => opt(b, draft.board)).join('')}
        </select>
      </div>
      <div class="form-row">
        <input class="input" id="comboInstitution" placeholder="3. School / college" aria-label="School or college" value="${escapeHtml(draft.institution)}" />
        <select class="input select" id="comboLevel" aria-label="Class or level">
          <option value="">4. Class / level…</option>${SUBJECT_LEVELS.map((l) => opt(l, draft.level)).join('')}
        </select>
      </div>
      <div class="form-row">
        <select class="input select" id="comboStream" aria-label="Stream">
          <option value="">5. Select stream…</option>${SUBJECT_STREAMS.map((s) => opt(s, draft.stream)).join('')}
        </select>
        <input class="input" id="comboYear" placeholder="Academic year (e.g. 2026-27)" aria-label="Academic year" value="${escapeHtml(draft.academicYear)}" />
      </div>
      <div class="form-row">
        <input class="input" id="comboSearch" placeholder="Search catalogue subjects…" aria-label="Search catalogue subjects" value="${escapeHtml(comboSearchQuery)}" />
        <button type="button" class="btn-secondary" id="comboToggleAll">${comboShowAllStreams ? 'Show my stream + languages' : 'Show all streams'}</button>
      </div>
      <p class="muted">6–9. Tick subjects and choose compulsory / optional / elective. ${draft.stream && !comboShowAllStreams ? `Showing ${escapeHtml(draft.stream)} + Languages.` : 'Showing every stream.'}</p>
      ${!draft.stream && !comboShowAllStreams && !comboSearchQuery
        ? '<p class="muted"><strong>Catalogue is not your subjects.</strong> Select your stream above (step 5) and the subject list for that stream will appear here. Nothing is added until you tick subjects and tap Save.</p>'
        : `<p class="muted">World catalogue (${SUBJECT_CATALOGUE.length} subjects, search BK/OC/SP) — not your subjects until you tick and Save (${draft.picks.length} selected). Showing first 120 matches; search to narrow.</p><div class="combo-list">
        ${(() => { const visible = catalogue.filter((e) => comboShowAllStreams || !draft.stream ||
            e.streams.includes(draft.stream) || e.category === 'Language');
          const pickedEntries = visible.filter((e) => picked.has(subjectNormalizeName(e.name)));
          const rest = visible.filter((e) => !picked.has(subjectNormalizeName(e.name))).slice(0, 120);
          return [...pickedEntries, ...rest]; })()
          .map((entry) => {
            const pick = picked.get(subjectNormalizeName(entry.name));
            return `<div class="combo-row ${pick ? 'is-picked' : ''}">
              <label class="combo-pick"><input type="checkbox" data-combo-pick="${escapeHtml(entry.name)}" data-combo-category="${escapeHtml(entry.category)}" ${pick ? 'checked' : ''} />
              <span><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(entry.category)} · ${escapeHtml(entry.streams.join(', '))}</small></span></label>
              <select class="input select combo-type" data-combo-type="${escapeHtml(entry.name)}" aria-label="Type for ${escapeHtml(entry.name)}" ${pick ? '' : 'disabled'}>
                ${SUBJECT_SELECTION_TYPES.map((t) => opt(t, pick?.selectionType || 'optional')).join('')}
              </select></div>`;
          }).join('') || emptyStateHtml('No catalogue subjects match', 'Try another search, show all streams, or add a custom subject below.')}
      </div>`}
      ${draft.picks.filter((p) => !SUBJECT_CATALOGUE.some((e) =>
          subjectNormalizeName(e.name) === subjectNormalizeName(p.name))).length ? `
      <p class="muted">Your custom subjects in this combination:</p>
      ${draft.picks.filter((p) => !SUBJECT_CATALOGUE.some((e) =>
          subjectNormalizeName(e.name) === subjectNormalizeName(p.name)))
        .map((p) => `<div class="combo-row is-picked"><span><strong>${escapeHtml(p.name)}</strong>
          <small>Custom · ${escapeHtml(p.selectionType)}</small></span>
          <button type="button" class="chip-btn" data-combo-remove-custom="${escapeHtml(p.name)}">Remove</button></div>`).join('')}` : ''}
      <div class="form-row">
        <input class="input" id="comboCustomName" placeholder="Add custom subject…" aria-label="Custom subject name" />
        <select class="input select" id="comboCustomType" aria-label="Custom subject type">
          ${SUBJECT_SELECTION_TYPES.map((t) => opt(t, 'optional')).join('')}
        </select>
        <button type="button" class="btn-secondary" id="comboAddCustom">Add custom</button>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="comboSave">10. Save my combination</button>
        <button type="button" class="btn-secondary" id="comboRecommend">${comboShowRecommendations ? 'Hide guidance' : 'Explain my combination'}</button>
        <button type="button" class="btn-secondary" id="comboExport">Export combination</button>
        <label class="btn-secondary combo-import-label">Import combination
          <input type="file" id="comboImport" accept="application/json,.json" hidden /></label>
      </div>
      <p class="muted">Saving never deletes marks, notes, attendance or history. A subject you remove from the combination is archived and can be restored.</p>
      ${comboShowRecommendations ? `<div class="combo-guidance" role="status">
        <strong>Local guidance (not cloud AI, not official rules)</strong>
        ${subjectRecommendations(draft).map((n) => `<p class="muted">${escapeHtml(n)}</p>`).join('')}
      </div>` : ''}
      <details class="subject-details-edit">
        <summary>New academic year / archive this year</summary>
        <p class="muted">Archives the current combination subjects with full history preserved, then you can build the new year's combination above.</p>
        <div class="form-row">
          <input class="input" id="comboNewYear" placeholder="New academic year" aria-label="New academic year" />
          <select class="input select" id="comboNewLevel" aria-label="New class or level">
            <option value="">New class / level…</option>${SUBJECT_LEVELS.map((l) => opt(l, '')).join('')}
          </select>
          <button type="button" class="btn-secondary" id="comboArchiveYear">Archive year & start new</button>
        </div>
        ${(combo.history || []).length ? `<p class="muted">Archived combinations: ${(combo.history || []).map((h) =>
          escapeHtml(`${h.academicYear || 'previous year'} · ${h.level || ''} · ${(h.subjectIds || []).length} subjects`)).join(' · ')}</p>` : ''}
      </details>
    </section>
    <section class="card" aria-label="My subjects dashboard">
      <div class="section-head"><h2 class="section-title">My Subjects</h2>
      <span class="muted">${combo.subjectIds?.length ? `${escapeHtml(combo.level || '')} · ${escapeHtml(combo.stream || '')} · ${escapeHtml(combo.board || '')}` : 'Only your selected subjects'}</span></div>
      ${rows.length ? rows.map((row) => `
        <div class="combo-dash-row">
          <button type="button" class="combo-dash-main" data-select-sub="${escapeHtml(row.subject.id)}">
            <strong>${escapeHtml(row.subject.name)}</strong>
            <small>${escapeHtml(row.subject.selectionType || 'optional')}${row.subject.code ? ` · ${escapeHtml(row.subject.code)}` : ''} · ${row.avg === null ? 'No marks yet' : `${escapeHtml(row.avg)}% avg`}${row.subject.targetMarks ? ` · target ${escapeHtml(row.subject.targetMarks)}` : ''}</small>
            <small>Attendance ${row.attendancePct === null ? '—' : `${row.attendancePct}%`} · Homework pending ${row.homeworkPending} · Timetable ${row.timetableCount} · Exams ${row.upcomingExams} · Notes ${row.notesCount} · Revision chapters ${row.chaptersDone}/${row.chaptersTotal}</small>
          </button>
          <button type="button" class="chip-btn" data-combo-archive="${escapeHtml(row.subject.id)}">Archive</button>
        </div>`).join('')
        : emptyStateHtml('No subjects selected yet', 'Build your combination above and save it — your personalised dashboard will show only your subjects here.')}
    </section>`;
}

function renderAcademics() {
  const query = subjectSearchQuery.trim().toLocaleLowerCase();
  const visibleSubjects = query
    ? state.subjects.filter((subject) =>
        subject.name.toLocaleLowerCase().includes(query))
    : state.subjects;
  const sub = state.subjects.find((s) => s.id === selectedSubjectId) || state.subjects[0];
  if (sub && selectedSubjectId !== sub.id) selectedSubjectId = sub.id;
  const subAvg = sub ? calcSubjectAverage(sub) : 0;
  const syllPct = sub ? calcSyllabusCompletion(sub) : 0;
  const attPct = sub ? calcSubjectAttendancePct(sub) : 0;

  const intervals = buildAcademicIntervals(state.subjects);
  if (academicIntervalKey !== 'all' && !intervals.some((i) => i.key === academicIntervalKey)) {
    academicIntervalKey = 'all';
  }
  const selectedInterval = intervals.find((i) => i.key === academicIntervalKey) || null;
  const graphPoints = academicIntervalKey === 'all'
    ? intervals.map((i) => ({ label: i.shortLabel, value: i.average }))
    : selectedInterval.entries.map((entry, index) => ({
        label: entry.dateKey ? entry.dateKey.slice(8, 10) : `#${index + 1}`,
        value: entry.pct,
      }));
  const intervalEntriesBySubject = new Map();
  if (selectedInterval) {
    selectedInterval.entries.forEach((entry) => {
      if (!intervalEntriesBySubject.has(entry.subject.id)) intervalEntriesBySubject.set(entry.subject.id, []);
      intervalEntriesBySubject.get(entry.subject.id).push(entry);
    });
  }
  const subjectRows = visibleSubjects.map((subject) => {
    const entries = selectedInterval
      ? (intervalEntriesBySubject.get(subject.id) || [])
      : (subject.marks || []).map((mark) => ({ mark, pct: calcAssessmentPercentage(mark), dateKey: getAssessmentDateKey(mark) }))
          .filter((entry) => entry.pct !== null);
    const avg = entries.length
      ? Number((entries.reduce((sum, e) => sum + e.pct, 0) / entries.length).toFixed(1)) : null;
    const last = entries.length ? entries[entries.length - 1] : null;
    return { subject, avg, last, count: entries.length };
  });

  if (!targetCalc.touched && sub && (sub.marks || []).length) {
    targetCalc.currentScore = String(sub.marks.reduce((sum, m) => sum + Number(m.score || 0), 0));
    targetCalc.currentMax = String(sub.marks.reduce((sum, m) => sum + Number(m.max || 100), 0));
    if (!targetCalc.targetPct && state.profile.targetPercentage > 0) {
      targetCalc.targetPct = String(state.profile.targetPercentage);
    }
  }
  const targetResult = targetCalc.result;
  const savedThreshold = Number(state.preferences.attendanceThresholdPct);
  const overallAtt = calcOverallAttendance(state.subjects);
  const thresholdResult = Number.isFinite(savedThreshold) && savedThreshold > 0
    ? calcAttendanceThreshold(overallAtt.attended, overallAtt.total, savedThreshold) : null;

  // Step 20: grading rule (user-configured only), attendance
  // calendar/history from dated records, weak-subject analytics.
  const gradingText = gradingDraft !== null ? gradingDraft
    : String(state.preferences.gradingBands || '');
  const grading = parseGradingBands(gradingText);
  const savedGrading = parseGradingBands(state.preferences.gradingBands || '');
  const gpa = calcGradePointAverage(state.subjects, savedGrading.bands);
  const overallAvg = calcOverallPercentage(state.subjects);
  const overallGrade = state.subjects.some((x) => !x.archived && (x.marks || []).length)
    ? gradeForPercentage(overallAvg, savedGrading.bands) : null;
  const weakRow = aiWeakSubjects(aiScopedState(state)).weakest[0] || null;
  if (!/^\d{4}-\d{2}$/.test(attendanceMonth)) {
    attendanceMonth = plannerMonthKey(plannerTodayKey());
  }
  const attMonth = attendanceMonthlySummary(state.attendanceRecords, attendanceMonth);
  const attHistory = attendanceHistory(state.attendanceRecords, state.subjects, 14);
  const attMonthCells = (() => {
    const firstKey = `${attendanceMonth}-01`;
    const offset = (plannerWeekday(firstKey) + 6) % 7;
    const start = plannerAddDays(firstKey, -offset);
    return Array.from({ length: 42 }, (_, i) => {
      const dateKey = plannerAddDays(start, i);
      return { dateKey, day: Number(dateKey.slice(8, 10)),
        inMonth: plannerMonthKey(dateKey) === attendanceMonth,
        isToday: dateKey === plannerTodayKey(),
        summary: attMonth.days[dateKey] || null };
    });
  })();

  return `
    <section class="card study-hub" aria-label="Study hub">
      <div class="section-head">
        <h2 class="section-title">Study</h2>
        <span class="muted">${state.subjects.length} subject${state.subjects.length === 1 ? '' : 's'} · unlimited custom subjects</span>
      </div>
      <div class="chip-row study-hub-row">
        <button type="button" class="filter-chip" data-scroll-to="section-subject-combination">My combination</button>
        <button type="button" class="filter-chip" data-home-section="subjects">Subjects</button>
        <button type="button" class="filter-chip" data-home-section="marksheets">Marksheets</button>
        <button type="button" class="filter-chip" data-home-section="attendance">Attendance</button>
        <button type="button" class="filter-chip" data-home-section="homework">Homework</button>
        <button type="button" class="filter-chip" data-home-section="timetable">Timetable</button>
        <button type="button" class="filter-chip" data-home-tab="exams">Exams</button>
      </div>
      <div class="chip-row study-hub-row">
        <button type="button" class="chip-btn" data-home-tab="planner">Study planner</button>
        <button type="button" class="chip-btn" data-home-tab="life">Study sessions (Focus)</button>
        <button type="button" class="chip-btn" data-home-tab="notes">Notes & resources</button>
        <button type="button" class="chip-btn" data-ai-feature="flashcards">Flashcards</button>
        <button type="button" class="chip-btn" data-ai-feature="revision-assistant">Revision</button>
        <button type="button" class="chip-btn" data-home-tab="reports">Report / PDF</button>
      </div>
      <p class="muted">Resources are your own saved notes and subject notes — INVICTUS does not invent a library. Flashcards and revision are local tools built from your material.</p>
      ${weakRow ? `<p class="target-result">Needs attention: <strong>${escapeHtml(weakRow.name)}</strong> at ${escapeHtml(weakRow.averagePct)}%${weakRow.reasons.length ? ` — ${escapeHtml(weakRow.reasons.slice(1).join('; ') || weakRow.reasons[0])}` : ''}. <button type="button" class="text-link" data-ai-feature="weak-subject-detector">Why?</button></p>` : ''}
    </section>

    ${typeof renderSubjectCombination === 'function' && typeof SUBJECT_CATALOGUE !== 'undefined' ? renderSubjectCombination() : ''}

    <section class="card academics-hero" aria-label="Academic performance">
      <div class="section-head">
        <h2 class="section-title">Performance</h2>
        <span class="muted">${selectedInterval ? escapeHtml(selectedInterval.label) : 'All saved marks'}</span>
      </div>
      <div class="interval-tabs" role="tablist" aria-label="Assessment interval">
        <button type="button" role="tab" aria-selected="${academicIntervalKey === 'all'}" class="interval-tab ${academicIntervalKey === 'all' ? 'active' : ''}" data-interval="all">All</button>
        ${intervals.map((interval) => `
          <button type="button" role="tab" aria-selected="${academicIntervalKey === interval.key}" class="interval-tab ${academicIntervalKey === interval.key ? 'active' : ''}" data-interval="${escapeHtml(interval.key)}">${escapeHtml(interval.label)}</button>`).join('')}
      </div>
      ${intervals.length ? renderPerformanceGraph(graphPoints)
        : emptyStateHtml('No marks yet', 'Add your first subject and a dated assessment below — your real graph will appear here. INVICTUS does not invent grades.')}
      ${selectedInterval ? `<p class="muted">${escapeHtml(selectedInterval.count)} assessment${selectedInterval.count === 1 ? '' : 's'} · average ${escapeHtml(selectedInterval.average)}%</p>` : ''}
    </section>

    <div class="card" id="section-subjects" tabindex="-1">
      <h2 class="section-title">Subjects</h2>
      <p class="muted">Full set for your class/stream: use My Subject Combination above. Just one extra subject: quick-add here.</p>
      <div class="form-row">
        <input class="input" id="subjectSearchInput" placeholder="Search subjects..." aria-label="Search subjects" value="${escapeHtml(subjectSearchQuery)}" />
      </div>
      <div class="form-row">
        ${subjectPickerHtml('newSubjectInput', '', 'Search world subjects or type custom…')}
        <button type="button" class="btn-primary" id="addSubjectBtn">Add</button>
      </div>
      <div class="subject-score-list">
        ${subjectRows.map(({ subject, avg, last, count }) => `
          <button type="button" class="subject-score-row ${sub && subject.id === sub.id ? 'selected' : ''}" data-select-sub="${escapeHtml(subject.id)}" aria-pressed="${sub && subject.id === sub.id}">
            <span class="score-circle" style="--score:${avg === null ? 0 : Math.max(0, Math.min(100, avg))}"><span>${avg === null ? '—' : `${escapeHtml(avg)}%`}</span></span>
            <span class="subject-score-main">
              <strong>${escapeHtml(subject.name)}${subject.archived ? ' · Archived' : ''}</strong>
              ${[subject.code, subject.category, subject.teacher].filter(Boolean).length
                ? `<small>${escapeHtml([subject.code, subject.category, subject.teacher].filter(Boolean).join(' · '))}</small>` : ''}
              <small>${last ? `Last: ${escapeHtml(last.mark.exam)} · ${escapeHtml(last.mark.score)}/${escapeHtml(last.mark.max)}${last.dateKey ? ` · ${escapeHtml(last.dateKey)}` : ''}`
                : (selectedInterval ? 'No marks in this interval' : 'No marks yet')}</small>
            </span>
            <span class="subject-score-meta">${count} mark${count === 1 ? '' : 's'}${avg !== null && gradeForPercentage(avg, savedGrading.bands) ? ` · ${escapeHtml(gradeForPercentage(avg, savedGrading.bands).grade)}` : ''}<small>${subject.total ? `${calcSubjectAttendancePct(subject)}% attendance` : 'No attendance yet'}</small></span>
          </button>`).join('') || (state.subjects.length ? '<p class="muted">No subjects match your search.</p>' : '<p class="muted">No subjects yet — add your first real subject above.</p>')}
      </div>
    </div>

    <section class="card" id="section-target-calculator" tabindex="-1" aria-label="Target marks calculator">
      <h2 class="section-title">Target Calculator</h2>
      <p class="muted">Enter your own numbers. This uses plain percentage maths only — it does not assume your college grading or GPA rule.</p>
      <div class="form-row">
        <input class="input" id="targetPctInput" type="number" min="1" max="100" step="any" placeholder="Target %" value="${escapeHtml(targetCalc.targetPct)}" aria-label="Target percentage" />
        <input class="input" id="targetCurrentScoreInput" type="number" min="0" step="any" placeholder="Scored so far" value="${escapeHtml(targetCalc.currentScore)}" aria-label="Marks scored so far" />
      </div>
      <div class="form-row">
        <input class="input" id="targetCurrentMaxInput" type="number" min="1" step="any" placeholder="Out of so far" value="${escapeHtml(targetCalc.currentMax)}" aria-label="Maximum marks so far" />
        <input class="input" id="targetRemainingMaxInput" type="number" min="0" step="any" placeholder="Marks remaining" value="${escapeHtml(targetCalc.remainingMax)}" aria-label="Maximum marks remaining" />
        <button type="button" class="btn-primary" id="calcTargetBtn">Calculate</button>
      </div>
      ${targetCalc.error ? `<p class="muted" role="alert">${escapeHtml(targetCalc.error)}</p>` : ''}
      ${targetResult ? `<p class="target-result" role="status">${targetResult.alreadyReached
        ? `You have already reached ${escapeHtml(targetResult.targetPct)}% of the total ${escapeHtml(targetResult.totalMax)} marks.`
        : targetResult.possible
          ? `You need <strong>${escapeHtml(targetResult.needed)}</strong> of the remaining ${escapeHtml(targetResult.remainingMax)} marks${targetResult.neededPctOfRemaining !== null ? ` (${escapeHtml(targetResult.neededPctOfRemaining)}% of what is left)` : ''} to reach ${escapeHtml(targetResult.targetPct)}%.`
          : `Even full marks in the remaining ${escapeHtml(targetResult.remainingMax)} cannot reach ${escapeHtml(targetResult.targetPct)}% — you would need ${escapeHtml(targetResult.needed)} more marks.`}</p>` : ''}
    </section>

    <section class="card" id="section-grading" tabindex="-1" aria-label="Your grading rule">
      <h2 class="section-title">Grades & GPA — your rule only</h2>
      <p class="muted">INVICTUS does not assume any college grading, GPA or CGPA formula. Type your own bands, one per line as <strong>minimum% grade points</strong> (points optional), for example <strong>90 A+ 4</strong>. Until you save a rule, only plain percentages are shown.</p>
      ${savedGrading.bands.length ? `<p class="target-result">Overall: <strong>${state.subjects.some((x) => !x.archived && (x.marks || []).length) ? `${escapeHtml(overallAvg)}%` : 'no marks yet'}</strong>${overallGrade ? ` · Grade <strong>${escapeHtml(overallGrade.grade)}</strong> by your rule` : ''}${gpa !== null ? ` · GPA (unweighted, your points): <strong>${escapeHtml(gpa)}</strong>` : ' · GPA not shown until every graded subject maps to a band with points'}${calcCreditCgpa(state.subjects, savedGrading.bands) !== null ? ` · CGPA (credit-weighted): <strong>${escapeHtml(calcCreditCgpa(state.subjects, savedGrading.bands))}</strong>` : ' · CGPA needs credits on every graded subject'}.</p>
      ${marksByType(state.subjects).length ? `<p class="muted">By type: ${marksByType(state.subjects).map((g) => `${escapeHtml(g.label)} ${escapeHtml(g.averagePct)}% (${g.count})`).join(' · ')}</p>` : ''}` : '<p class="muted">No grading rule saved yet — no grade or GPA is invented.</p>'}
      <textarea class="textarea" id="gradingBandsInput" rows="4" placeholder="90 A+ 4&#10;80 A 3.7&#10;70 B 3&#10;0 F 0" aria-label="Your grading bands, one per line">${escapeHtml(gradingText)}</textarea>
      ${grading.errors.length && gradingDraft !== null ? `<p class="muted" role="alert">${escapeHtml(grading.errors.join(' '))}</p>` : ''}
      <div class="chip-row">
        <button type="button" class="btn-primary" id="saveGradingBtn">Save my grading rule</button>
        ${savedGrading.bands.length ? '<button type="button" class="btn-secondary" id="clearGradingBtn">Clear rule</button>' : ''}
        <button type="button" class="btn-secondary" data-home-tab="reports">Report / Print PDF</button>
      </div>
    </section>

    <section class="card" id="section-attendance" tabindex="-1" aria-label="Attendance">
      <div class="section-head">
        <h2 class="section-title">Attendance</h2>
        <span class="muted">${overallAtt.total ? `${escapeHtml(overallAtt.pct)}% overall (${escapeHtml(overallAtt.attended)}/${escapeHtml(overallAtt.total)})` : 'No classes recorded yet'}</span>
      </div>
      <div class="form-row"><label class="planner-field"><span>Attendance date (backdate or correct a past day)</span>
        <input class="input" id="attendanceDateInput" type="date" max="${escapeHtml(plannerTodayKey())}" value="${escapeHtml(plannerValidDateKey(attendanceDate) ? attendanceDate : plannerTodayKey())}" /></label></div>
      ${state.subjects.filter((s) => !s.archived).length ? state.subjects.filter((s) => !s.archived).map((subject) => {
        const req = savedThreshold > 0 && subject.total ? calcAttendanceThreshold(subject.attended, subject.total, savedThreshold) : null;
        return `
        <div class="row-item att-row">
          <div><strong>${escapeHtml(subject.name)}</strong>
            <div class="muted">${subject.total ? `${calcSubjectAttendancePct(subject)}% · ${escapeHtml(subject.attended)}/${escapeHtml(subject.total)} classes` : 'No classes yet'}${req && req.mustAttend > 0 ? ` · attend next ${req.mustAttend} to reach ${escapeHtml(savedThreshold)}%` : req && req.safeToMiss !== null ? ` · can miss ${req.safeToMiss} and stay ≥ ${escapeHtml(savedThreshold)}%` : ''}</div></div>
          <span class="chip-row att-actions">
            <button type="button" class="chip-btn" data-att-sub="${escapeHtml(subject.id)}">Present</button>
            <button type="button" class="chip-btn" data-abs-sub="${escapeHtml(subject.id)}">Absent</button>
            <button type="button" class="chip-btn" data-leave-sub="${escapeHtml(subject.id)}">Leave</button>
            <button type="button" class="chip-btn" data-cancelled-sub="${escapeHtml(subject.id)}">Cancelled</button>
          </span>
        </div>`; }).join('')
        : emptyStateHtml('No subjects yet', 'Add a subject above, then mark Present/Absent here. Each mark is saved with today\'s real date.')}
      <div class="section-head att-month-head">
        <h3 class="section-title att-subtitle">${escapeHtml(plannerMonthLabel(attendanceMonth))}</h3>
        <span class="calendar-nav">
          <button type="button" class="chip-btn" data-att-month="prev" aria-label="Previous month">‹</button>
          <button type="button" class="chip-btn" data-att-month="today">This month</button>
          <button type="button" class="chip-btn" data-att-month="next" aria-label="Next month">›</button>
        </span>
      </div>
      <p class="muted">${attMonth.pct === null
        ? 'No dated attendance records this month.'
        : `Dated records this month: ${escapeHtml(attMonth.present)} present · ${escapeHtml(attMonth.absent)} absent · ${escapeHtml(attMonth.pct)}%${attMonth.cancelled ? ` · ${escapeHtml(attMonth.cancelled)} cancelled (not counted)` : ''}${attMonth.leave ? ` · ${escapeHtml(attMonth.leave)} leave (not counted)` : ''}.`} Older baseline counts stay in subject totals and are not placed on a day.</p>
      <div class="calendar-weekdays" aria-hidden="true">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="calendar-grid att-calendar">
        ${attMonthCells.map((cell) => `<div class="calendar-day att-day ${cell.inMonth ? '' : 'other-month'} ${cell.isToday ? 'is-today' : ''} ${cell.summary && cell.summary.absent ? 'has-absent' : ''} ${cell.summary && cell.summary.present && !cell.summary.absent ? 'has-present' : ''}" aria-label="${escapeHtml(plannerFormatDate(cell.dateKey))}${cell.summary ? `, ${cell.summary.present} present, ${cell.summary.absent} absent${cell.summary.leave ? `, ${cell.summary.leave} leave` : ''}` : ''}">
          <span>${cell.day}</span>
          ${cell.summary ? `<span class="att-day-meta">${cell.summary.present ? `P${cell.summary.present}` : ''}${cell.summary.absent ? ` A${cell.summary.absent}` : ''}${cell.summary.leave ? ` L${cell.summary.leave}` : ''}</span>` : '<span class="att-day-meta"></span>'}
        </div>`).join('')}
      </div>
      <h3 class="section-title att-subtitle">Recent history</h3>
      ${attHistory.length ? attHistory.map((record) => `
        <div class="row-item"><div><strong>${escapeHtml(record.subjectName)}</strong>
          <div class="muted">${escapeHtml(plannerFormatDate(record.dateKey))}</div></div>
          <span class="chip-row"><span class="type-chip ${record.status === 'present' ? 'chip-class' : 'chip-deadline'}">${escapeHtml(record.status)}</span>
          <button type="button" class="chip-btn planner-delete" data-delete-attendance="${escapeHtml(record.id)}" aria-label="Delete this attendance record">Delete</button></span></div>`).join('')
        : '<p class="muted">No dated attendance history yet. Marks you save from today will appear here.</p>'}
      <h3 class="section-title att-subtitle">Attendance threshold</h3>
      ${thresholdResult ? `
        <p class="muted">Your saved threshold is <strong>${escapeHtml(thresholdResult.thresholdPct)}%</strong>. Overall attendance: <strong>${thresholdResult.pct === null ? 'no classes recorded yet' : `${escapeHtml(thresholdResult.pct)}% (${escapeHtml(thresholdResult.attended)}/${escapeHtml(thresholdResult.total)})`}</strong>.</p>
        ${thresholdResult.pct === null ? '<p class="muted">Record Present/Absent above, then safe-to-miss guidance will appear here.</p>'
          : thresholdResult.mustAttend === null ? '<p class="muted">A 100% threshold cannot be recovered after an absence. Lower the threshold if your college allows it.</p>'
          : thresholdResult.mustAttend > 0 ? `<p class="target-result">Attend the next <strong>${escapeHtml(thresholdResult.mustAttend)}</strong> class${thresholdResult.mustAttend === 1 ? '' : 'es'} in a row to reach ${escapeHtml(thresholdResult.thresholdPct)}%.</p>`
          : `<p class="target-result">You can miss <strong>${escapeHtml(thresholdResult.safeToMiss)}</strong> more class${thresholdResult.safeToMiss === 1 ? '' : 'es'} and stay at or above ${escapeHtml(thresholdResult.thresholdPct)}%.</p>`}`
        : '<p class="muted">No threshold saved yet. INVICTUS does not assume 75% or any college rule — enter the threshold your college actually requires.</p>'}
      <div class="form-row">
        <input class="input" id="attendanceThresholdInput" type="number" min="1" max="100" step="any" placeholder="Required attendance %" value="${Number.isFinite(savedThreshold) && savedThreshold > 0 ? escapeHtml(savedThreshold) : ''}" aria-label="Required attendance percentage" />
        <button type="button" class="btn-primary" id="saveAttendanceThresholdBtn">Save threshold</button>
      </div>
    </section>

    ${
      sub
        ? `
      <div class="card" id="section-marksheets" tabindex="-1">
        <h2 class="section-title">${escapeHtml(sub.name)} · Marksheets</h2>
        <p class="muted">Avg: <strong>${(sub.marks || []).length ? `${subAvg}%` : 'No marks yet'}</strong>${calcWeightedSubjectAverage(sub) !== null ? ` · Weighted: <strong>${escapeHtml(calcWeightedSubjectAverage(sub))}%</strong>` : ''} · Syllabus: <strong>${syllPct}%</strong> · Attendance: <strong>${sub.total ? `${attPct}%` : 'No classes yet'}</strong>${sub.archived ? ' · <strong>Archived (history preserved)</strong>' : ''}</p>
        ${sub.description ? `<p class="muted">${escapeHtml(sub.description)}</p>` : ''}
        <details class="subject-details-edit">
          <summary>Subject details (code, category, stream, board, marks, teacher, credits)</summary>
          <div class="form-row">
            <input class="input" id="subCodeInput" placeholder="Code" aria-label="Subject code" value="${escapeHtml(sub.code || '')}" />
            <input class="input" id="subCategoryInput" placeholder="Category" aria-label="Subject category" value="${escapeHtml(sub.category || '')}" />
          </div>
          <div class="form-row">
            <input class="input" id="subTeacherInput" placeholder="Teacher" aria-label="Teacher" value="${escapeHtml(sub.teacher || '')}" />
            <input class="input" id="subCreditsInput" type="number" min="0" max="30" step="any" placeholder="Credits" aria-label="Subject credits" value="${Number(sub.credits) > 0 ? escapeHtml(sub.credits) : ''}" />
          </div>
          <textarea class="textarea" id="subDescriptionInput" rows="2" placeholder="Description" aria-label="Subject description">${escapeHtml(sub.description || '')}</textarea>
          <div class="form-row">
            <input class="input" id="subStreamInput" placeholder="Stream" aria-label="Stream" value="${escapeHtml(sub.stream || '')}" />
            <input class="input" id="subBoardInput" placeholder="Board" aria-label="Board" value="${escapeHtml(sub.board || '')}" />
          </div>
          <div class="form-row">
            <input class="input" id="subClassYearInput" placeholder="Class / Year" aria-label="Class or year" value="${escapeHtml(sub.classYear || '')}" />
            <input class="input" id="subSemesterInput" placeholder="Semester" aria-label="Semester" value="${escapeHtml(sub.semester || '')}" />
          </div>
          <div class="form-row">
            <input class="input" id="subMaxMarksInput" type="number" min="0" step="any" placeholder="Maximum marks" aria-label="Maximum marks" value="${sub.maxMarks ?? ''}" />
            <input class="input" id="subPassMarksInput" type="number" min="0" step="any" placeholder="Passing marks" aria-label="Passing marks" value="${sub.passMarks ?? ''}" />
            <input class="input" id="subTargetMarksInput" type="number" min="0" step="any" placeholder="Target marks" aria-label="Target marks" value="${sub.targetMarks ?? ''}" />
          </div>
          <div class="form-row">
            <select class="input select" id="subExamTypeInput" aria-label="Exam type">
              <option value="">Exam type…</option>
              ${(typeof SUBJECT_EXAM_TYPES!=='undefined'?SUBJECT_EXAM_TYPES:['Theory','Practical','Other']).map((t) => `<option value="${escapeHtml(t)}" ${sub.examType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
            <select class="input select" id="subSelectionTypeInput" aria-label="Compulsory optional or elective">
              ${(typeof SUBJECT_SELECTION_TYPES!=='undefined'?SUBJECT_SELECTION_TYPES:['compulsory','optional','elective']).map((t) => `<option value="${t}" ${(sub.selectionType || 'optional') === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <textarea class="textarea" id="subNoteInput" rows="2" placeholder="Custom notes" aria-label="Custom notes">${escapeHtml(sub.note || '')}</textarea>
          <div class="chip-row">
            <button type="button" class="btn-primary" id="saveSubjectDetailsBtn">Save details</button>
            <button type="button" class="btn-secondary" id="shareMarksBtn">Share marks</button>
          </div>
        </details>
        <div class="form-row">
          <input class="input" id="renameSubjectInput" value="${escapeHtml(sub.name)}" aria-label="Subject name" />
          <button type="button" class="btn-secondary" id="renameSubjectBtn">Rename</button>
          <button type="button" class="btn-secondary" id="deleteSubjectBtn">${sub.archived ? 'Restore' : 'Archive'}</button>
        </div>

        <div class="form-row">
          <input class="input" id="examNameInput" placeholder="Exam (e.g. Unit Test 2)" aria-label="Exam name" />
          <input class="input" id="examScoreInput" type="number" min="0" step="any" placeholder="Score" aria-label="Score" />
          <input class="input" id="examMaxInput" type="number" min="1" step="any" value="100" aria-label="Maximum marks" />
        </div>
        <div class="form-row">
          <input class="input" id="examDateInput" type="date" value="${escapeHtml(todayDateString())}" aria-label="Assessment date" />
          <select class="input select" id="examTypeSelect" aria-label="Assessment type">
            ${MARK_TYPES.map((type) => `<option value="${type}">${markTypeLabel(type)}</option>`).join('')}
          </select>
          <input class="input" id="examWeightInput" type="number" min="0.1" max="100" step="any" value="1" aria-label="Assessment weight" />
          <button type="button" class="btn-primary" id="saveMarkBtn">Save mark</button>
        </div>
        ${(sub.marks || []).length ? [...sub.marks].reverse()
          .map((m) => `<div class="row-item"><span>${escapeHtml(m.exam)} <small class="mark-date">${escapeHtml(markTypeLabel(m.type))} · weight ${escapeHtml(Number(m.weight) > 0 ? m.weight : 1)}</small>${getAssessmentDateKey(m) ? `<small class="mark-date">${escapeHtml(getAssessmentDateKey(m))}</small>` : ''}</span><span class="chip-row"><strong>${escapeHtml(m.score)}/${escapeHtml(m.max)} · ${escapeHtml(calcAssessmentPercentage(m))}%</strong>
          <button type="button" class="chip-btn" data-edit-mark="${escapeHtml(m.id)}">Edit</button>
          <button type="button" class="chip-btn planner-delete" data-delete-mark="${escapeHtml(m.id)}">Delete</button></span></div>`)
          .join('') : '<p class="muted">No marks for this subject yet.</p>'}
        ${editingMarkId ? '<p class="muted">Editing a mark — change the fields above and tap Save mark. <button type="button" class="text-link" id="cancelEditMarkBtn">Cancel edit</button></p>' : ''}

        <div class="form-row">
          <input class="input" id="chapterTitleInput" placeholder="Add chapter..." aria-label="New chapter title" />
          <button type="button" class="btn-primary" id="addChapterBtn">Add</button>
        </div>
        ${(sub.chapters || []).length ? sub.chapters
          .map(
            (c) => `
            <div class="row-item">
              <span style="${c.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${escapeHtml(c.title)} ${c.tough ? '· Tough' : ''}</span>
              <span class="chip-row"><button type="button" class="chip-btn" data-toggle-ch="${escapeHtml(c.id)}">${c.done ? 'Done' : 'Complete'}</button>
              <button type="button" class="chip-btn" data-rename-ch="${escapeHtml(c.id)}">Rename</button>
              <button type="button" class="chip-btn planner-delete" data-delete-ch="${escapeHtml(c.id)}">Delete</button></span>
            </div>`
          )
          .join('') : '<p class="muted">No chapters yet.</p>'}

        <textarea class="textarea" id="subjectNoteArea" rows="2" placeholder="Subject notes..." aria-label="Subject notes">${escapeHtml(sub.note || '')}</textarea>
      </div>`
        : '<div class="card" id="section-marksheets" tabindex="-1"><p class="muted">After adding a subject, you can add its marks, chapters, attendance and notes here.</p></div>'
    }
  `;
}

function plannerTypeLabel(type) {
  return {
    task: 'Task', homework: 'Homework', deadline: 'Deadline', assignment: 'Assignment',
    event: 'Event', class: 'Class',
  }[type] || 'Item';
}

function plannerIsTaskType(type) {
  return ['task', 'homework', 'deadline', 'assignment'].includes(type);
}

function renderPlannerItemButtons(item) {
  return `
    <span class="planner-item-actions">
      ${plannerIsTaskType(item.type) ? `
        <button type="button" class="star-btn ${item.starred ? 'starred' : ''}"
          data-star-task="${escapeHtml(item.id)}"
          aria-pressed="${item.starred}"
          aria-label="${item.starred ? 'Unstar' : 'Star'} ${escapeHtml(item.title)}">${item.starred ? '★' : '☆'}</button>
        <button type="button" class="chip-btn" data-toggle-hw="${escapeHtml(item.id)}">${item.done ? 'Reopen' : 'Done'}</button>` : ''}
      <button type="button" class="chip-btn" data-edit-planner="${escapeHtml(item.type)}:${escapeHtml(item.id)}"
        aria-label="Edit ${escapeHtml(item.title)}">Edit</button>
      <button type="button" class="chip-btn planner-delete"
        data-delete-planner="${escapeHtml(item.type)}:${escapeHtml(item.id)}"
        aria-label="Delete ${escapeHtml(item.title)}">Delete</button>
    </span>`;
}

function renderPlannerTimelineItem(item) {
  return `
    <li class="timeline-item ${item.done ? 'is-done' : ''}">
      <span class="timeline-time">${escapeHtml(item.timeLabel || 'Any time')}</span>
      <span class="timeline-dot dot-${escapeHtml(item.type)}" aria-hidden="true"></span>
      <div class="timeline-body">
        <div class="timeline-head">
          <strong>${escapeHtml(item.title)}</strong>
          <span class="type-chip chip-${escapeHtml(item.type)}">${escapeHtml(plannerTypeLabel(item.type))}</span>
        </div>
        <p class="muted">${escapeHtml(item.meta)}${item.dueLabel ? ` · ${escapeHtml(item.dueLabel)}` : ''}${item.subtaskTotal ? ` · ${item.subtaskDone}/${item.subtaskTotal} subtasks` : ''}</p>
        ${renderPlannerItemButtons(item)}
      </div>
    </li>`;
}

function renderPlannerTodoItem(item) {
  const subtasks = plannerSubtasks(item.raw);
  return `
    <article class="todo-item ${item.done ? 'is-done' : ''}">
      <div class="todo-head">
        <button type="button" class="todo-check" data-toggle-hw="${escapeHtml(item.id)}"
          aria-label="Mark ${escapeHtml(item.title)} done">${item.done ? '✓' : ''}</button>
        <div class="todo-main">
          <strong>${escapeHtml(item.title)}</strong>
          <p class="muted">${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)} · ${escapeHtml(item.dueLabel)}${item.subtaskTotal ? ` · ${item.subtaskDone}/${item.subtaskTotal} subtasks done` : ''}</p>
        </div>
        <button type="button" class="star-btn ${item.starred ? 'starred' : ''}"
          data-star-task="${escapeHtml(item.id)}" aria-pressed="${item.starred}"
          aria-label="${item.starred ? 'Unstar' : 'Star'} ${escapeHtml(item.title)}">${item.starred ? '★' : '☆'}</button>
      </div>
      ${subtasks.length ? `
        <ul class="subtask-list">
          ${subtasks.map((sub) => `
            <li class="${sub.done ? 'is-done' : ''}">
              <button type="button" class="subtask-check" data-toggle-subtask="${escapeHtml(item.id)}:${escapeHtml(sub.id)}"
                aria-label="Toggle subtask ${escapeHtml(sub.title)}">${sub.done ? '✓' : ''}</button>
              <span>${escapeHtml(sub.title)}</span>
            </li>`).join('')}
        </ul>` : ''}
      <div class="form-row subtask-add">
        <input class="input" id="subtaskInput-${escapeHtml(item.id)}" placeholder="Add a subtask..." aria-label="New subtask for ${escapeHtml(item.title)}" />
        <button type="button" class="btn-secondary" data-add-subtask="${escapeHtml(item.id)}">Add subtask</button>
      </div>
    </article>`;
}

function renderPlannerQuickCreate(selectedKey) {
  if (!plannerQuickOpen) return '';
  const type = plannerQuickType;
  const isTask = plannerIsTaskType(type);
  const dateValue = plannerDraft.date || selectedKey;
  const plannerSubjectName = plannerDraft.subjectName || subjectNameForId(plannerDraft.subjectId);
  return `
    <section class="card planner-quick" aria-label="Quick create">
      <div class="section-head">
        <h2 class="section-title">${plannerEditing ? 'Edit item' : 'Quick create'}</h2>
        <button type="button" class="text-link" id="plannerCancelBtn">Close</button>
      </div>
      <div class="chip-row planner-type-row" role="group" aria-label="What to add">
        ${['task', 'homework', 'deadline', 'assignment', 'event', 'class'].map((option) => `
          <button type="button" class="filter-chip ${type === option ? 'active' : ''}"
            data-quick-type="${option}" aria-pressed="${type === option}">${plannerTypeLabel(option)}</button>`).join('')}
      </div>
      <div class="form-row">
        <input class="input" id="plannerTitleInput" placeholder="${type === 'class' ? 'Class or study session title' : `${plannerTypeLabel(type)} title`}"
          value="${escapeHtml(plannerDraft.title)}" aria-label="Title" />
      </div>
      <div class="form-row">
        <label class="planner-field"><span>${type === 'class' ? 'Class day (repeats weekly)' : isTask ? 'Due date' : 'Date'}</span>
          <input class="input" id="plannerDateInput" type="date" value="${escapeHtml(dateValue)}" /></label>
        <label class="planner-field"><span>${isTask ? 'Due time (optional)' : 'Start time'}</span>
          <input class="input" id="plannerTimeInput" type="time" value="${escapeHtml(plannerDraft.time)}" /></label>
        ${!isTask ? `<label class="planner-field"><span>End time (optional)</span>
          <input class="input" id="plannerEndTimeInput" type="time" value="${escapeHtml(plannerDraft.endTime)}" /></label>` : ''}
      </div>
      ${type !== 'event' ? `
      <div class="form-row">
        ${subjectPickerHtml('plannerSubjectSelect', plannerSubjectName)}
        ${isTask ? `<select class="select" id="plannerPrioritySelect" aria-label="Priority">
          ${['Low', 'Medium', 'High'].map((priority) =>
            `<option ${plannerDraft.priority === priority ? 'selected' : ''}>${priority}</option>`).join('')}
        </select>` : ''}
      </div>` : ''}
      ${isTask ? `
      <textarea class="textarea" id="plannerSubtasksInput" rows="3"
        placeholder="Subtasks — one per line (optional)" aria-label="Subtasks, one per line">${escapeHtml(plannerDraft.subtasks)}</textarea>` : ''}
      ${type === 'class' ? `
      <div class="form-row">
        <input class="input" id="plannerRoomInput" placeholder="Room (optional)" aria-label="Room" value="${escapeHtml(plannerDraft.room)}" />
        <input class="input" id="plannerTeacherInput" placeholder="Teacher (optional)" aria-label="Teacher" value="${escapeHtml(plannerDraft.teacher)}" />
      </div>
      <div class="form-row">
        <select class="select" id="plannerClassKindSelect" aria-label="Class or break">
          <option value="class" ${plannerDraft.classKind === 'class' ? 'selected' : ''}>Class</option>
          <option value="break" ${plannerDraft.classKind === 'break' ? 'selected' : ''}>Break</option>
        </select>
        <select class="select" id="plannerClassRecurrenceSelect" aria-label="Class recurrence">
          <option value="weekly" ${plannerDraft.classRecurrence === 'weekly' ? 'selected' : ''}>Repeats weekly</option>
          <option value="daily" ${plannerDraft.classRecurrence === 'daily' ? 'selected' : ''}>Every day</option>
          <option value="once" ${plannerDraft.classRecurrence === 'once' ? 'selected' : ''}>One time only</option>
        </select>
      </div>` : ''}
      ${isTask ? `
      <div class="form-row">
        <select class="select" id="plannerTaskRecurrenceSelect" aria-label="Task recurrence">
          ${TASK_RECURRENCES.map((r) => `<option value="${r}" ${plannerDraft.taskRecurrence === r ? 'selected' : ''}>${r === 'none' ? 'Does not repeat' : `Repeats ${r}`}</option>`).join('')}
        </select>
        <label class="btn-secondary file-label" for="plannerAttachmentInput" tabindex="0" role="button">${plannerAttachment ? `Attached: ${escapeHtml(plannerAttachment.name)}` : 'Attach tiny file (max ~7 KB)'}</label>
        <input class="input" id="plannerAttachmentInput" type="file" accept="image/png,image/jpeg,image/webp,text/plain,application/pdf" hidden />
      </div>` : ''}
      <p class="muted">${type === 'class'
        ? 'A class repeats every week on the weekday you pick. INVICTUS does not guess your college timetable — add only your real slots.'
        : isTask
          ? 'Date is optional. Without a date it stays in the unified list as “No due date saved”, never placed on a guessed day.'
          : 'Events appear on the calendar and in Upcoming events on their real date.'}</p>
      <button type="button" class="btn-primary planner-save" id="plannerSaveBtn">${plannerEditing ? 'Save changes' : `Save ${escapeHtml(plannerTypeLabel(type).toLowerCase())}`}</button>
    </section>`;
}

function renderPlanner() {
  const todayKey = plannerTodayKey();
  if (!plannerValidDateKey(plannerSelectedDate)) plannerSelectedDate = todayKey;
  if (!/^\d{4}-\d{2}$/.test(plannerMonth)) plannerMonth = plannerMonthKey(todayKey);
  const selectedKey = plannerSelectedDate;
  const cells = plannerMonthCells(state, plannerMonth, todayKey, selectedKey);
  const dayItems = plannerDayItems(state, selectedKey);
  const todoToday = plannerTodoToday(state, todayKey);
  const upcoming = plannerUpcomingEvents(state, todayKey, 5);
  const undatedEvents = plannerUndatedEvents(state);
  const unifiedAll = plannerFilter === 'done'
    ? plannerUnifiedItems(state, 'all', todayKey).filter((item) => item.done)
    : plannerUnifiedItems(state, plannerFilter, todayKey);
  const unified = plannerPriorityFilter
    ? unifiedAll.filter((item) => item.raw?.priority === plannerPriorityFilter)
    : unifiedAll;
  const pendingToday = todoToday.length;
  const focusToday = lifeFocusSummary(state, todayKey);
  // Step 20: Day/Week/Month timetable views + week date strip +
  // now-line (Step 19 system styling; Planner photo not copied).
  if (!['day', 'week', 'month'].includes(plannerView)) plannerView = 'day';
  const strip = plannerDateStrip(state, selectedKey, todayKey);
  const weekDays = plannerWeekItems(state, selectedKey);
  const nowDate = new Date();
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowLabel = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
  const timelineHtml = (() => {
    if (!dayItems.length) return '';
    const rows = [];
    let nowInserted = selectedKey !== todayKey;
    dayItems.forEach((item) => {
      if (!nowInserted && item.startMinutes !== null && item.startMinutes >= nowMinutes) {
        rows.push(`<li class="timeline-now" aria-label="Now, ${nowLabel}"><span>${nowLabel}</span><i></i><em>Now</em></li>`);
        nowInserted = true;
      }
      rows.push(renderPlannerTimelineItem(item));
    });
    if (!nowInserted) {
      rows.push(`<li class="timeline-now" aria-label="Now, ${nowLabel}"><span>${nowLabel}</span><i></i><em>Now</em></li>`);
    }
    return `<ol class="timeline">${rows.join('')}</ol>`;
  })();

  return `
    <section class="planner-hero" aria-label="Planner summary">
      <div>
        <p class="stat-label">Planner</p>
        <h2 class="planner-hero-title">${escapeHtml(plannerFormatDate(todayKey))}</h2>
        <p class="muted">${pendingToday
          ? `${pendingToday} item${pendingToday === 1 ? '' : 's'} need attention today (due, overdue or starred).`
          : 'Nothing due, overdue or starred today.'}</p>
      </div>
      <button type="button" class="planner-add-btn" id="plannerAddBtn"
        aria-expanded="${plannerQuickOpen}" aria-label="Add task, homework, deadline, event or class">+ Add</button>
    </section>

    ${renderPlannerQuickCreate(selectedKey)}

    <section class="card planner-views" aria-label="Timetable views">
      <div class="section-head">
        <h2 class="section-title">Timetable</h2>
        <span class="chip-row planner-view-row" role="group" aria-label="Day, week or month view">
          ${[['day', 'Day'], ['week', 'Week'], ['month', 'Month']].map(([view, label]) =>
            `<button type="button" class="filter-chip ${plannerView === view ? 'active' : ''}" data-planner-view="${view}" aria-pressed="${plannerView === view}">${label}</button>`).join('')}
        </span>
      </div>
      <div class="date-strip" role="group" aria-label="Week dates">
        ${strip.map((day) => `<button type="button"
          class="date-strip-day ${day.isSelected ? 'is-selected' : ''} ${day.isToday ? 'is-today' : ''}"
          data-cal-date="${escapeHtml(day.dateKey)}" aria-pressed="${day.isSelected}"
          aria-label="${escapeHtml(plannerFormatDate(day.dateKey))}${day.count ? `, ${day.count} item${day.count === 1 ? '' : 's'}` : ''}">
          <span>${escapeHtml(day.weekdayShort)}</span><strong>${day.day}</strong>
          ${day.pendingCount ? `<small>${day.pendingCount}</small>` : '<small></small>'}
        </button>`).join('')}
      </div>
      <p class="muted">Classes, exams, deadlines, study tasks and events — only on their real dates. Exams saved as events appear here too.</p>
    </section>

    ${plannerView === 'month' ? `
    <section class="card planner-calendar" id="section-calendar" tabindex="-1" aria-label="Calendar">
      <div class="section-head">
        <h2 class="section-title">${escapeHtml(plannerMonthLabel(plannerMonth))}</h2>
        <span class="calendar-nav">
          <button type="button" class="chip-btn" data-cal-nav="prev" aria-label="Previous month">‹</button>
          <button type="button" class="chip-btn" data-cal-nav="today">Today</button>
          <button type="button" class="chip-btn" data-cal-nav="next" aria-label="Next month">›</button>
        </span>
      </div>
      <div class="calendar-weekdays" aria-hidden="true">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => `<span>${day}</span>`).join('')}
      </div>
      <div class="calendar-grid">
        ${cells.map((cell) => `
          <button type="button"
            class="calendar-day ${cell.inMonth ? '' : 'other-month'} ${cell.isToday ? 'is-today' : ''} ${cell.isSelected ? 'is-selected' : ''}"
            data-cal-date="${escapeHtml(cell.dateKey)}"
            aria-pressed="${cell.isSelected}"
            aria-label="${escapeHtml(plannerFormatDate(cell.dateKey))}${cell.count ? `, ${cell.count} item${cell.count === 1 ? '' : 's'}` : ''}">
            <span>${cell.day}</span>
            ${cell.count ? `<span class="calendar-dots">${cell.types.slice(0, 3).map((type) =>
              `<i class="dot-${escapeHtml(type)}"></i>`).join('')}</span>` : '<span class="calendar-dots"></span>'}
          </button>`).join('')}
      </div>
      <p class="muted calendar-legend">Dots come only from your saved classes, events and due dates.</p>
    </section>
    ` : ''}

    <section class="card" aria-label="Schedule timeline">
      <div class="section-head">
        <h2 class="section-title">${plannerView === 'week' ? 'Week schedule' : `Schedule · ${escapeHtml(plannerFormatDate(selectedKey))}`}</h2>
        <button type="button" class="text-link" data-planner-add="event">Add event</button>
      </div>
      ${plannerView === 'week' ? weekDays.map((day) => `
        <div class="week-day ${day.dateKey === todayKey ? 'is-today' : ''}">
          <button type="button" class="week-day-head" data-cal-date="${escapeHtml(day.dateKey)}">
            <strong>${escapeHtml(plannerFormatDate(day.dateKey))}</strong>
            <span class="muted">${day.items.length ? `${day.items.length} item${day.items.length === 1 ? '' : 's'}` : 'Nothing scheduled'}</span>
          </button>
          ${day.items.map((item) => `<div class="row-item"><div><strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(item.timeLabel || 'Any time')} · ${escapeHtml(plannerTypeLabel(item.type))}${item.meta ? ` · ${escapeHtml(item.meta)}` : ''}</div></div>
            ${renderPlannerItemButtons(item)}</div>`).join('')}
        </div>`).join('')
        : dayItems.length ? timelineHtml
        : emptyStateHtml('Nothing scheduled this day', 'Add a class, event, homework or deadline with the + Add button and it will appear here on its real date.')}
    </section>

    <section class="card planner-todo" aria-label="To do today">
      <div class="section-head">
        <h2 class="section-title">To Do Today</h2>
        <button type="button" class="text-link" data-planner-add="task">Add task</button>
      </div>
      ${todoToday.length ? todoToday.map(renderPlannerTodoItem).join('')
        : '<p class="muted">No tasks due today, nothing overdue, and nothing starred. Star any task in the list below to keep it here.</p>'}
    </section>

    <section class="card" aria-label="Upcoming events">
      <h2 class="section-title">Upcoming Events</h2>
      ${upcoming.length ? upcoming.map((item) => `
        <div class="row-item">
          <div><strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(plannerFormatDate(item.dateKey))}${item.timeLabel ? ` · ${escapeHtml(item.timeLabel)}` : ''}</div></div>
          <span class="type-chip chip-event">${escapeHtml(item.meta)}</span>
        </div>`).join('')
        : '<p class="muted">No upcoming dated events yet.</p>'}
      ${undatedEvents.length ? `
        <p class="muted">Saved without a real date (shown as saved, not placed on the calendar):</p>
        ${undatedEvents.map((item) => `
          <div class="row-item"><div><strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(item.savedDateText || 'No date saved')}</div></div>
            <span class="type-chip chip-event">${escapeHtml(item.meta)}</span></div>`).join('')}` : ''}
    </section>

    <section class="card" id="section-planner-items" tabindex="-1" aria-label="All planner items">
      <h2 class="section-title">Timetable · Homework · Tasks · Deadlines · Events</h2>
      <div class="chip-row planner-filter-row" role="group" aria-label="Filter planner items">
        ${[['all', 'All'], ['class', 'Classes'], ['homework', 'Homework'], ['assignment', 'Assignments'],
           ['task', 'Tasks'], ['deadline', 'Deadlines'], ['event', 'Events'], ['done', 'Completed']]
          .map(([filter, label]) => `
          <button type="button" class="filter-chip ${plannerFilter === filter ? 'active' : ''}"
            data-planner-filter="${filter}" aria-pressed="${plannerFilter === filter}">${label}</button>`).join('')}
      </div>
      <div class="form-row">
        <input class="input" id="plannerSearchInput" placeholder="Search planner…" aria-label="Search planner items" value="${escapeHtml(plannerSearchQuery)}" />
        <select class="select" id="plannerPriorityFilterSelect" aria-label="Filter by priority">
          <option value="">All priorities</option>
          ${['High', 'Medium', 'Low'].map((pr) => `<option ${plannerPriorityFilter === pr ? 'selected' : ''}>${pr}</option>`).join('')}
        </select>
      </div>
      ${unified.length ? unified.map((item) => `
        <div class="row-item planner-unified-row ${item.done ? 'is-done' : ''}" data-planner-row="${escapeHtml([item.title, item.meta].join(' ').toLocaleLowerCase())}">
          <div class="planner-unified-main">
            <strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)} · ${escapeHtml(
              item.type === 'class' ? item.weekdayLabel
                : item.type === 'event'
                  ? (item.dateKey ? plannerFormatDate(item.dateKey) : `Saved date: ${item.savedDateText || 'none'}`)
                  : item.dueLabel)}${item.timeLabel ? ` · ${escapeHtml(item.timeLabel)}` : ''}${item.subtaskTotal ? ` · ${item.subtaskDone}/${item.subtaskTotal} subtasks` : ''}${item.raw?.recurrence && item.raw.recurrence !== 'none' ? ` · repeats ${escapeHtml(item.raw.recurrence)}` : ''}${item.raw?.attachment ? ` · attachment: ${escapeHtml(item.raw.attachment.name)}` : ''}</div>
          </div>
          ${renderPlannerItemButtons(item)}
        </div>`).join('')
        : `<p class="muted">Nothing here yet${plannerFilter === 'all' ? '' : ' for this filter'}. Use + Add to create your first real planner item.</p>`}
    </section>

    <div class="card">
      <div class="section-head">
        <h2 class="section-title">Focus Timer</h2>
        <button type="button" class="text-link" data-home-tab="life">Open Life + Focus</button>
      </div>
      <p class="muted">${lifeTimer.running
        ? `${escapeHtml(LIFE_FOCUS_MODES[lifeTimer.mode].label)} timer running · ${escapeHtml(lifeFormatClock(lifeTimer.remainingSeconds))} left.`
        : focusToday.todayCount
          ? `${escapeHtml(lifeFormatDuration(focusToday.todaySeconds))} of dated focus saved today.`
          : 'No dated focus session saved today yet. Start a Pomodoro in Life + Focus.'}</p>
    </div>
  `;
}


// Step 14 — chat home helpers. The thread holds only commands HARI
// actually sent this session and replies computed from real local data.
function chatPush(role, text) {
  const clean = String(text || '').trim().slice(0, 1000);
  if (!clean) return;
  chatThread = [...chatThread, { role, text: clean }].slice(-50);
}

function chatSearchResultsHtml(query) {
  if (!String(query || '').trim()) {
    return '<p class="muted chat-search-hint">Search your real notes, tasks and subjects. No trending list, no other people.</p>';
  }
  const results = chatSearchAll(state, query, plannerTodayKey());
  if (!results.length) {
    return `<p class="muted">Nothing in your saved notes, tasks or subjects matches “${escapeHtml(query.trim())}”.</p>`;
  }
  return `<ul class="chat-result-list">${results.map((item) => `
    <li><button type="button" class="chat-result" data-chat-open="${escapeHtml(item.kind)}:${escapeHtml(item.id)}">
      <span class="chat-result-badge" aria-hidden="true">${escapeHtml(chatInitials(item.title))}</span>
      <span class="chat-result-main"><strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.meta)}</small></span>
    </button></li>`).join('')}</ul>`;
}

function chatThreadHtml(todayKey) {
  const messages = chatThread.length ? chatThread
    : [{ role: 'assistant', text: chatGreeting(state, todayKey) }];
  return messages.map((message) => `
    <div class="chat-row ${message.role === 'user' ? 'is-user' : 'is-assistant'}">
      ${message.role === 'assistant'
        ? '<span class="chat-orb chat-orb-mini" aria-hidden="true"><span>IN</span></span>' : ''}
      <p class="chat-bubble">${escapeHtml(message.text)}</p>
    </div>`).join('');
}

function voiceStatusText() {
  if (!chatVoiceSupported(window)) {
    return 'Voice input is not supported in this browser. Typing below works fully, including offline.';
  }
  if (voiceState === 'listening') return 'Listening… speak a command, then check the text before sending.';
  if (voiceMessage) return voiceMessage;
  return 'Tap the orb to speak a command. You check the text before anything is sent or saved.';
}

// Step 7 — Notes + local assistant entry, polished in Step 14. Honest labelling everywhere:
// this is not connected AI and there are no fake chats or people.
function renderAssistantPanel() {
  const todayKey = plannerTodayKey();
  const now = new Date();
  const tabs = [['plan', 'Plan my day'], ['organise', 'Organise tasks'],
    ['prioritise', 'Prioritise']];
  let body = '';
  if (assistantPanel === 'organise') {
    const organised = assistantOrganise(state, todayKey);
    const groupRow = (label, items) => `
      <div class="assistant-group">
        <strong>${escapeHtml(label)} · ${items.length}</strong>
        ${items.length ? `<ul class="assistant-list">${items.slice(0, 6).map((item) => `
          <li><span>${escapeHtml(item.title)}</span><small>${escapeHtml(item.meta)} · ${escapeHtml(item.dueLabel)}</small></li>`).join('')}</ul>`
          : '<p class="muted">Nothing here.</p>'}
      </div>`;
    body = organised.pendingCount ? `
      <p class="muted">${organised.pendingCount} pending · ${organised.doneCount} done · ${organised.starredCount} starred. Grouped from your real saved due dates only.</p>
      ${groupRow('Overdue', organised.groups.overdue)}
      ${groupRow('Due today', organised.groups.today)}
      ${groupRow('Due tomorrow', organised.groups.tomorrow)}
      ${groupRow('Coming later', organised.groups.upcoming)}
      ${groupRow('No due date saved', organised.groups.undated)}
      ${organised.bySubject.length ? `<p class="muted">By subject: ${organised.bySubject.map((entry) =>
        `${escapeHtml(entry.subject)} (${entry.count})`).join(' · ')}</p>` : ''}
      ${organised.groups.undated.length
        ? '<p class="muted">Tip: give the undated items a real date in Planner so INVICTUS can place them honestly.</p>' : ''}`
      : '<p class="muted">No pending tasks to organise yet. Add a task in Planner or with the command bar below, for example “add task Revise maths tomorrow”.</p>';
  } else if (assistantPanel === 'prioritise') {
    const ranked = assistantPrioritise(state, todayKey);
    body = ranked.length ? `
      <p class="muted">Suggested order from due dates, priority, stars and subtasks in your saved data — a local calculation, not AI judgement.</p>
      <ol class="assistant-ranked">${ranked.slice(0, 8).map(({ item, reasons }) => `
        <li>
          <strong>${escapeHtml(item.title)}</strong>
          <small>${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)} · ${escapeHtml(item.dueLabel)}</small>
          <span class="assistant-reasons">${reasons.map((reason) =>
            `<span class="note-tag">${escapeHtml(reason)}</span>`).join('')}</span>
        </li>`).join('')}</ol>`
      : '<p class="muted">Nothing pending to prioritise. Add a real task first and it will be ranked here.</p>';
  } else {
    const plan = assistantPlanDay(state, todayKey, now.getHours() * 60 + now.getMinutes());
    body = `
      <p class="muted">${escapeHtml(plannerFormatDate(todayKey))} · ${plan.classes.length} class${plan.classes.length === 1 ? '' : 'es'} · ${plan.events.length} event${plan.events.length === 1 ? '' : 's'} · ${plan.dueWork.length} due today · ${plan.overdue.length} overdue · ${plan.pendingCount} pending in total.</p>
      ${plan.nextTimed ? `<p class="target-result">Next timed item: <strong>${escapeHtml(plan.nextTimed.title)}</strong> at ${escapeHtml(plan.nextTimed.timeLabel)}.</p>` : ''}
      ${plan.focus.length ? `
        <strong class="assistant-subtitle">Start with these</strong>
        <ol class="assistant-ranked">${plan.focus.map(({ item, reasons }) => `
          <li><strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(item.dueLabel)}${reasons.length ? ` · ${escapeHtml(reasons.join(', '))}` : ''}</small></li>`).join('')}</ol>`
        : '<p class="muted">No pending work saved, so there is nothing to plan yet. Add a task or class and your real day plan will appear here.</p>'}
      ${plan.timeline.length ? `
        <strong class="assistant-subtitle">Today on your schedule</strong>
        <ul class="assistant-list">${plan.timeline.map((item) => `
          <li><span>${escapeHtml(item.timeLabel || 'Any time')} · ${escapeHtml(item.title)}</span>
          <small>${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)}${item.done ? ' · Done' : ''}</small></li>`).join('')}</ul>`
        : '<p class="muted">Nothing is scheduled with a real date/time today. Legacy items without a date stay in Planner, not guessed into today.</p>'}`;
  }
  const voiceSupported = chatVoiceSupported(window);
  const topItems = chatTopItems(state, todayKey);
  const tags = allNoteTags(state.notes || []).slice(0, 10);
  const recent = chatRecentActivity(state);
  const suggestions = ['plan my day', 'organise tasks', 'prioritise',
    'show today', 'help'];
  return `
    <section class="card assistant-card chat-home" aria-label="Local assistant chat">
      <div class="chat-head">
        <span class="chat-orb" aria-hidden="true"><span>IN</span></span>
        <div class="chat-head-main">
          <h2 class="section-title">Assistant chat</h2>
          <p class="muted chat-head-sub">Your notes, tasks and subjects — on this phone only.</p>
        </div>
        <span class="type-chip chip-event">Local only · AI not connected</span>
      </div>

      <label class="chat-search-label" for="chatSearchInput">Search your data</label>
      <input class="input chat-search" id="chatSearchInput" maxlength="120"
        placeholder="Search notes, tasks, subjects…"
        value="${escapeHtml(chatSearchQuery)}" />
      <div id="chatSearchResults" aria-live="polite">${chatSearchResultsHtml(chatSearchQuery)}</div>

      <strong class="assistant-subtitle">Pinned, starred &amp; busy subjects</strong>
      ${topItems.length ? `<div class="chat-top-row">${topItems.map((item) => `
        <button type="button" class="chat-top-item" data-chat-open="${escapeHtml(item.kind)}:${escapeHtml(item.id)}">
          <span class="chat-top-ring" aria-hidden="true"><span>${escapeHtml(item.initials)}</span></span>
          <strong>${escapeHtml(item.title)}</strong>
          <small>${escapeHtml(item.meta)}</small>
        </button>`).join('')}</div>`
        : '<p class="muted">Nothing pinned or starred yet, and no subject has pending work. Pin a note or star a task and it will appear here — INVICTUS does not fill this row with fake people.</p>'}

      ${tags.length ? `<div class="chip-row chat-tags" role="group" aria-label="Your note tags">
        ${tags.map(({ tag, count }) => `
          <button type="button" class="filter-chip ${noteTagFilter === tag ? 'active' : ''}"
            data-chat-tag="${escapeHtml(tag)}" aria-pressed="${noteTagFilter === tag}">#${escapeHtml(tag)} · ${count}</button>`).join('')}
      </div>` : ''}

      <div class="chat-thread" id="chatThread" aria-label="Assistant conversation, this session only">
        ${chatThreadHtml(todayKey)}
      </div>
      <div class="chip-row chat-suggestions" role="group" aria-label="Suggested local commands">
        ${suggestions.map((command) => `
          <button type="button" class="filter-chip" data-chat-command="${escapeHtml(command)}">${escapeHtml(command)}</button>`).join('')}
        <button type="button" class="filter-chip" data-assistant-quick-note="1">quick note</button>
        ${chatThread.length ? '<button type="button" class="filter-chip" data-chat-clear="1">clear thread</button>' : ''}
      </div>
      <p class="muted chat-session-note">This thread is for this session only and is not saved. Saved notes and tasks stay in Notes and Planner.</p>

      <div class="voice-row">
        <button type="button" id="voiceOrbBtn"
          class="voice-orb ${voiceState === 'listening' ? 'is-listening' : ''}"
          aria-label="${voiceState === 'listening' ? 'Stop listening' : 'Start voice input'}"
          aria-pressed="${voiceState === 'listening'}"
          ${voiceSupported ? '' : 'disabled'}>
          <span class="voice-orb-core" aria-hidden="true">${voiceState === 'listening' ? '■' : '●'}</span>
          <span class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <div class="voice-main">
          <strong class="assistant-subtitle voice-title">${voiceState === 'listening' ? 'Listening…' : 'Voice command'}</strong>
          <p class="muted voice-status" id="voiceStatus" role="status">${escapeHtml(voiceStatusText())}</p>
          ${voiceInterim ? `<p class="voice-interim" id="voiceInterim">“${escapeHtml(voiceInterim)}”</p>` : '<p class="voice-interim hidden" id="voiceInterim"></p>'}
          <p class="muted voice-privacy">INVICTUS never records or stores audio. If your browser offers speech recognition, the browser's own speech service may process your voice — if you prefer not to use it, type instead.</p>
        </div>
      </div>

      <div class="assistant-bar chat-message-bar">
        <button type="button" class="chat-mic-btn" id="assistantMicBtn"
          aria-label="${voiceState === 'listening' ? 'Stop listening' : 'Voice input'}"
          aria-pressed="${voiceState === 'listening'}"
          ${voiceSupported ? '' : 'disabled'}>Mic</button>
        <input class="input" id="assistantInput" maxlength="500"
          placeholder="Message assistant… try: add task Revise maths tomorrow"
          aria-label="Message local assistant" value="${escapeHtml(assistantDraft)}" />
        <button type="button" class="btn-primary" id="assistantSendBtn">Send</button>
      </div>
      <p class="muted assistant-help">${escapeHtml(ASSISTANT_HELP_TEXT)}</p>

      <strong class="assistant-subtitle">Details from your saved data</strong>
      <div class="chip-row assistant-tabs" role="group" aria-label="Assistant panels">
        ${tabs.map(([key, label]) => `
          <button type="button" class="filter-chip ${assistantPanel === key ? 'active' : ''}"
            data-assistant-panel="${key}" aria-pressed="${assistantPanel === key}">${label}</button>`).join('')}
      </div>
      ${body}

      <strong class="assistant-subtitle">Recent in your data</strong>
      ${recent.length ? `<ul class="assistant-list chat-recent">${recent.map((entry) => `
        <li><button type="button" class="chat-recent-btn" data-chat-open="${escapeHtml(entry.kind)}:${escapeHtml(entry.id)}">
          <span>${escapeHtml(entry.label)}</span>
          <small>${escapeHtml(plannerFormatDate(entry.at.slice(0, 10)))}</small>
        </button></li>`).join('')}</ul>`
        : '<p class="muted">No recent notes, completions or focus sessions with a saved time yet. Your real activity will appear here.</p>'}
    </section>`;
}

function noteMetaLabel(note) {
  const subject = state.subjects.find((item) => item.id === note.subjectId);
  const updatedKey = typeof note.updatedAt === 'string'
    ? note.updatedAt.slice(0, 10) : '';
  return [
    note.kind === 'daily' ? 'Daily note' : note.kind === 'quick' ? 'Quick note' : 'Note',
    note.date && plannerValidDateKey(note.date) ? plannerFormatDate(note.date) : '',
    subject ? subject.name : '',
    updatedKey && plannerValidDateKey(updatedKey)
      ? `Updated ${plannerFormatShortDate(updatedKey)}` : '',
  ].filter(Boolean).join(' · ');
}

function renderNoteCard(note) {
  const searchText = [note.title, note.body, (note.tags || []).join(' '), note.date || '', state.subjects.find((s) => s.id === note.subjectId)?.name || '']
    .join(' ').toLocaleLowerCase();
  return `
    <article class="note-card ${note.pinned ? 'is-pinned' : ''}"
      data-note-card="${escapeHtml(note.id)}" data-note-search="${escapeHtml(searchText)}">
      <div class="note-head">
        <strong>${escapeHtml(note.title || 'Untitled note')}</strong>
        ${note.pinned ? '<span class="type-chip chip-event">Pinned</span>' : ''}
      </div>
      <p class="muted note-meta">${escapeHtml(noteMetaLabel(note))}</p>
      ${note.body ? `<div class="note-body note-rich">${noteRichHtml(note.body)}</div>` : ''}
      ${note.attachment ? `<p class="muted">Attachment: <a href="${escapeHtml(note.attachment.dataUrl)}" download="${escapeHtml(note.attachment.name)}">${escapeHtml(note.attachment.name)}</a> (stored on this device)</p>` : ''}
      ${(note.tags || []).length ? `<div class="note-tags">${note.tags.map((tag) => `
        <button type="button" class="note-tag" data-note-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('')}</div>` : ''}
      <div class="chip-row note-actions">
        <button type="button" class="chip-btn" data-pin-note="${escapeHtml(note.id)}"
          aria-pressed="${Boolean(note.pinned)}">${note.pinned ? 'Unpin' : 'Pin'}</button>
        <button type="button" class="chip-btn" data-edit-note="${escapeHtml(note.id)}">Edit</button>
        <button type="button" class="chip-btn" data-note-to-task="${escapeHtml(note.id)}">Make task</button>
        <button type="button" class="chip-btn planner-delete" data-delete-note="${escapeHtml(note.id)}">Delete</button>
      </div>
    </article>`;
}

function renderNotes() {
  const todayKey = plannerTodayKey();
  if (!plannerValidDateKey(dailyNoteDate)) dailyNoteDate = todayKey;
  const notes = state.notes || [];
  const tags = allNoteTags(notes);
  const subjectNameById = new Map(state.subjects.map((s) => [s.id, s.name]));
  const visible = searchNotes(notes, '', noteTagFilter)
    .filter((note) => !noteSubjectFilter || note.subjectId === noteSubjectFilter);
  const editing = editingNoteId
    ? notes.find((note) => note.id === editingNoteId) : null;
  const daily = dailyNoteForDate(notes, dailyNoteDate);
  const recentDaily = recentDailyNotes(notes, 7);
  const noteSubjectName = noteDraft.subjectName || subjectNameForId(noteDraft.subjectId);

  return `
    <section class="planner-hero notes-hero" aria-label="Notes summary">
      <div>
        <p class="stat-label">Notes</p>
        <h2 class="planner-hero-title">${notes.length} saved note${notes.length === 1 ? '' : 's'}</h2>
        <p class="muted">${notes.filter((note) => note.pinned).length} pinned · stored offline on this phone · included in your backup export.</p>
      </div>
      <button type="button" class="planner-add-btn" id="newNoteBtn">+ Note</button>
    </section>

    ${renderInvictusAiCard()}

    ${renderAiPanel()}

    ${renderAssistantPanel()}

    <section class="card planner-quick" aria-label="Quick create">
      <h2 class="section-title">Quick create</h2>
      <div class="form-row">
        <input class="input" id="quickCreateInput" maxlength="300"
          placeholder="Type a note or task…" aria-label="Quick create text"
          value="${escapeHtml(quickCreateDraft)}" />
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="quickCreateNoteBtn">Save as note</button>
        <button type="button" class="btn-secondary" id="quickCreateTaskBtn">Save as task today</button>
      </div>
    </section>

    <section class="card" aria-label="Daily note">
      <div class="section-head">
        <h2 class="section-title">Daily note</h2>
        <input class="input daily-date-input" id="dailyNoteDateInput" type="date"
          value="${escapeHtml(dailyNoteDate)}" aria-label="Daily note date" />
      </div>
      <textarea class="textarea" id="dailyNoteInput" rows="3" maxlength="9000"
        placeholder="Write today's note…" aria-label="Daily note">${escapeHtml(dailyDraftTouched ? dailyDraft : (daily?.body || ''))}</textarea>
      <div class="chip-row note-actions">
        <button type="button" class="btn-primary" id="saveDailyNoteBtn">${daily ? 'Update daily note' : 'Save daily note'}</button>
        ${daily ? `<button type="button" class="chip-btn" data-edit-note="${escapeHtml(daily.id)}">Open in editor</button>` : ''}
      </div>
      ${recentDaily.length ? `
        <p class="muted">Recent daily notes</p>
        <div class="chip-row">${recentDaily.map((note) => `
          <button type="button" class="filter-chip ${note.date === dailyNoteDate ? 'active' : ''}"
            data-daily-date="${escapeHtml(note.date)}">${escapeHtml(plannerFormatShortDate(note.date))}</button>`).join('')}</div>`
        : '<p class="muted">No daily notes yet. Your first one will appear here with its real date.</p>'}
    </section>

    <section class="card" id="noteEditorCard" aria-label="Note editor">
      <h2 class="section-title">${editing ? 'Edit note' : 'New note'}</h2>
      <input class="input" id="noteTitleInput" maxlength="300" placeholder="Title"
        aria-label="Note title" value="${escapeHtml(noteDraft.title)}" />
      <textarea class="textarea note-editor-body" id="noteBodyInput" rows="5" maxlength="9000"
        placeholder="Write your note…" aria-label="Note body">${escapeHtml(noteDraft.body)}</textarea>
      <div class="form-row">
        <label class="planner-field">Tags (comma separated)
          <input class="input" id="noteTagsInput" maxlength="300" placeholder="physics, revision"
            value="${escapeHtml(noteDraft.tags)}" /></label>
        <label class="planner-field">Subject
          ${subjectPickerHtml('noteSubjectSelect', noteSubjectName)}</label>
      </div>
      <label class="note-pin-row">
        <input type="checkbox" id="notePinnedInput" ${noteDraft.pinned ? 'checked' : ''} />
        Pin this note to the top
      </label>
      <p class="muted">Safe formatting: **bold**, *italic*, \`code\`, # heading, - list. Raw HTML is always shown as text, never run.</p>
      ${noteDraft.body ? `<details class="note-preview"><summary>Formatted preview</summary><div class="note-rich">${noteRichHtml(noteDraft.body)}</div></details>` : ''}
      <div class="chip-row">
        <label class="btn-secondary file-label" for="noteAttachmentInput" tabindex="0" role="button">${noteAttachment ? `Attached: ${escapeHtml(noteAttachment.name)}` : 'Attach tiny file (max ~7 KB)'}</label>
        <input class="input" id="noteAttachmentInput" type="file" accept="image/png,image/jpeg,image/webp,text/plain,application/pdf" hidden />
        ${noteAttachment ? '<button type="button" class="btn-secondary" id="removeNoteAttachmentBtn">Remove attachment</button>' : ''}
      </div>
      <div class="chip-row note-actions">
        <button type="button" class="btn-primary" id="saveNoteBtn">${editing ? 'Save changes' : 'Save note'}</button>
        ${editing ? '<button type="button" class="btn-secondary" id="cancelEditNoteBtn">Cancel edit</button>' : ''}
      </div>
    </section>

    <section class="card" aria-label="All notes">
      <h2 class="section-title">Your notes</h2>
      <input class="input" id="noteSearchInput" placeholder="Search title, text, tags, subject or date…"
        aria-label="Search notes" value="${escapeHtml(noteSearchQuery)}" />
      <select class="select" id="noteSubjectFilterSelect" aria-label="Filter notes by subject">
        <option value="">All subjects</option>
        ${state.subjects.filter((s) => !s.archived).map((s) => `<option value="${escapeHtml(s.id)}" ${noteSubjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
      </select>
      ${tags.length ? `<div class="chip-row note-tag-filter">
        <button type="button" class="filter-chip ${!noteTagFilter ? 'active' : ''}"
          data-note-tag-filter="" aria-pressed="${!noteTagFilter}">All tags</button>
        ${tags.map(({ tag, count }) => `
          <button type="button" class="filter-chip ${noteTagFilter === tag ? 'active' : ''}"
            data-note-tag-filter="${escapeHtml(tag)}" aria-pressed="${noteTagFilter === tag}">#${escapeHtml(tag)} · ${count}</button>`).join('')}
      </div>` : ''}
      <div id="noteList">
        ${visible.length ? visible.map(renderNoteCard).join('')
          : `<p class="muted">${notes.length
            ? 'No notes match this tag filter.'
            : 'No notes yet. Use Quick create above or write your first note in the editor — nothing is pre-filled with sample notes.'}</p>`}
      </div>
      <p class="muted hidden" id="noteSearchEmpty">No notes match your search.</p>
    </section>
  `;
}

function captureNoteDrafts() {
  const titleInput = document.getElementById('noteTitleInput');
  if (titleInput) {
    noteDraft = {
      title: titleInput.value,
      body: document.getElementById('noteBodyInput')?.value || '',
      tags: document.getElementById('noteTagsInput')?.value || '',
      subjectName: document.getElementById('noteSubjectSelect')?.value || '',
      subjectId: '',
      pinned: Boolean(document.getElementById('notePinnedInput')?.checked),
    };
  }
  const dailyInput = document.getElementById('dailyNoteInput');
  if (dailyInput) {
    dailyDraft = dailyInput.value;
    dailyDraftTouched = true;
  }
  const quickInput = document.getElementById('quickCreateInput');
  if (quickInput) quickCreateDraft = quickInput.value;
  const assistantInput = document.getElementById('assistantInput');
  if (assistantInput) assistantDraft = assistantInput.value;
  const chatSearchInput = document.getElementById('chatSearchInput');
  if (chatSearchInput) chatSearchQuery = chatSearchInput.value;
  const searchInput = document.getElementById('noteSearchInput');
  if (searchInput) noteSearchQuery = searchInput.value;
}

function runAssistantCommand(rawText) {
  const todayKey = plannerTodayKey();
  const command = assistantParseCommand(rawText, todayKey);
  assistantDraft = '';
  if (command.action === 'empty') return;
  chatPush('user', rawText);
  if (command.action === 'help') {
    assistantReply = ASSISTANT_HELP_TEXT;
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    renderApp();
    return;
  }
  if (command.action === 'show-today' || command.action === 'plan') {
    assistantPanel = 'plan';
    const plan = assistantPlanDay(state, todayKey);
    assistantReply = `Today: ${plan.classes.length} class(es), ${plan.events.length} event(s), ` +
      `${plan.dueWork.length} due, ${plan.overdue.length} overdue. ` +
      (plan.focus.length
        ? `Start with “${plan.focus[0].item.title}”.`
        : 'No pending work is saved.');
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    renderApp();
    return;
  }
  if (command.action === 'organise') {
    assistantPanel = 'organise';
    assistantReply = 'Your tasks are grouped below by their real saved due dates.';
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    renderApp();
    return;
  }
  if (command.action === 'prioritise') {
    assistantPanel = 'prioritise';
    const ranked = assistantPrioritise(state, todayKey);
    assistantReply = ranked.length
      ? `Suggested first: “${ranked[0].item.title}” (${ranked[0].reasons.join(', ') || 'saved order'}).`
      : 'Nothing pending to prioritise yet.';
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    renderApp();
    return;
  }
  if (command.action === 'search-notes') {
    noteSearchQuery = command.query;
    noteTagFilter = '';
    const found = searchNotes(state.notes || [], command.query, '');
    assistantReply = found.length
      ? `Found ${found.length} note(s) matching “${command.query}”. They are filtered below.`
      : `No notes match “${command.query}”.`;
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    renderApp();
    return;
  }
  if (command.action === 'add-note') {
    assistantReply = `Saved as a quick note: “${command.text.slice(0, 80)}”.`;
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    commit(addNote(state, { title: command.text, body: '', kind: 'quick' }),
      'Quick note saved.');
    return;
  }
  if (command.action === 'add-task') {
    assistantReply = `Saved ${command.kind} “${command.title}” due ${plannerFormatDate(command.dueDate)}.`;
    chatPush('assistant', assistantReply);
    activeTab = 'notes';
    commit(addPlannerTask(state, {
      kind: command.kind, title: command.title, dueDate: command.dueDate,
      subject: 'General', priority: 'Medium',
    }), `${plannerTypeLabel(command.kind)} saved.`);
    return;
  }
  assistantReply = `I can't do that — no AI is connected, so I only run local commands. ${ASSISTANT_HELP_TEXT}`;
  chatPush('assistant', assistantReply);
  activeTab = 'notes';
  renderApp();
}

// Step 14 voice input. Feature-detected Web Speech API only. The
// transcript lands in the message box for HARI to check — it is never
// auto-sent, never saved as audio, and never invented when the browser
// reports an error or hears nothing.
function updateVoiceDom() {
  const status = document.getElementById('voiceStatus');
  if (status) status.textContent = voiceStatusText();
  const interim = document.getElementById('voiceInterim');
  if (interim) {
    interim.textContent = voiceInterim ? `“${voiceInterim}”` : '';
    interim.classList.toggle('hidden', !voiceInterim);
  }
  const listening = voiceState === 'listening';
  for (const id of ['voiceOrbBtn', 'assistantMicBtn']) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.classList.toggle('is-listening', listening);
    btn.setAttribute('aria-pressed', String(listening));
    btn.setAttribute('aria-label', listening ? 'Stop listening'
      : id === 'voiceOrbBtn' ? 'Start voice input' : 'Voice input');
  }
  const core = document.querySelector('.voice-orb-core');
  if (core) core.textContent = listening ? '■' : '●';
  const title = document.querySelector('.voice-title');
  if (title) title.textContent = listening ? 'Listening…' : 'Voice command';
}

function stopVoiceInput() {
  if (voiceRecognition && voiceState === 'listening') {
    try { voiceRecognition.stop(); } catch (error) { /* already stopped */ }
  }
}

function toggleVoiceInput() {
  const Recognition = chatVoiceConstructor(window);
  if (!Recognition) {
    voiceState = 'unsupported';
    voiceMessage = voiceStatusText();
    updateVoiceDom();
    return;
  }
  if (voiceState === 'listening') {
    stopVoiceInput();
    return;
  }
  let recognition;
  try {
    recognition = new Recognition();
  } catch (error) {
    voiceState = 'error';
    voiceMessage = 'Voice input could not start in this browser. Typing works as normal.';
    updateVoiceDom();
    return;
  }
  voiceRecognition = recognition;
  recognition.lang = navigator.language || 'en';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => {
    voiceState = 'listening';
    voiceMessage = '';
    voiceInterim = '';
    updateVoiceDom();
  };
  recognition.onresult = (event) => {
    const { finalText, interimText } = chatVoiceTranscript(event);
    voiceInterim = interimText;
    if (finalText) {
      assistantDraft = finalText.slice(0, 500);
      const input = document.getElementById('assistantInput');
      if (input) {
        input.value = assistantDraft;
        input.focus();
      }
      voiceMessage = `Heard: “${finalText.slice(0, 120)}”. Check the message box, then tap Send — nothing has been sent or saved yet.`;
      voiceInterim = '';
    }
    updateVoiceDom();
  };
  recognition.onerror = (event) => {
    voiceState = 'error';
    voiceInterim = '';
    voiceMessage = chatVoiceErrorMessage(event?.error);
    updateVoiceDom();
  };
  recognition.onend = () => {
    if (voiceState === 'listening') voiceState = 'idle';
    voiceInterim = '';
    voiceRecognition = null;
    updateVoiceDom();
  };
  try {
    recognition.start();
  } catch (error) {
    voiceState = 'error';
    voiceRecognition = null;
    voiceMessage = 'Voice input could not start. It may already be running, or the browser blocked it. Typing works as normal.';
    updateVoiceDom();
  }
}

function openChatItem(value) {
  const splitAt = String(value || '').indexOf(':');
  if (splitAt < 0) return;
  const kind = value.slice(0, splitAt);
  const id = value.slice(splitAt + 1);
  captureNoteDrafts();
  if (kind === 'note') {
    const note = (state.notes || []).find((item) => item.id === id);
    noteTagFilter = '';
    noteSearchQuery = note?.title || '';
    activeTab = 'notes';
    renderApp();
    document.getElementById('noteList')?.scrollIntoView({ behavior: 'smooth' });
  } else if (kind === 'task') {
    activeTab = 'planner';
    renderApp();
  } else if (kind === 'subject') {
    selectedSubjectId = id;
    activeTab = 'academics';
    renderApp();
  } else if (kind === 'focus') {
    activeTab = 'life';
    renderApp();
  }
}

const ANALYTICS_DONUT_COLORS = ['#a855f7', '#e879f9', '#38bdf8', '#facc15', '#34d399', '#fb7185'];

function renderAnalyticsBars(buckets, period) {
  const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const width = 320; const height = 168;
  const padX = 14; const padTop = 24; const padBottom = 34;
  const plotW = width - padX * 2; const plotH = height - padTop - padBottom;
  const slot = plotW / buckets.length;
  const barW = Math.min(38, slot * 0.58);
  const summary = buckets.map((bucket) =>
    `${bucket.label} (${bucket.sublabel}): ${bucket.upcoming ? 'upcoming' : `${bucket.count} completed`}`).join(', ');
  const title = period === 'day' ? 'Completions today by time of day'
    : period === 'week' ? 'Weekly performance: completions per day'
      : 'Completions per week of this month';
  return `
    <svg class="analytics-bars" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(title)}. ${escapeHtml(summary)}">
      <title>${escapeHtml(title)}</title><desc>${escapeHtml(summary)}</desc>
      <line x1="${padX}" y1="${padTop + plotH}" x2="${width - padX}" y2="${padTop + plotH}" class="graph-grid" />
      ${buckets.map((bucket, index) => {
        const barH = bucket.upcoming ? 3 : Math.max(bucket.count ? 6 : 3, (bucket.count / max) * plotH);
        const x = padX + slot * index + (slot - barW) / 2;
        const y = padTop + plotH - barH;
        return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="7"
          class="analytics-bar ${bucket.upcoming ? 'is-upcoming' : ''} ${bucket.isToday ? 'is-today' : ''}">
          <title>${escapeHtml(bucket.label)} (${escapeHtml(bucket.sublabel)}): ${bucket.upcoming ? 'upcoming' : `${escapeHtml(bucket.count)} completed`}</title>
        </rect>
        <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(12, y - 6).toFixed(1)}" text-anchor="middle" class="graph-value">${bucket.upcoming ? '·' : escapeHtml(bucket.count)}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${height - 20}" text-anchor="middle" class="graph-axis">${escapeHtml(bucket.label)}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="graph-axis analytics-axis-sub">${escapeHtml(bucket.sublabel)}</text>`;
      }).join('')}
    </svg>
    <details class="analytics-table-wrap">
      <summary>Chart data as a table</summary>
      <table class="analytics-table">
        <thead><tr><th scope="col">Period</th><th scope="col">Completed</th></tr></thead>
        <tbody>${buckets.map((bucket) => `
          <tr><th scope="row">${escapeHtml(bucket.label)} · ${escapeHtml(bucket.sublabel)}</th>
          <td>${bucket.upcoming ? 'Upcoming' : escapeHtml(bucket.count)}</td></tr>`).join('')}
        </tbody>
      </table>
    </details>`;
}

function renderAnalyticsDonut(summary) {
  if (!summary.donut.length) {
    return `<p class="muted">No dated completions in this period yet, so there is no distribution to draw. Complete a task and it will appear here under its subject.</p>`;
  }
  const radius = 52; const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = summary.donut.map((slice, index) => {
    const length = (slice.count / summary.completed) * circumference;
    const segment = `
      <circle cx="70" cy="70" r="${radius}" fill="none" stroke="${ANALYTICS_DONUT_COLORS[index % ANALYTICS_DONUT_COLORS.length]}"
        stroke-width="20" stroke-dasharray="${Math.max(0, length - 2).toFixed(1)} ${(circumference - length + 2).toFixed(1)}"
        stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 70 70)">
        <title>${escapeHtml(slice.label)}: ${escapeHtml(slice.count)} completed (${escapeHtml(slice.pct)}%)</title>
      </circle>`;
    offset += length;
    return segment;
  }).join('');
  const label = summary.donut.map((slice) =>
    `${slice.label}: ${slice.count} (${slice.pct}%)`).join(', ');
  return `
    <div class="analytics-donut-row">
      <svg class="analytics-donut" viewBox="0 0 140 140" role="img"
        aria-label="Completion distribution by subject. ${escapeHtml(label)}">
        <title>Completion distribution by subject</title><desc>${escapeHtml(label)}</desc>
        <circle cx="70" cy="70" r="${radius}" fill="none" class="analytics-donut-track" stroke-width="20" />
        ${segments}
        <text x="70" y="67" text-anchor="middle" class="analytics-donut-total">${escapeHtml(summary.completed)}</text>
        <text x="70" y="84" text-anchor="middle" class="graph-axis">completed</text>
      </svg>
      <table class="analytics-table analytics-legend">
        <thead><tr><th scope="col">Subject</th><th scope="col">Done</th><th scope="col">Share</th></tr></thead>
        <tbody>${summary.donut.map((slice, index) => `
          <tr>
            <th scope="row"><span class="analytics-swatch" style="background:${ANALYTICS_DONUT_COLORS[index % ANALYTICS_DONUT_COLORS.length]}" aria-hidden="true"></span>${escapeHtml(slice.label)}</th>
            <td>${escapeHtml(slice.count)}</td><td>${escapeHtml(slice.pct)}%</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderProgress() {
  const todayKey = plannerTodayKey();
  const period = analyticsValidPeriod(progressPeriod);
  const summary = analyticsSummary(state, period, todayKey);
  const buckets = analyticsBuckets(state, period, todayKey);
  const insights = analyticsInsights(state, period, todayKey);
  const subjectRows = analyticsSubjectRows(state);
  const intervals = buildAcademicIntervals(state.subjects)
    .filter((interval) => interval.key !== 'undated');
  const undatedMarks = buildAcademicIntervals(state.subjects)
    .find((interval) => interval.key === 'undated');
  const trendPoints = intervals.map((interval) =>
    ({ label: interval.shortLabel, value: interval.average }));
  const attendance = calcOverallAttendance(state.subjects);
  const periodTabs = [
    ['day', 'Day'], ['week', 'Week'], ['month', 'Month'],
  ];
  const chartTitle = period === 'day' ? 'Today by Time of Day'
    : period === 'week' ? 'Weekly Performance' : 'This Month by Week';
  const kindChips = Object.entries(summary.byKind)
    .map(([kind, count]) =>
      `<span class="type-chip">${escapeHtml(ANALYTICS_KIND_LABELS[kind])}: ${escapeHtml(count)}</span>`)
    .join('');
  // Step 21 Progress dashboard extras (real records only).
  const subjectChart = progressSubjectChart(state);
  const improvement = progressImprovement(state);
  const consistency = progressStudyConsistency(state, todayKey);
  const attendanceTrend = progressAttendanceTrend(state);
  const goalRows = progressGoalRows(state, todayKey);
  const monthlyReports = progressPeriodReports(state, todayKey, 'monthly');
  const yearlyReports = progressPeriodReports(state, todayKey, 'yearly');
  const gradedRows = subjectChart.filter((row) => row.average !== null);
  const overallAvg = gradedRows.length ? calcOverallPercentage(state.subjects) : null;
  const strongestRow = [...gradedRows].sort((a, b) => b.average - a.average)[0] || null;
  const weakestRow = [...gradedRows].sort((a, b) => a.average - b.average)[0] || null;
  const chaptersTotalAll = subjectChart.reduce((sum, row) => sum + row.chaptersTotal, 0);
  const chaptersDoneAll = subjectChart.reduce((sum, row) => sum + row.chaptersDone, 0);
  const reportTable = (rows) => `
      <div class="analytics-table-wrap"><table class="analytics-table">
        <thead><tr><th scope="col">Period</th><th scope="col">Done</th><th scope="col">Marks</th><th scope="col">Attendance</th><th scope="col">Focus</th><th scope="col">Notes</th></tr></thead>
        <tbody>${rows.map((row) => `
          <tr><th scope="row">${escapeHtml(row.label)}${row.isCurrent ? ' (current)' : ''}</th>
          <td>${escapeHtml(row.completions)}</td>
          <td>${row.marksAverage === null ? '—' : `${escapeHtml(row.marksAverage)}% (${escapeHtml(row.marksCount)})`}</td>
          <td>${row.attendancePct === null ? '—' : `${escapeHtml(row.attendancePct)}%`}</td>
          <td>${escapeHtml(row.focusMinutes)} min</td>
          <td>${escapeHtml(row.notes)}</td></tr>`).join('')}
        </tbody></table></div>`;

  return `
    <section class="card progress-dashboard" aria-label="Academic dashboard">
      <div class="section-head">
        <h2 class="section-title">Academic Dashboard</h2>
        <span class="muted">Real saved data</span>
      </div>
      <div class="stats-grid analytics-stats">
        <div class="stat-box"><p class="stat-label">Overall average</p><p class="stat-value">${overallAvg === null ? '—' : `${escapeHtml(overallAvg)}%`}</p><p class="stat-sub">${state.profile.targetPercentage > 0 ? `Target ${escapeHtml(state.profile.targetPercentage)}%` : 'No target saved'}</p></div>
        <div class="stat-box"><p class="stat-label">Attendance</p><p class="stat-value">${attendance.total ? `${escapeHtml(attendance.pct)}%` : '—'}</p><p class="stat-sub">${attendance.total ? `${escapeHtml(attendance.attended)}/${escapeHtml(attendance.total)} classes` : 'No classes yet'}</p></div>
        <div class="stat-box highlight"><p class="stat-label">Syllabus</p><p class="stat-value">${chaptersTotalAll ? `${Math.round((chaptersDoneAll / chaptersTotalAll) * 100)}%` : '—'}</p><p class="stat-sub">${escapeHtml(chaptersDoneAll)}/${escapeHtml(chaptersTotalAll)} chapters</p></div>
      </div>
      <p class="muted">${strongestRow ? `Strongest: <strong>${escapeHtml(strongestRow.name)} ${escapeHtml(strongestRow.average)}%</strong>` : 'Add marks in Study to see your strongest subject.'}${weakestRow && weakestRow.id !== strongestRow?.id ? ` · Needs attention: <strong>${escapeHtml(weakestRow.name)} ${escapeHtml(weakestRow.average)}%</strong>` : ''} · Completed tasks all-time: <strong>${escapeHtml(summary.totalDone)}/${escapeHtml(summary.totalTasks)}</strong>${summary.undatedDone ? ` (${escapeHtml(summary.undatedDone)} without a completion date, counted all-time only)` : ''}.</p>
      <div class="chip-row">
        <button type="button" class="btn-secondary" data-home-tab="academics">Open Study</button>
        <button type="button" class="btn-secondary" data-home-tab="goals">Goals & badges</button>
        <button type="button" class="btn-secondary" id="downloadProgressReportBtn">Download monthly/yearly report</button>
      </div>
    </section>

    <section class="card analytics-hero" aria-label="Progress analytics">
      <div class="section-head">
        <h2 class="section-title">Progress Analytics</h2>
        <span class="muted">${escapeHtml(summary.range.label)}</span>
      </div>
      <div class="interval-tabs" role="tablist" aria-label="Analytics period">
        ${periodTabs.map(([key, label]) => `
          <button type="button" role="tab" aria-selected="${period === key}"
            class="interval-tab ${period === key ? 'active' : ''}"
            data-analytics-period="${key}">${label}</button>`).join('')}
      </div>
      <div class="analytics-hero-row">
        <div class="average-ring analytics-ring" style="--ring:${summary.productivity.rate ?? 0}"
          role="img" aria-label="Productivity level ${escapeHtml(summary.productivity.level)}${summary.productivity.rate === null ? '' : `, ${escapeHtml(summary.productivity.rate)} percent of due work done`}">
          <span>${summary.productivity.rate === null ? '—' : `${escapeHtml(summary.productivity.rate)}%`}</span>
        </div>
        <div class="analytics-hero-main">
          <p class="stat-label">Productivity level</p>
          <strong class="analytics-level">${escapeHtml(summary.productivity.level)}</strong>
          <p class="muted">${escapeHtml(summary.productivity.reason)}</p>
        </div>
      </div>
      <div class="stats-grid analytics-stats">
        <div class="stat-box"><p class="stat-label">Completed</p><p class="stat-value">${escapeHtml(summary.completed)}</p><p class="stat-sub">with a saved date</p></div>
        <div class="stat-box"><p class="stat-label">Due done</p><p class="stat-value">${summary.dueTotal ? `${escapeHtml(summary.dueDone)}/${escapeHtml(summary.dueTotal)}` : '—'}</p><p class="stat-sub">${summary.dueTotal ? 'due in this period' : 'nothing due'}</p></div>
        <div class="stat-box"><p class="stat-label">Active days</p><p class="stat-value">${escapeHtml(summary.activeDays)}/${escapeHtml(summary.elapsedDays)}</p><p class="stat-sub">${escapeHtml(summary.completedDays)} with a completion</p></div>
      </div>
      <p class="muted analytics-note">Active day = a dated completion, a note, a dated assessment, a focus session, or a habit check-in. Pending: ${escapeHtml(summary.pending)} · Overdue: ${escapeHtml(summary.overdue)} · All-time done: ${escapeHtml(summary.totalDone)}/${escapeHtml(summary.totalTasks)}.</p>
    </section>

    <section class="counter-row" aria-label="Saved counters">
      <div class="counter-pill"><strong>${escapeHtml(goalStreaks(state, todayKey).current)}</strong><span>day streak</span></div>
      <div class="counter-pill"><strong>${escapeHtml(state.completedPomodoros)}</strong><span>Pomodoros total</span></div>
      <div class="counter-pill"><strong>${escapeHtml(state.points)}</strong><span>XP</span></div>
    </section>
    <p class="muted home-note">Streak is computed from dated completions, notes, present attendance, focus sessions and habit check-ins. Pomodoros total includes sessions from before dated recording existed; study time below uses dated sessions only.</p>

    <section class="card" aria-label="Study time and focus score">
      <div class="section-head">
        <h2 class="section-title">Study Time &amp; Focus Score</h2>
        <button type="button" class="text-link" data-home-tab="life">Open Life + Focus</button>
      </div>
      ${(() => { const focus = lifeFocusSummary(state, todayKey); return focus.hasSessions
        ? `<p class="muted">Today ${escapeHtml(lifeFormatDuration(focus.todaySeconds))} · last 7 days ${escapeHtml(lifeFormatDuration(focus.last7Seconds))} · focus score ${escapeHtml(focus.score)}/100 (${escapeHtml(focus.scoreReason)})</p>`
        : '<p class="muted">No dated focus sessions yet. Finish a Pomodoro in Life + Focus and your real study time and focus score will appear here.</p>'; })()}
    </section>

    <section class="card" aria-label="${escapeHtml(chartTitle)}">
      <div class="section-head">
        <h2 class="section-title">${escapeHtml(chartTitle)}</h2>
        <span class="muted">Dated completions</span>
      </div>
      ${summary.completed || period !== 'day'
        ? renderAnalyticsBars(buckets, period)
        : '<p class="muted">Nothing completed with a saved date today yet. Finish a task in Planner and today\'s bars will start here.</p>'}
    </section>

    <section class="card" aria-label="Completion distribution">
      <div class="section-head">
        <h2 class="section-title">Where Completed Work Went</h2>
        <span class="muted">By subject</span>
      </div>
      <p class="muted">This is a completion distribution from your real tasks/homework/deadlines — not focus time. Dated focus time is shown above and in Life + Focus.</p>
      ${renderAnalyticsDonut(summary)}
      <div class="chip-row analytics-kind-row" aria-label="Completions by type">${kindChips}</div>
    </section>

    <section class="card" aria-label="Insights">
      <h2 class="section-title">Insights From Your Data</h2>
      <ul class="assistant-list analytics-insights">
        ${insights.map((insight) => `
          <li><strong>${escapeHtml(insight.title)}</strong><small>${escapeHtml(insight.reason)}</small></li>`).join('')}
      </ul>
    </section>

    <section class="card" aria-label="Subject progress">
      <div class="section-head">
        <h2 class="section-title">Subject Progress</h2>
        <span class="muted">All time</span>
      </div>
      ${subjectRows.length ? subjectRows.map((row) => `
        <div class="analytics-subject">
          <div class="row-item analytics-subject-head">
            <span>${escapeHtml(row.name)}</span>
            <strong>${row.average === null ? 'No marks yet' : `${escapeHtml(row.average)}% avg`}</strong>
          </div>
          <div class="progress-track" role="img" aria-label="${escapeHtml(row.name)} tasks: ${row.taskTotal ? `${escapeHtml(row.taskDone)} of ${escapeHtml(row.taskTotal)} done` : 'no tasks saved'}">
            <div class="progress-fill" style="width:${row.taskPct ?? 0}%"></div>
          </div>
          <p class="muted analytics-subject-meta">${row.taskTotal
            ? `Tasks ${escapeHtml(row.taskDone)}/${escapeHtml(row.taskTotal)} done (${escapeHtml(row.taskPct)}%)`
            : 'No tasks saved for this subject'} · Chapters ${escapeHtml(row.chaptersDone)}/${escapeHtml(row.chaptersTotal)} · ${row.attendancePct === null ? 'No attendance yet' : `${escapeHtml(row.attendancePct)}% attendance`}</p>
        </div>`).join('')
        : '<p class="muted">No subjects yet. Add your first real subject in Study and its task, chapter and marks progress will appear here.</p>'}
      <p class="muted">Overall attendance: ${attendance.total
        ? `${escapeHtml(attendance.attended)}/${escapeHtml(attendance.total)} (${escapeHtml(attendance.pct)}%)`
        : 'no attendance saved yet'}.</p>
    </section>

    <section class="card" aria-label="Academics trend">
      <div class="section-head">
        <h2 class="section-title">Academics Trend</h2>
        <span class="muted">Monthly average</span>
      </div>
      ${trendPoints.length ? `
        ${renderPerformanceGraph(trendPoints)}
        <details class="analytics-table-wrap">
          <summary>Trend data as a table</summary>
          <table class="analytics-table">
            <thead><tr><th scope="col">Month</th><th scope="col">Average</th><th scope="col">Assessments</th></tr></thead>
            <tbody>${intervals.map((interval) => `
              <tr><th scope="row">${escapeHtml(interval.label)}</th><td>${escapeHtml(interval.average)}%</td><td>${escapeHtml(interval.count)}</td></tr>`).join('')}
            </tbody>
          </table>
        </details>`
        : '<p class="muted">No dated marks yet. Add a dated assessment in Study and your real monthly trend will appear here.</p>'}
      ${undatedMarks ? `<p class="muted">${escapeHtml(undatedMarks.count)} assessment${undatedMarks.count === 1 ? '' : 's'} without a saved date (average ${escapeHtml(undatedMarks.average)}%) ${undatedMarks.count === 1 ? 'is' : 'are'} left out of the trend rather than placed on a guessed month.</p>` : ''}
    </section>

    <section class="card" aria-label="Subject charts">
      <h2 class="section-title">Subject Charts</h2>
      ${subjectChart.length ? subjectChart.map((row) => `
        <div class="analytics-subject">
          <div class="row-item analytics-subject-head">
            <span>${escapeHtml(row.name)}</span>
            <strong>${row.average === null ? 'No marks yet' : `${escapeHtml(row.average)}%`}${row.delta === null ? '' : ` · ${row.delta > 0 ? '▲' : row.delta < 0 ? '▼' : '■'} ${escapeHtml(Math.abs(row.delta))} pts`}</strong>
          </div>
          <div class="progress-track" role="img" aria-label="${escapeHtml(row.name)} average ${row.average === null ? 'no marks' : `${escapeHtml(row.average)} percent`}">
            <div class="progress-fill" style="width:${row.average ?? 0}%"></div>
          </div>
          <p class="muted analytics-subject-meta">${row.months.length
            ? row.months.map((month) => `${escapeHtml(plannerMonthLabel(month.month))} ${escapeHtml(month.average)}%`).join(' · ')
            : 'No dated marks for a monthly trend yet'} · Tasks ${escapeHtml(row.taskDone)}/${escapeHtml(row.taskTotal)} · Chapters ${escapeHtml(row.chaptersDone)}/${escapeHtml(row.chaptersTotal)}</p>
        </div>`).join('')
        : '<p class="muted">No subjects yet. Add subjects and marks in Study and subject charts will appear here.</p>'}
    </section>

    <section class="card" aria-label="Improvement trends">
      <h2 class="section-title">Improvement Trends</h2>
      ${improvement.overallDelta === null
        ? '<p class="muted">Needs dated marks in at least two different months. Add dated assessments in Study — INVICTUS will not guess a trend from one month.</p>'
        : `<p class="muted">Overall monthly average moved from <strong>${escapeHtml(improvement.first.average)}%</strong> (${escapeHtml(improvement.first.label)}) to <strong>${escapeHtml(improvement.last.average)}%</strong> (${escapeHtml(improvement.last.label)}): <strong>${improvement.overallDelta > 0 ? '+' : ''}${escapeHtml(improvement.overallDelta)} points</strong>.</p>
           ${improvement.biggestGain ? `<p class="muted">Biggest subject gain: <strong>${escapeHtml(improvement.biggestGain.name)}</strong> ${improvement.biggestGain.delta > 0 ? '+' : ''}${escapeHtml(improvement.biggestGain.delta)} points across its dated months.</p>` : ''}
           ${improvement.biggestDrop && improvement.biggestDrop.delta < 0 ? `<p class="muted">Biggest drop to watch: <strong>${escapeHtml(improvement.biggestDrop.name)}</strong> ${escapeHtml(improvement.biggestDrop.delta)} points.</p>` : ''}`}
    </section>

    <section class="card" aria-label="Study consistency">
      <div class="section-head">
        <h2 class="section-title">Study Consistency</h2>
        <span class="muted">Last 28 days</span>
      </div>
      <div class="stats-grid analytics-stats">
        <div class="stat-box"><p class="stat-label">Focus days</p><p class="stat-value">${escapeHtml(consistency.focusDays)}/28</p><p class="stat-sub">${escapeHtml(consistency.consistencyPct)}% of days</p></div>
        <div class="stat-box"><p class="stat-label">Focus time</p><p class="stat-value">${escapeHtml(consistency.focusMinutes)}m</p><p class="stat-sub">${escapeHtml(consistency.focusSessions)} sessions</p></div>
        <div class="stat-box highlight"><p class="stat-label">Focus streak</p><p class="stat-value">${escapeHtml(consistency.focusStreak)}d</p><p class="stat-sub">${escapeHtml(consistency.activeDays)} active days · ${escapeHtml(consistency.habitDays)} habit days</p></div>
      </div>
      <p class="muted">From dated focus sessions, completions, notes, assessments and habit check-ins in the last 28 days. Finish a Pomodoro in Life + Focus to build consistency.</p>
      <button type="button" class="btn-secondary" data-home-tab="life">Open Life + Focus</button>
    </section>

    <section class="card" aria-label="Attendance trends">
      <h2 class="section-title">Attendance Trends</h2>
      ${attendanceTrend.length ? attendanceTrend.map((row) => `
        <div class="analytics-subject">
          <div class="row-item analytics-subject-head">
            <span>${escapeHtml(row.label)}</span>
            <strong>${row.pct === null ? '—' : `${escapeHtml(row.pct)}%`}</strong>
          </div>
          <div class="progress-track" role="img" aria-label="${escapeHtml(row.label)} attendance ${row.pct === null ? 'no counted classes' : `${escapeHtml(row.pct)} percent`}">
            <div class="progress-fill" style="width:${row.pct ?? 0}%"></div>
          </div>
          <p class="muted analytics-subject-meta">${escapeHtml(row.present)} present · ${escapeHtml(row.absent)} absent · ${escapeHtml(row.cancelled)} cancelled (dated records)</p>
        </div>`).join('')
        : '<p class="muted">No dated attendance records yet. Mark attendance in Study and monthly trends will appear here. Older baseline totals stay in the overall percentage above and are not spread across months.</p>'}
    </section>

    <section class="card" aria-label="Goal progress">
      <div class="section-head">
        <h2 class="section-title">Goal Progress</h2>
        <button type="button" class="text-link" data-home-tab="goals">Open Goals</button>
      </div>
      ${goalRows.length ? goalRows.map((goal) => `
        <div class="analytics-subject">
          <div class="row-item analytics-subject-head">
            <span>${escapeHtml(goal.title)}${goal.complete ? ' ✓' : ''}</span>
            <strong>${escapeHtml(goal.pct)}%</strong>
          </div>
          <div class="progress-track" role="img" aria-label="${escapeHtml(goal.title)} ${escapeHtml(goal.pct)} percent">
            <div class="progress-fill" style="width:${goal.pct}%"></div>
          </div>
          <p class="muted analytics-subject-meta">${escapeHtml(goal.current)} / ${escapeHtml(goal.target)}${goal.unit ? ` ${escapeHtml(goal.unit)}` : ''}${goal.dateLabel ? ` · ${escapeHtml(goal.dateLabel)}` : ''}</p>
        </div>`).join('')
        : '<p class="muted">No goals yet. Add your first real goal in Goals and its progress will appear here.</p>'}
    </section>

    <section class="card" aria-label="Subject category analytics">
      <h2 class="section-title">By Subject Category</h2>
      ${analyticsByCategory(state.subjects).length
        ? analyticsByCategory(state.subjects).map((row) => `
        <div class="row-item"><div><strong>${escapeHtml(row.category)}</strong>
          <div class="muted">${row.subjects} subject${row.subjects === 1 ? '' : 's'} with marks</div></div>
          <strong>${escapeHtml(row.averagePct)}%</strong></div>`).join('')
        : '<p class="muted">Add a category to your subjects in Study and marks, then category averages will appear here from real data.</p>'}
    </section>

    <section class="card" aria-label="Monthly and yearly reports">
      <h2 class="section-title">Monthly Report</h2>
      <p class="muted">Dated records only — undated completions/marks are never placed on a guessed month.</p>
      ${reportTable(monthlyReports)}
      <h2 class="section-title">Yearly Report</h2>
      ${reportTable(yearlyReports)}
      <div class="chip-row">
        <button type="button" class="btn-primary" id="downloadProgressReportBtn2">Download report (.txt)</button>
        <button type="button" class="btn-secondary" data-home-section="reports">Open Reports</button>
      </div>
    </section>
  `;
}

function renderGoalScheduleItem(item, completedElsewhere = false) {
  const isTask = plannerIsTaskType(item.type);
  return `
    <li class="timeline-item ${item.done ? 'is-done' : ''}">
      <span class="timeline-time">${escapeHtml(item.timeLabel || 'Any time')}</span>
      <span class="timeline-dot dot-${escapeHtml(item.type)}" aria-hidden="true"></span>
      <div class="timeline-body">
        <div class="timeline-head">
          <strong>${escapeHtml(item.title)}</strong>
          <span class="type-chip chip-${escapeHtml(item.type)}">${escapeHtml(plannerTypeLabel(item.type))}</span>
        </div>
        <p class="muted">${escapeHtml(item.meta)}${item.dueLabel ? ` · ${escapeHtml(item.dueLabel)}` : ''}${completedElsewhere ? ' · Completed today' : ''}</p>
        ${isTask
          ? `<button type="button" class="chip-btn" data-toggle-hw="${escapeHtml(item.id)}">${item.done ? 'Done ✓ · Reopen' : 'Done'}</button>`
          : '<span class="type-chip">Scheduled</span>'}
      </div>
    </li>`;
}

function renderGoals() {
  const todayKey = plannerTodayKey();
  const report = goalDailyReport(state, todayKey);
  const schedule = goalTodaySchedule(state, todayKey);
  const badges = goalBadges(state, todayKey);
  const unlocked = badges.filter((badge) => badge.unlocked).length;
  const goals = goalSorted(state.goals, todayKey);
  const sourceLabels = { completion: 'a completion', note: 'a note', attendance: 'present attendance', focus: 'a focus session', habit: 'a habit check-in' };
  const todaySources = report.streaks.todaySources
    .map((source) => sourceLabels[source] || source).join(', ');
  const attendanceText = report.attendance.present || report.attendance.absent || report.attendance.cancelled
    ? `Attendance today: ${report.attendance.present} present, ${report.attendance.absent} absent, ${report.attendance.cancelled} cancelled.`
    : 'No attendance recorded today yet.';

  return `
    <section class="card goals-hero" aria-label="Goals and achievements summary">
      <div class="section-head">
        <h2 class="section-title">Goals & Achievements</h2>
        <span class="muted">${escapeHtml(plannerFormatDate(todayKey))}</span>
      </div>
      <p class="muted">Personal achievements only — no leaderboard, no other people. Every number below comes from your real saved records.</p>
      <div class="stats-grid goals-stats">
        <div class="stat-box"><p class="stat-label">XP</p><p class="stat-value">${escapeHtml(report.xp)}</p><p class="stat-sub">earned so far</p></div>
        <div class="stat-box"><p class="stat-label">Streak</p><p class="stat-value">${escapeHtml(report.streaks.current)}d</p><p class="stat-sub">longest ${escapeHtml(report.streaks.longest)}d · ${escapeHtml(report.streaks.activeDays)} active days</p></div>
        <div class="stat-box"><p class="stat-label">Badges</p><p class="stat-value">${escapeHtml(unlocked)}/${escapeHtml(badges.length)}</p><p class="stat-sub">unlocked</p></div>
      </div>
      <p class="muted goals-note">${escapeHtml(report.streaks.definition)} ${report.streaks.todayActive
        ? `Today already counts (${escapeHtml(todaySources)}).`
        : 'Today does not count yet — complete something, write a note, mark attendance present, finish a focus session, or check in a habit.'}</p>
    </section>

    <section class="card" aria-label="Daily report">
      <div class="section-head">
        <h2 class="section-title">Daily Report</h2>
        <span class="muted">Today</span>
      </div>
      <div class="stats-grid goals-stats">
        <div class="stat-box"><p class="stat-label">Due today</p><p class="stat-value">${report.dueTotal ? `${escapeHtml(report.dueDone)}/${escapeHtml(report.dueTotal)}` : '—'}</p><p class="stat-sub">${report.dueTotal ? `${escapeHtml(report.dueRate)}% done` : 'nothing due today'}</p></div>
        <div class="stat-box"><p class="stat-label">Completed today</p><p class="stat-value">${escapeHtml(report.completedToday)}</p><p class="stat-sub">with a saved date</p></div>
        <div class="stat-box"><p class="stat-label">Overdue</p><p class="stat-value">${escapeHtml(report.overdue)}</p><p class="stat-sub">still pending</p></div>
      </div>
      <ul class="assistant-list goals-report-list">
        <li><strong>${escapeHtml(report.classesToday)} class${report.classesToday === 1 ? '' : 'es'} · ${escapeHtml(report.eventsToday)} event${report.eventsToday === 1 ? '' : 's'} today</strong><small>From your saved timetable and dated events.</small></li>
        <li><strong>${escapeHtml(attendanceText)}</strong><small>Only “present” records count toward your streak.</small></li>
        <li><strong>${report.dailyNote ? 'Daily note written today ✓' : 'No daily note yet today'}</strong><small>${escapeHtml(report.notesToday)} note${report.notesToday === 1 ? '' : 's'} dated today in total.</small></li>
        <li><strong>${escapeHtml(report.goalsActive)} active goal${report.goalsActive === 1 ? '' : 's'} · ${escapeHtml(report.goalsCompleted)} completed</strong><small>${report.duePending ? `${escapeHtml(report.duePending)} item${report.duePending === 1 ? '' : 's'} due today still pending.` : 'Nothing due today is left pending.'}</small></li>
      </ul>
    </section>

    <section class="card" aria-label="Today schedule">
      <div class="section-head">
        <h2 class="section-title">Today's Schedule</h2>
        <span class="muted">${escapeHtml(plannerFormatShortDate(todayKey))}</span>
      </div>
      ${schedule.items.length
        ? `<ol class="timeline">${schedule.items.map((item) => renderGoalScheduleItem(item)).join('')}</ol>`
        : '<p class="muted">Nothing scheduled today yet. Add a class, event or due task in Planner and it will appear here on its real date.</p>'}
      ${schedule.completedElsewhere.length ? `
        <p class="muted goals-subhead">Also completed today</p>
        <ol class="timeline">${schedule.completedElsewhere.map((item) => renderGoalScheduleItem(item, true)).join('')}</ol>` : ''}
      <p class="muted goals-note">Tasks, homework and deadlines can be marked Done here. Classes and events are shown as Scheduled — attendance is marked in Study, so INVICTUS does not invent a class “done” state.</p>
    </section>

    <section class="card" aria-label="Your goals">
      <h2 class="section-title">${editingGoalId ? 'Edit Goal' : 'Your Goals'}</h2>
      <div class="form-row">
        <label class="planner-field"><span>Goal title</span>
          <input class="input" id="goalTitleInput" placeholder="New goal..." value="${escapeHtml(goalDraft.title)}" /></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Current</span>
          <input class="input" id="goalCurrentInput" type="number" min="0" step="any" value="${escapeHtml(goalDraft.current)}" /></label>
        <label class="planner-field"><span>Target</span>
          <input class="input" id="goalTargetInput" type="number" min="0" step="any" value="${escapeHtml(goalDraft.target)}" /></label>
        <label class="planner-field"><span>Unit</span>
          <input class="input" id="goalUnitInput" placeholder="chapters, hours..." value="${escapeHtml(goalDraft.unit)}" /></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Target date (optional)</span>
          <input class="input" id="goalDateInput" type="date" value="${escapeHtml(goalDraft.targetDate)}" /></label>
        <label class="planner-field"><span>Category (optional)</span>
          <input class="input" id="goalCategoryInput" placeholder="Study, health, life..." value="${escapeHtml(goalDraft.category)}" /></label>
        <button type="button" class="btn-primary goals-save" id="addGoalBtn">${editingGoalId ? 'Save goal' : 'Add goal'}</button>
        ${editingGoalId ? '<button type="button" class="btn-secondary goals-save" id="cancelEditGoalBtn">Cancel</button>' : ''}
      </div>
      ${goals.length ? goals.map((goal) => {
        const progress = goalProgress(goal, todayKey);
        const unit = goal.unit ? ` ${goal.unit}` : '';
        return `
        <article class="goal-card ${progress.complete ? 'is-complete' : ''}">
          <div class="goal-ring" style="--ring:${progress.pct}" role="img"
            aria-label="${escapeHtml(goal.title)}: ${escapeHtml(progress.pct)} percent, ${escapeHtml(progress.current)} of ${escapeHtml(progress.target)}${escapeHtml(unit)}">
            <span>${escapeHtml(progress.pct)}%</span>
          </div>
          <div class="goal-main">
            <div class="goal-head">
              <strong>${escapeHtml(goal.title)}</strong>
              <span class="type-chip">${escapeHtml(progress.status)}${goal.category ? ` · ${escapeHtml(goal.category)}` : ''}</span>
            </div>
            <p class="muted">${escapeHtml(progress.current)} / ${escapeHtml(progress.target)}${escapeHtml(unit)}${progress.complete ? ' · Target reached ✓' : ` · ${escapeHtml(progress.remaining)}${escapeHtml(unit)} to go`} · ${escapeHtml(progress.dateLabel)}</p>
            <div class="progress-track" role="img" aria-label="Goal progress ${escapeHtml(progress.pct)} percent">
              <div class="progress-fill" style="width:${progress.pct}%"></div>
            </div>
            <div class="chip-row goal-actions">
              <button type="button" class="chip-btn" data-dec-goal="${escapeHtml(goal.id)}" aria-label="Decrease progress for ${escapeHtml(goal.title)}">−1</button>
              <button type="button" class="chip-btn" data-inc-goal="${escapeHtml(goal.id)}">+1 Progress</button>
              <button type="button" class="chip-btn" data-edit-goal="${escapeHtml(goal.id)}">Edit</button>
              <button type="button" class="chip-btn planner-delete" data-delete-goal="${escapeHtml(goal.id)}">Delete</button>
            </div>
          </div>
        </article>`;
      }).join('')
        : '<p class="muted">No goals yet. Add your first real goal above — for example, finish 10 chapters by a date you choose. Nothing is pre-filled for you.</p>'}
    </section>

    <section class="card" id="section-achievements" tabindex="-1" aria-label="Badges and achievements">
      <div class="section-head">
        <h2 class="section-title">Badges</h2>
        <span class="muted">${escapeHtml(unlocked)} of ${escapeHtml(badges.length)} unlocked</span>
      </div>
      ${unlocked ? '' : '<p class="muted">No badges unlocked yet. Complete your first task, chapter, goal or Pomodoro and your first badge will unlock here.</p>'}
      <div class="badge-grid">
        ${badges.map((badge) => `
        <article class="badge-card ${badge.unlocked ? 'is-unlocked' : 'is-locked'}">
          <span class="badge-medal" aria-hidden="true">${badge.unlocked ? '★' : '☆'}</span>
          <strong>${escapeHtml(badge.title)}</strong>
          <small>${badge.unlocked ? 'Unlocked ✓' : 'Locked'} · ${escapeHtml(badge.reason)}</small>
          <div class="progress-track" role="img" aria-label="${escapeHtml(badge.title)} progress ${escapeHtml(badge.pct)} percent">
            <div class="progress-fill" style="width:${badge.pct}%"></div>
          </div>
        </article>`).join('')}
      </div>
      <p class="muted goals-note">Badges are calculated from your current saved records, so each one shows the real numbers behind it. Healthy rule: rest counts (Planned Rest), honest leave counts, and a missed day never removes XP or badges — streaks are encouragement, not punishment.</p>
    </section>

    <section class="card" aria-label="How XP works">
      <h2 class="section-title">How XP Works</h2>
      <ul class="assistant-list goals-report-list">
        ${goalXpRulesText().map((rule) => `<li><span>${escapeHtml(rule)}</span></li>`).join('')}
      </ul>
      <p class="muted goals-note">Your saved XP total is kept exactly as it was before Step 9; new awards above are added on top, once per item.</p>
    </section>
  `;
}

// Step 10 — Life + focus screen. Timer, study time/focus score,
// habits, budget, journal (daily notes) and an honest music card.
function lifeTimerPlannedSeconds() {
  return lifeClampMinutes(lifeTimer.mode, lifeTimer.minutes) * 60;
}

function lifeTimerElapsedSeconds() {
  return Math.max(0, lifeTimerPlannedSeconds() - lifeTimer.remainingSeconds);
}

function renderLife() {
  const todayKey = plannerTodayKey();
  if (!plannerValidDateKey(journalDate)) journalDate = todayKey;
  if (!/^\d{4}-\d{2}$/.test(expenseMonth)) expenseMonth = plannerMonthKey(todayKey);
  if (!expenseDraft.date) expenseDraft = { ...expenseDraft, date: todayKey };
  const focus = lifeFocusSummary(state, todayKey);
  const habits = state.habits || [];
  const activeHabits = habits.filter((habit) => !habit.archived);
  const archivedHabits = habits.filter((habit) => habit.archived);
  const habitsDoneToday = activeHabits
    .filter((habit) => habitStats(habit, todayKey).doneToday).length;
  const budget = expenseMonthSummary(state, expenseMonth);
  const journal = journalStats(state, todayKey);
  const journalNote = dailyNoteForDate(state.notes || [], journalDate);
  const entries = journalEntries(state, 10);
  const goals = goalSorted(state.goals, todayKey)
    .filter((goal) => !goalIsComplete(goal)).slice(0, 3);
  const planned = lifeTimerPlannedSeconds();
  const ringPct = planned > 0
    ? Math.round((lifeTimerElapsedSeconds() / planned) * 100) : 0;
  const timerActive = Boolean(lifeTimer.sessionId);
  const lifeSubjectName = lifeTimer.subjectName || subjectNameForId(lifeTimer.subjectId);
  const categories = expenseCategories(state);
  const undatedPomodoros = Math.max(0,
    (Number(state.completedPomodoros) || 0) - focus.completedCount);

  const habitCard = (habit) => {
    const stats = habitStats(habit, todayKey);
    return `
      <article class="life-habit ${habit.archived ? 'is-archived' : ''}">
        <div class="life-habit-head">
          <button type="button" class="todo-check ${stats.doneToday ? 'is-done' : ''}"
            data-habit-check="${escapeHtml(habit.id)}"
            aria-pressed="${stats.doneToday}"
            aria-label="${stats.doneToday ? 'Undo today check-in for' : 'Check in today for'} ${escapeHtml(habit.title)}">${stats.doneToday ? '✓' : ''}</button>
          <div class="life-habit-main">
            <strong>${escapeHtml(habit.title)}</strong>
            <p class="muted">${stats.streak}d streak · longest ${stats.longest}d · ${stats.total} check-in${stats.total === 1 ? '' : 's'} · this week ${stats.weekDone}/${stats.targetDaysPerWeek}${stats.weekMet ? ' · weekly target met ✓' : ''}${habit.archived ? ' · archived' : ''}</p>
            ${habit.note ? `<p class="muted">${escapeHtml(habit.note)}</p>` : ''}
          </div>
        </div>
        <div class="life-week" aria-label="Last 7 days for ${escapeHtml(habit.title)}">
          ${stats.last7.map((day) => `
            <span class="life-day ${day.done ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}"
              title="${escapeHtml(plannerFormatDate(day.dateKey))}${day.done ? ' · done' : ''}">${escapeHtml(PLANNER_WEEKDAYS_SHORT[plannerWeekday(day.dateKey)][0])}</span>`).join('')}
        </div>
        <div class="chip-row life-actions">
          <button type="button" class="chip-btn" data-habit-check="${escapeHtml(habit.id)}">${stats.doneToday ? 'Done today ✓ · Undo' : 'Check in today'}</button>
          <button type="button" class="chip-btn" data-edit-habit="${escapeHtml(habit.id)}">Edit</button>
          <button type="button" class="chip-btn" data-archive-habit="${escapeHtml(habit.id)}">${habit.archived ? 'Unarchive' : 'Archive'}</button>
          <button type="button" class="chip-btn planner-delete" data-delete-habit="${escapeHtml(habit.id)}">Delete</button>
        </div>
      </article>`;
  };

  return `
    <section class="planner-hero life-hero" aria-label="Life summary">
      <div>
        <p class="stat-label">Life + Focus</p>
        <h2 class="planner-hero-title">${escapeHtml(plannerFormatDate(todayKey))}</h2>
        <p class="muted">Focus, habits, budget and journal — from your real saved records only.</p>
      </div>
    </section>

    <section class="counter-row" aria-label="Life counters">
      <div class="counter-pill"><strong>${escapeHtml(lifeFormatDuration(focus.todaySeconds))}</strong><span>study today</span></div>
      <div class="counter-pill"><strong>${activeHabits.length ? `${habitsDoneToday}/${activeHabits.length}` : '—'}</strong><span>habits today</span></div>
      <div class="counter-pill"><strong>${escapeHtml(lifeFormatMoney(budget.expenseTotal))}</strong><span>spent ${escapeHtml(plannerMonthLabel(expenseMonth))}</span></div>
    </section>

    <section class="card life-timer-card" aria-label="Focus timer">
      <div class="section-head">
        <h2 class="section-title">Pomodoro Timer</h2>
        <span class="type-chip">${escapeHtml(LIFE_FOCUS_MODES[lifeTimer.mode].label)}</span>
      </div>
      <div class="interval-tabs" role="tablist" aria-label="Timer mode">
        ${Object.entries(LIFE_FOCUS_MODES).map(([mode, rule]) => `
          <button type="button" role="tab" aria-selected="${lifeTimer.mode === mode}"
            class="interval-tab ${lifeTimer.mode === mode ? 'active' : ''}"
            data-life-mode="${mode}" ${timerActive ? 'disabled' : ''}>${escapeHtml(rule.label)}</button>`).join('')}
      </div>
      <div class="life-timer-ring" id="lifeTimerRing" style="--ring:${ringPct}"
        role="timer" aria-label="${escapeHtml(LIFE_FOCUS_MODES[lifeTimer.mode].label)} timer, ${escapeHtml(lifeFormatClock(lifeTimer.remainingSeconds))} remaining">
        <span id="lifeTimerClock">${escapeHtml(lifeFormatClock(lifeTimer.remainingSeconds))}</span>
        <small id="lifeTimerStatus">${lifeTimer.running ? 'Running…' : timerActive ? 'Paused' : 'Ready'}</small>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>What are you focusing on? (optional)</span>
          <input class="input" id="lifeTimerLabelInput" maxlength="120"
            placeholder="For example: Maths revision" value="${escapeHtml(lifeTimer.label)}" /></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Subject (optional)</span>
          ${subjectPickerHtml('lifeTimerSubjectSelect', lifeSubjectName)}</label>
        <label class="planner-field"><span>Minutes</span>
          <input class="input" id="lifeTimerMinutesInput" type="number" min="1"
            max="${LIFE_FOCUS_MODES[lifeTimer.mode].maxMinutes}" step="1"
            value="${escapeHtml(lifeClampMinutes(lifeTimer.mode, lifeTimer.minutes))}"
            ${timerActive ? 'disabled' : ''} /></label>
      </div>
      <div class="chip-row life-timer-actions">
        ${lifeTimer.running
          ? '<button type="button" class="btn-primary" id="lifeTimerPauseBtn">Pause</button>'
          : `<button type="button" class="btn-primary" id="lifeTimerStartBtn">${timerActive ? 'Resume' : 'Start'}</button>`}
        <button type="button" class="btn-secondary" id="lifeTimerResetBtn">Reset</button>
        ${timerActive && lifeTimer.mode === 'focus' && lifeTimerElapsedSeconds() >= 60
          ? '<button type="button" class="btn-secondary" id="lifeTimerPartialBtn">Save partial &amp; stop</button>' : ''}
      </div>
      <p class="muted life-note">A finished focus session is saved with today's date and earns +${LIFE_FOCUS_XP} XP and +1 Pomodoro, once per session. Breaks and partial sessions earn no XP. Keep INVICTUS open while the timer runs — if the phone sleeps, the timer catches up when you return.</p>
    </section>

    <section class="card" aria-label="Study time and focus score">
      <div class="section-head">
        <h2 class="section-title">Study Time &amp; Focus Score</h2>
        <span class="muted">Dated sessions only</span>
      </div>
      <div class="analytics-hero-row">
        <div class="average-ring analytics-ring" style="--ring:${focus.score ?? 0}"
          role="img" aria-label="Focus score ${focus.score === null ? 'not enough data yet' : `${focus.score} out of 100`}">
          <span>${focus.score === null ? '—' : escapeHtml(focus.score)}</span>
        </div>
        <div class="analytics-hero-main">
          <p class="stat-label">Focus score · last 7 days</p>
          <strong class="analytics-level">${focus.score === null ? 'Not enough data' : `${escapeHtml(focus.score)} / 100`}</strong>
          <p class="muted">${escapeHtml(focus.scoreReason)}</p>
        </div>
      </div>
      <div class="stats-grid goals-stats">
        <div class="stat-box"><p class="stat-label">Today</p><p class="stat-value">${escapeHtml(lifeFormatDuration(focus.todaySeconds))}</p><p class="stat-sub">${escapeHtml(focus.todayCount)} session${focus.todayCount === 1 ? '' : 's'}</p></div>
        <div class="stat-box"><p class="stat-label">Last 7 days</p><p class="stat-value">${escapeHtml(lifeFormatDuration(focus.last7Seconds))}</p><p class="stat-sub">${escapeHtml(focus.focusDaysLast7)} focus day${focus.focusDaysLast7 === 1 ? '' : 's'}</p></div>
        <div class="stat-box"><p class="stat-label">All dated</p><p class="stat-value">${escapeHtml(lifeFormatDuration(focus.totalSeconds))}</p><p class="stat-sub">${escapeHtml(focus.sessionCount)} session${focus.sessionCount === 1 ? '' : 's'} · ${escapeHtml(focus.streak)}d focus streak</p></div>
      </div>
      ${focus.hasSessions ? `
        <p class="muted">Average session ${escapeHtml(lifeFormatDuration(focus.averageSeconds))} · longest ${escapeHtml(lifeFormatDuration(focus.longestSeconds))} · ${escapeHtml(focus.completedCount)} completed, ${escapeHtml(focus.partialCount)} partial.</p>
        ${focus.byLabel.map((row) => `
          <div class="analytics-subject">
            <div class="row-item analytics-subject-head">
              <span>${escapeHtml(row.label)}</span>
              <strong>${escapeHtml(lifeFormatDuration(row.seconds))}</strong>
            </div>
            <div class="progress-track" role="img" aria-label="${escapeHtml(row.label)} study time ${escapeHtml(lifeFormatDuration(row.seconds))}">
              <div class="progress-fill" style="width:${focus.totalSeconds ? Math.round((row.seconds / focus.totalSeconds) * 100) : 0}%"></div>
            </div>
          </div>`).join('')}
        <p class="muted goals-subhead">Recent sessions</p>
        ${focus.recent.map((session) => `
          <div class="row-item">
            <div class="planner-unified-main">
              <strong>${escapeHtml(session.label || LIFE_FOCUS_MODES[lifeValidMode(session.mode)].label)}</strong>
              <div class="muted">${escapeHtml(LIFE_FOCUS_MODES[lifeValidMode(session.mode)].label)} · ${escapeHtml(session.status)} · ${escapeHtml(lifeFormatDuration(session.durationSeconds))} · ${escapeHtml(plannerFormatDate(session.date))}</div>
            </div>
            <button type="button" class="chip-btn planner-delete" data-delete-session="${escapeHtml(session.id)}">Delete</button>
          </div>`).join('')}
        <p class="muted life-note">Deleting a session removes its minutes from study time. XP and Pomodoros already earned are never taken back.</p>`
        : '<p class="muted">No dated focus sessions yet. Finish a focus timer above and your real study time will start here — nothing is invented.</p>'}
      <p class="muted life-note">Pomodoros total: ${escapeHtml(state.completedPomodoros)}${undatedPomodoros ? ` (${escapeHtml(undatedPomodoros)} of them have no saved dated session — from before dated recording existed, or deleted — so they add no study minutes)` : ''}. Focus score = 50 × (focus days in last 7 ÷ 7) + 50 × (focus minutes in last 7 ÷ 350, capped). A personal guide, not a grade.</p>
    </section>

    <section class="card" aria-label="Habits">
      <div class="section-head">
        <h2 class="section-title">${editingHabitId ? 'Edit Habit' : 'Habits'}</h2>
        <span class="muted">${activeHabits.length ? `${habitsDoneToday}/${activeHabits.length} done today` : 'Daily check-in'}</span>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Habit name</span>
          <input class="input" id="habitTitleInput" maxlength="200"
            placeholder="For example: Revise 20 minutes" value="${escapeHtml(habitDraft.title)}" /></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Note (optional)</span>
          <input class="input" id="habitNoteInput" maxlength="500"
            placeholder="Why it matters" value="${escapeHtml(habitDraft.note)}" /></label>
        <label class="planner-field"><span>Target days / week</span>
          <select class="select" id="habitTargetSelect">
            ${[1, 2, 3, 4, 5, 6, 7].map((days) =>
              `<option value="${days}" ${Number(habitDraft.targetDaysPerWeek) === days ? 'selected' : ''}>${days}</option>`).join('')}
          </select></label>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="saveHabitBtn">${editingHabitId ? 'Save habit' : 'Add habit'}</button>
        ${editingHabitId ? '<button type="button" class="btn-secondary" id="cancelEditHabitBtn">Cancel</button>' : ''}
      </div>
      <div class="life-habit-list">
        ${activeHabits.length ? activeHabits.map(habitCard).join('')
          : '<p class="muted">No habits yet. Add your first real habit above — nothing is pre-filled for you.</p>'}
        ${archivedHabits.length ? `<p class="muted goals-subhead">Archived</p>${archivedHabits.map(habitCard).join('')}` : ''}
      </div>
    </section>

    <section class="card" aria-label="Budget and expenses">
      <div class="section-head">
        <h2 class="section-title">Budget · ${escapeHtml(plannerMonthLabel(expenseMonth))}</h2>
        <span class="calendar-nav">
          <button type="button" class="chip-btn" data-expense-month="prev" aria-label="Previous month">‹</button>
          <button type="button" class="chip-btn" data-expense-month="today">This month</button>
          <button type="button" class="chip-btn" data-expense-month="next" aria-label="Next month">›</button>
        </span>
      </div>
      <div class="stats-grid goals-stats">
        <div class="stat-box"><p class="stat-label">Spent</p><p class="stat-value">${escapeHtml(lifeFormatMoney(budget.expenseTotal))}</p><p class="stat-sub">${escapeHtml(budget.expenseCount)} expense${budget.expenseCount === 1 ? '' : 's'}</p></div>
        <div class="stat-box"><p class="stat-label">Income</p><p class="stat-value">${escapeHtml(lifeFormatMoney(budget.incomeTotal))}</p><p class="stat-sub">${escapeHtml(budget.incomeCount)} entr${budget.incomeCount === 1 ? 'y' : 'ies'}</p></div>
        <div class="stat-box"><p class="stat-label">Balance</p><p class="stat-value">${escapeHtml(lifeFormatMoney(budget.balance))}</p><p class="stat-sub">income − spent</p></div>
      </div>
      ${budget.budgetLimit !== null ? `
        <div class="progress-track" role="img" aria-label="Budget used ${escapeHtml(budget.budgetPct)} percent">
          <div class="progress-fill" style="width:${budget.budgetPct}%"></div>
        </div>
        <p class="muted">${budget.budgetRemaining >= 0
          ? `${escapeHtml(lifeFormatMoney(budget.budgetRemaining))} left of your ${escapeHtml(lifeFormatMoney(budget.budgetLimit))} monthly budget (${escapeHtml(budget.budgetPct)}% used).`
          : `${escapeHtml(lifeFormatMoney(-budget.budgetRemaining))} over your ${escapeHtml(lifeFormatMoney(budget.budgetLimit))} monthly budget.`}</p>`
        : '<p class="muted">No monthly budget limit set yet. Set your own below if you want one.</p>'}
      <div class="form-row">
        <label class="planner-field"><span>Monthly budget limit ₹ (optional)</span>
          <input class="input" id="budgetLimitInput" type="number" min="0" step="any"
            placeholder="For example: 3000"
            value="${escapeHtml(budgetDraft !== null ? budgetDraft : (budget.budgetLimit ?? ''))}" /></label>
        <button type="button" class="btn-secondary goals-save" id="saveBudgetLimitBtn">Save limit</button>
      </div>
      ${budget.byCategory.length ? `
        <p class="muted goals-subhead">Spending by your categories</p>
        ${budget.byCategory.map((row) => `
          <div class="analytics-subject">
            <div class="row-item analytics-subject-head">
              <span>${escapeHtml(row.category)}</span>
              <strong>${escapeHtml(lifeFormatMoney(row.total))} · ${escapeHtml(row.pct)}%</strong>
            </div>
            <div class="progress-track" role="img" aria-label="${escapeHtml(row.category)} ${escapeHtml(row.pct)} percent of spending">
              <div class="progress-fill" style="width:${row.pct}%"></div>
            </div>
          </div>`).join('')}` : ''}
      <p class="muted goals-subhead">${editingExpenseId ? 'Edit entry' : 'Add expense or income'}</p>
      <div class="form-row">
        <label class="planner-field"><span>Title</span>
          <input class="input" id="expenseTitleInput" maxlength="200"
            placeholder="For example: Bus pass" value="${escapeHtml(expenseDraft.title)}" /></label>
        <label class="planner-field"><span>Amount ₹</span>
          <input class="input" id="expenseAmountInput" type="number" min="0" step="any"
            placeholder="0" value="${escapeHtml(expenseDraft.amount)}" /></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Type</span>
          <select class="select" id="expenseKindSelect">
            <option value="expense" ${expenseDraft.kind !== 'income' ? 'selected' : ''}>Expense</option>
            <option value="income" ${expenseDraft.kind === 'income' ? 'selected' : ''}>Income</option>
          </select></label>
        <label class="planner-field"><span>Your category</span>
          <input class="input" id="expenseCategoryInput" maxlength="60" list="expenseCategoryList"
            placeholder="Type your own" value="${escapeHtml(expenseDraft.category)}" />
          <datalist id="expenseCategoryList">
            ${categories.map((category) => `<option value="${escapeHtml(category)}"></option>`).join('')}
          </datalist></label>
        <label class="planner-field"><span>Date</span>
          <input class="input" id="expenseDateInput" type="date"
            value="${escapeHtml(expenseDraft.date)}" /></label>
        <label class="planner-field"><span>Account (optional)</span>
          <select class="select" id="expenseAccountSelect">
            <option value="">No account</option>
            ${extrasFinanceAccounts(state).filter((a) => !a.archived).map((a) => `<option value="${escapeHtml(a.id)}" ${expenseDraft.accountId === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
          </select></label>
      </div>
      <div class="form-row">
        <label class="planner-field"><span>Note (optional)</span>
          <input class="input" id="expenseNoteInput" maxlength="500"
            value="${escapeHtml(expenseDraft.note)}" /></label>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="saveExpenseBtn">${editingExpenseId ? 'Save entry' : 'Add entry'}</button>
        ${editingExpenseId ? '<button type="button" class="btn-secondary" id="cancelEditExpenseBtn">Cancel</button>' : ''}
      </div>
      <div class="life-expense-list">
        ${budget.entries.length ? budget.entries.map((entry) => `
          <div class="row-item">
            <div class="planner-unified-main">
              <strong>${escapeHtml(entry.title)}</strong>
              <div class="muted">${escapeHtml(entry.category)} · ${escapeHtml(plannerFormatDate(entry.date))}${entry.note ? ` · ${escapeHtml(entry.note)}` : ''}</div>
            </div>
            <span class="life-amount ${entry.kind === 'income' ? 'is-income' : ''}">${entry.kind === 'income' ? '+' : '−'}${escapeHtml(lifeFormatMoney(entry.amount))}</span>
            <span class="planner-item-actions">
              <button type="button" class="chip-btn" data-edit-expense="${escapeHtml(entry.id)}">Edit</button>
              <button type="button" class="chip-btn planner-delete" data-delete-expense="${escapeHtml(entry.id)}">Delete</button>
            </span>
          </div>`).join('')
          : `<p class="muted">No expenses or income saved for ${escapeHtml(plannerMonthLabel(expenseMonth))} yet. Add your first real entry above with your own category.</p>`}
      </div>
    </section>

    <section class="card" aria-label="Finance accounts, recurring and savings">
      <div class="section-head"><h2 class="section-title">Accounts, Recurring & Savings</h2>
        <span class="muted">Local only</span></div>
      <p class="muted">Accounts are labels you create (Cash, Bank, Wallet…) with your opening balance. Balances update from entries you link to an account. INVICTUS never connects to a bank.</p>
      ${extrasAccountBalances(state).length ? extrasAccountBalances(state).map((a) => `
        <div class="row-item"><div><strong>${escapeHtml(a.name)}</strong>
          <div class="muted">${escapeHtml(a.type)}${a.archived ? ' · archived' : ''} · opening ${escapeHtml(lifeFormatMoney(a.openingBalance))}</div></div>
          <span class="life-amount">${escapeHtml(lifeFormatMoney(a.balance))}</span>
          <span class="planner-item-actions">
            <button type="button" class="chip-btn" data-finance-account-archive="${escapeHtml(a.id)}">${a.archived ? 'Unarchive' : 'Archive'}</button>
            <button type="button" class="chip-btn planner-delete" data-finance-account-delete="${escapeHtml(a.id)}">Delete</button>
          </span></div>`).join('')
        : '<p class="muted">No accounts yet. Add Cash or Bank below if you want balances.</p>'}
      <div class="form-grid">
        <label>Account name<input class="input" id="finAccountName" maxlength="80" placeholder="e.g. Cash"></label>
        <label>Type<select class="input" id="finAccountType">
          <option value="cash">Cash</option><option value="bank">Bank</option>
          <option value="wallet">Wallet</option><option value="card">Card</option><option value="other">Other</option></select></label>
        <label>Opening balance ₹<input class="input" id="finAccountOpening" type="number" step="any" inputmode="decimal" placeholder="0"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="addFinanceAccountBtn">Add account</button></div>
      <h3 class="menu-more-title">Recurring entries</h3>
      <p class="muted">Monthly entries you define. Nothing posts automatically — tap “Post due” and confirm, so no surprise entries.</p>
      ${extrasFinanceRecurring(state).length ? extrasFinanceRecurring(state).map((r) => `
        <div class="row-item"><div><strong>${escapeHtml(r.title)}</strong>
          <div class="muted">${escapeHtml(r.kind)} · ${escapeHtml(lifeFormatMoney(r.amount))} · ${escapeHtml(r.category)} · day ${escapeHtml(r.dayOfMonth)}${r.active === false ? ' · paused' : ''}${r.lastPostedMonth ? ` · last posted ${escapeHtml(r.lastPostedMonth)}` : ''}</div></div>
          <span class="planner-item-actions">
            <button type="button" class="chip-btn" data-finance-recurring-toggle="${escapeHtml(r.id)}">${r.active === false ? 'Resume' : 'Pause'}</button>
            <button type="button" class="chip-btn planner-delete" data-finance-recurring-delete="${escapeHtml(r.id)}">Delete</button>
          </span></div>`).join('')
        : '<p class="muted">No recurring entries yet (for example pocket money or a subscription).</p>'}
      <div class="form-grid">
        <label>Title<input class="input" id="finRecTitle" maxlength="200" placeholder="e.g. Pocket money"></label>
        <label>Amount ₹<input class="input" id="finRecAmount" type="number" min="0" step="any" inputmode="decimal"></label>
        <label>Type<select class="input" id="finRecKind"><option value="expense">Expense</option><option value="income">Income</option></select></label>
        <label>Category<input class="input" id="finRecCategory" maxlength="60" placeholder="Your category"></label>
        <label>Day of month (1–28)<input class="input" id="finRecDay" type="number" min="1" max="28" inputmode="numeric" value="1"></label>
        <label>Account<select class="input" id="finRecAccount"><option value="">No account</option>
          ${extrasFinanceAccounts(state).filter((a) => !a.archived).map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join('')}</select></label>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="addFinanceRecurringBtn">Add recurring</button>
        <button type="button" class="btn-secondary" id="postRecurringBtn">Post due this month (${extrasRecurringDue(state, todayKey).length})</button>
      </div>
      <h3 class="menu-more-title">Savings goals</h3>
      ${extrasFinanceSavings(state).length ? extrasFinanceSavings(state).map((g) => {
        const prog = extrasSavingsProgress(g);
        return `<div class="analytics-subject">
          <div class="row-item analytics-subject-head"><span>${escapeHtml(g.title)}</span>
            <strong>${escapeHtml(lifeFormatMoney(g.saved))} / ${escapeHtml(lifeFormatMoney(g.target))} · ${prog.pct}%</strong></div>
          <div class="progress-track" role="img" aria-label="${escapeHtml(g.title)} savings ${prog.pct} percent">
            <div class="progress-fill" style="width:${prog.pct}%"></div></div>
          <p class="muted">${escapeHtml(lifeFormatMoney(prog.remaining))} remaining${g.targetDate ? ` · by ${escapeHtml(plannerFormatDate(g.targetDate))}` : ''}</p>
          <div class="chip-row">
            <input class="input" type="number" min="0" step="any" inputmode="decimal" placeholder="Add ₹" aria-label="Add to ${escapeHtml(g.title)}" data-savings-amount="${escapeHtml(g.id)}">
            <button type="button" class="chip-btn" data-savings-add="${escapeHtml(g.id)}">Add</button>
            <button type="button" class="chip-btn planner-delete" data-savings-delete="${escapeHtml(g.id)}">Delete</button>
          </div></div>`;
      }).join('') : '<p class="muted">No savings goals yet. Add one below — progress comes only from amounts you enter.</p>'}
      <div class="form-grid">
        <label>Savings goal<input class="input" id="finSaveTitle" maxlength="120" placeholder="e.g. New cycle"></label>
        <label>Target ₹<input class="input" id="finSaveTarget" type="number" min="0" step="any" inputmode="decimal"></label>
        <label>Already saved ₹<input class="input" id="finSaveSaved" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label>
        <label>Target date (optional)<input class="input" id="finSaveDate" type="date"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="addFinanceSavingsBtn">Add savings goal</button></div>
    </section>

    <section class="card" aria-label="Journal">
      <div class="section-head">
        <h2 class="section-title">Journal</h2>
        <span class="muted">${escapeHtml(journal.total)} entr${journal.total === 1 ? 'y' : 'ies'} · ${escapeHtml(journal.streak)}d streak</span>
      </div>
      <p class="muted">Your journal is your daily note — the same entry appears in Notes, so there is only one copy to keep.</p>
      ${state.preferences.journalLockEnabled && state.preferences.appLock && !journalUnlocked ? `
      <p class="muted">Journal lock is on. Enter your PIN to view or write journal entries this session.</p>
      <div class="chip-row">
        <input class="input" id="journalPinInput" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="Journal PIN" placeholder="PIN">
        <button type="button" class="btn-primary" id="journalUnlockBtn">Unlock journal</button>
      </div>` : ''}
      <div class="form-row">
        <label class="planner-field"><span>Journal date</span>
          <input class="input" id="journalDateInput" type="date"
            value="${escapeHtml(journalDate)}" /></label>
      </div>
      ${state.preferences.journalLockEnabled && state.preferences.appLock && !journalUnlocked ? '' : `
      <textarea class="textarea" id="journalInput" rows="4" maxlength="9000"
        placeholder="Write about today…" aria-label="Journal entry">${escapeHtml(journalDraftTouched ? journalDraft : (journalNote?.body || ''))}</textarea>
      <div class="chip-row note-actions">
        <button type="button" class="btn-primary" id="saveJournalBtn">${journalNote ? 'Update journal entry' : 'Save journal entry'}</button>
        ${journalNote ? `<button type="button" class="chip-btn planner-delete" data-delete-journal="${escapeHtml(journalNote.id)}">Delete entry</button>` : ''}
        <button type="button" class="chip-btn" data-home-tab="notes">Open Notes</button>
      </div>
      ${entries.length ? `
        <p class="muted goals-subhead">Recent journal entries</p>
        ${entries.map((note) => `
          <button type="button" class="life-journal-entry ${note.date === journalDate ? 'is-selected' : ''}"
            data-journal-date="${escapeHtml(note.date)}">
            <strong>${escapeHtml(plannerFormatDate(note.date))}</strong>
            <span>${escapeHtml(note.body.slice(0, 140))}${note.body.length > 140 ? '…' : ''}</span>
          </button>`).join('')}`
        : '<p class="muted">No journal entries yet. Write your first one above — it will be saved with its real date.</p>'}
      `}
    </section>

    <section class="card" aria-label="Personal goals">
      <div class="section-head">
        <h2 class="section-title">Personal Goals</h2>
        <button type="button" class="text-link" data-home-tab="goals">Open Goals</button>
      </div>
      ${goals.length ? goals.map((goal) => {
        const progress = goalProgress(goal, todayKey);
        return `
          <div class="analytics-subject">
            <div class="row-item analytics-subject-head">
              <span>${escapeHtml(goal.title)}</span>
              <strong>${escapeHtml(progress.pct)}%</strong>
            </div>
            <div class="progress-track" role="img" aria-label="${escapeHtml(goal.title)} progress ${escapeHtml(progress.pct)} percent">
              <div class="progress-fill" style="width:${progress.pct}%"></div>
            </div>
            <p class="muted analytics-subject-meta">${escapeHtml(progress.current)} / ${escapeHtml(progress.target)}${goal.unit ? ` ${escapeHtml(goal.unit)}` : ''} · ${escapeHtml(progress.dateLabel)}</p>
          </div>`;
      }).join('')
        : '<p class="muted">No active personal goals yet. Add one in Goals and it will appear here.</p>'}
    </section>

    <section class="card life-music" aria-label="Music">
      <div class="section-head">
        <h2 class="section-title">Music</h2>
        <span class="type-chip">External</span>
      </div>
      <p class="muted">INVICTUS does not play music inside the app and has no built-in tracks or player. If you use Spotify, this button opens Spotify outside INVICTUS — INVICTUS cannot control or see your playback.</p>
      <a class="btn-secondary life-music-link" href="https://open.spotify.com/"
        target="_blank" rel="noopener noreferrer">Open Spotify (external)</a>
    </section>
  `;
}

function captureLifeDrafts() {
  const habitTitle = document.getElementById('habitTitleInput');
  if (habitTitle) {
    habitDraft = {
      title: habitTitle.value,
      note: document.getElementById('habitNoteInput')?.value || '',
      targetDaysPerWeek: document.getElementById('habitTargetSelect')?.value || '7',
    };
  }
  const expenseTitle = document.getElementById('expenseTitleInput');
  if (expenseTitle) {
    expenseDraft = {
      kind: document.getElementById('expenseKindSelect')?.value || 'expense',
      title: expenseTitle.value,
      amount: document.getElementById('expenseAmountInput')?.value || '',
      category: document.getElementById('expenseCategoryInput')?.value || '',
      date: document.getElementById('expenseDateInput')?.value || '',
      note: document.getElementById('expenseNoteInput')?.value || '',
      accountId: document.getElementById('expenseAccountSelect')?.value || '',
    };
  }
  const journalInput = document.getElementById('journalInput');
  if (journalInput && journalDraftTouched) journalDraft = journalInput.value;
  const budgetInput = document.getElementById('budgetLimitInput');
  if (budgetInput && budgetDraft !== null) budgetDraft = budgetInput.value;
  const timerLabel = document.getElementById('lifeTimerLabelInput');
  if (timerLabel) {
    lifeTimer = {
      ...lifeTimer,
      label: timerLabel.value,
      subjectName: document.getElementById('lifeTimerSubjectSelect')?.value || '',
      subjectId: '',
    };
  }
}

function lifeTimerUpdateDom() {
  const clock = document.getElementById('lifeTimerClock');
  if (clock) clock.textContent = lifeFormatClock(lifeTimer.remainingSeconds);
  const ring = document.getElementById('lifeTimerRing');
  if (ring) {
    const planned = lifeTimerPlannedSeconds();
    ring.style.setProperty('--ring', planned > 0
      ? String(Math.round((lifeTimerElapsedSeconds() / planned) * 100)) : '0');
    ring.setAttribute('aria-label',
      `${LIFE_FOCUS_MODES[lifeTimer.mode].label} timer, ` +
      `${lifeFormatClock(lifeTimer.remainingSeconds)} remaining`);
  }
  const status = document.getElementById('lifeTimerStatus');
  if (status) {
    status.textContent = lifeTimer.running ? 'Running…'
      : lifeTimer.sessionId ? 'Paused' : 'Ready';
  }
}

function lifeTimerStopInterval() {
  if (lifeTimerInterval) clearInterval(lifeTimerInterval);
  lifeTimerInterval = null;
}

function lifeTimerReset(mode = lifeTimer.mode, minutes = null) {
  lifeTimerStopInterval();
  const nextMode = lifeValidMode(mode);
  const nextMinutes = minutes === null
    ? (nextMode === lifeTimer.mode
        ? lifeClampMinutes(nextMode, lifeTimer.minutes)
        : LIFE_FOCUS_MODES[nextMode].defaultMinutes)
    : lifeClampMinutes(nextMode, minutes);
  lifeTimer = {
    ...lifeTimer,
    mode: nextMode,
    minutes: nextMinutes,
    remainingSeconds: nextMinutes * 60,
    running: false,
    endsAt: null,
    startedAt: null,
    sessionId: null,
  };
}

function lifeTimerFinish(status) {
  if (!lifeTimer.sessionId || lifeTimerFinishing) return;
  lifeTimerFinishing = true;
  captureLifeDrafts();
  const plannedSeconds = lifeTimerPlannedSeconds();
  const elapsed = status === 'completed'
    ? plannedSeconds : lifeTimerElapsedSeconds();
  const ensuredLife = ensureSubjectForSave(state,
    lifeTimer.subjectName || subjectNameForId(lifeTimer.subjectId));
  const subject = ensuredLife.subject;
  const endedAt = new Date();
  const session = {
    id: lifeTimer.sessionId,
    mode: lifeTimer.mode,
    status,
    label: lifeTimer.label.trim() || subject?.name || '',
    subjectId: subject?.id || null,
    plannedSeconds,
    durationSeconds: elapsed,
    startedAt: lifeTimer.startedAt,
    endedAt: endedAt.toISOString(),
    date: plannerTodayKey(endedAt),
  };
  const finishedMode = lifeTimer.mode;
  // Ready the next timer, but never auto-start it.
  if (finishedMode === 'focus' && status === 'completed') {
    const doneToday = lifeFocusSummary(state, plannerTodayKey(endedAt))
      .todayCount + 1;
    lifeTimerReset(doneToday % 4 === 0 ? 'longBreak' : 'shortBreak');
  } else {
    lifeTimerReset(finishedMode === 'focus' ? 'focus' : 'focus');
  }
  const message = finishedMode === 'focus' && status === 'completed'
    ? `Focus session saved. +${LIFE_FOCUS_XP} XP. Take a break when you are ready.`
    : finishedMode === 'focus'
      ? 'Partial focus session saved. No XP for a partial session.'
      : 'Break finished. Ready for your next focus session.';
  // Step 27: finishing on another tab must not wipe typing there.
  commit(recordFocusSession(ensuredLife.state, session), message,
    { skipRender: activeTab !== 'life' });
  lifeTimerFinishing = false;
}

function lifeTimerTick() {
  if (!lifeTimer.running || !lifeTimer.endsAt) return;
  lifeTimer.remainingSeconds = Math.max(0,
    Math.ceil((lifeTimer.endsAt - Date.now()) / 1000));
  if (lifeTimer.mode === 'focus' && lifeTimerElapsedSeconds() >= 60 &&
      document.getElementById('lifeTimerClock') &&
      !document.getElementById('lifeTimerPartialBtn')) {
    captureLifeDrafts();
    renderApp();
    return;
  }
  lifeTimerUpdateDom();
  if (lifeTimer.remainingSeconds <= 0) lifeTimerFinish('completed');
}


// ---- Step 11: onboarding (Get Started / welcome) ----
// Shown automatically only on a clean setup (profile.js decides).
// Skip is always available, bottom navigation always works, and an
// existing user is never trapped or overwritten. Re-openable any time
// from Profile ("Replay welcome"). Local-only: no account is created
// and no password is asked for or stored.

function openOnboarding(step = 0) {
  onboardingOpen = true;
  onboardingStep = step;
  const profile = state?.profile || {};
  onboardingDraft = {
    name: profile.name || '',
    classDivision: profile.classDivision || '',
    institution: profile.institution || '',
    academicYear: profile.academicYear || '',
    educationSystem: profile.educationSystem || '',
    gradingSystem: profile.gradingSystem || '',
    focusArea: profile.focusArea || '',
    bio: profile.bio || '',
    targetPercentage: profile.targetPercentage > 0
      ? String(profile.targetPercentage) : '',
  };
}

function captureOnboardingDraft() {
  if (!onboardingDraft) return;
  const read = (id, key) => {
    const el = document.getElementById(id);
    if (el) onboardingDraft[key] = el.value;
  };
  read('obNameInput', 'name');
  read('obClassInput', 'classDivision');
  read('obInstitutionInput', 'institution');
  read('obYearInput', 'academicYear');
  read('obFocusInput', 'focusArea');
  read('obBioInput', 'bio');
  read('obBoardSelect', 'educationSystem');
  read('obGradingInput', 'gradingSystem');
  read('obTargetInput', 'targetPercentage');
}

function educationOptionsHtml(selected) {
  const options = [...PROFILE_EDUCATION_OPTIONS];
  // Preserve a custom saved value instead of silently dropping it.
  if (selected && !options.includes(selected)) options.push(selected);
  return `<option value="" ${!selected ? 'selected' : ''}>Education system not set</option>` +
    options.map((option) =>
      `<option value="${escapeHtml(option)}" ${selected === option ? 'selected' : ''}>${escapeHtml(option)}</option>`
    ).join('');
}

function renderOnboarding() {
  const draft = onboardingDraft || {};
  const alreadyCompleted = state.preferences.onboardingCompleted === true;
  const progress = profileSetupProgress({ ...state.profile, ...draft,
    targetPercentage: Number(draft.targetPercentage) || 0 });
  const dots = [0, 1, 2].map((step) =>
    `<span class="onboarding-dot${step === onboardingStep ? ' is-active' : ''}" aria-hidden="true"></span>`
  ).join('');
  const closeBtn = alreadyCompleted
    ? '<button type="button" class="btn-secondary onboarding-close" id="onboardingCloseBtn">Close</button>'
    : '';
  const skipBtn = '<button type="button" class="text-link onboarding-skip" id="onboardingSkipBtn">Skip for now</button>';

  let body = '';
  if (onboardingStep === 0) {
    // Step 40: premium Welcome landing (original INVICTUS branding).
    // Create/Sign In open the real account screens in Profile;
    // Get Started keeps the local-first setup; Skip never traps.
    body = `
      <div class="ob-hero" aria-hidden="true">
        <span class="ob-ribbon ob-ribbon-a"></span>
        <span class="ob-ribbon ob-ribbon-b"></span>
        <span class="ob-ribbon ob-ribbon-c"></span>
        <span class="ob-glass-chip ob-chip-study">Study</span>
        <span class="ob-glass-chip ob-chip-plan">Planner</span>
        <span class="ob-glass-chip ob-chip-goals">Goals</span>
        <span class="ob-hero-badge">${escapeHtml(profileInitials(draft.name || state.profile.name))}</span>
      </div>
      <p class="onboarding-kicker">INVICTUS</p>
      <p class="welcome-tagline">Your Life. Your Goals. Your Victory.</p>
      <h2 class="ob-headline">Welcome to your<br />next chapter.</h2>
      <p class="muted onboarding-text">Hey ${escapeHtml(draft.name || state.profile.name || 'HARI')} — INVICTUS brings your academics, timetable, tasks, notes, habits and goals into one private, premium place. Your data stays on this device first, works offline, and an account is optional.</p>
      ${accountUser
        ? '<button type="button" class="btn-primary onboarding-cta" id="onboardingDashboardBtn">Go to Today dashboard</button>'
        : `<button type="button" class="btn-primary onboarding-cta" id="onboardingCreateBtn">Create Your Account</button>
      <button type="button" class="btn-secondary ob-signin" id="onboardingSignInBtn">Sign In</button>`}
      <button type="button" class="btn-secondary ob-signin" id="onboardingStartBtn">Get Started on this device</button>
      <p class="muted ob-signin-note">${accountUser
        ? `Signed in as ${escapeHtml(accountUser.email)}.`
        : accountConfigured
          ? 'Create Your Account and Sign In use real Firebase email/password accounts. Continuing on this device needs no account.'
          : 'Account is not connected yet — account buttons show the honest setup state. Nothing is sent anywhere.'}</p>
      ${skipBtn}`;
  } else if (onboardingStep === 1) {
    body = `
      <p class="onboarding-kicker">Step 1 of 2 · About you</p>
      <h2 class="onboarding-title">Set up your profile</h2>
      <p class="muted onboarding-text">Only your name is needed. Everything else is optional and can be changed later in Profile. Blank fields stay blank — INVICTUS does not invent them.</p>
      <label class="planner-field">Your name
        <input class="input" id="obNameInput" maxlength="80" autocomplete="name"
          value="${escapeHtml(draft.name || '')}" placeholder="Your name" />
      </label>
      <div class="form-row">
        <label class="planner-field">Class / division
          <input class="input" id="obClassInput" maxlength="80"
            value="${escapeHtml(draft.classDivision || '')}" placeholder="e.g. FY B.Com A" />
        </label>
        <label class="planner-field">Academic year
          <input class="input" id="obYearInput" maxlength="40"
            value="${escapeHtml(draft.academicYear || '')}" placeholder="e.g. 2026-27" />
        </label>
      </div>
      <label class="planner-field">College / institution
        <input class="input" id="obInstitutionInput" maxlength="120"
          value="${escapeHtml(draft.institution || '')}" placeholder="College or institution name" />
      </label>
      <label class="planner-field">Focus area
        <input class="input" id="obFocusInput" maxlength="120"
          value="${escapeHtml(draft.focusArea || '')}" placeholder="e.g. Commerce, exams, fitness" />
      </label>
      <label class="planner-field">About you (optional)
        <textarea class="textarea" id="obBioInput" maxlength="300" rows="3"
          placeholder="One or two lines about your goal">${escapeHtml(draft.bio || '')}</textarea>
      </label>
      <div class="chip-row onboarding-actions">
        <button type="button" class="btn-secondary" id="onboardingBackBtn">Back</button>
        <button type="button" class="btn-primary onboarding-cta-inline" id="onboardingNextBtn">Continue</button>
      </div>
      ${skipBtn}`;
  } else {
    body = `
      <p class="onboarding-kicker">Step 2 of 2 · Study setup</p>
      <h2 class="onboarding-title">Your study setup</h2>
      <p class="muted onboarding-text">These help INVICTUS label your academics correctly. Leave anything blank if you are not sure yet.</p>
      <label class="planner-field">Education system
        <select class="select" id="obBoardSelect">${educationOptionsHtml(draft.educationSystem || '')}</select>
      </label>
      <label class="planner-field">Grading system
        <input class="input" id="obGradingInput" maxlength="120"
          value="${escapeHtml(draft.gradingSystem || '')}" placeholder="e.g. Percentage, CGPA" />
      </label>
      <label class="planner-field">Target percentage (optional)
        <input class="input" id="obTargetInput" type="number" min="0" max="100" step="0.1"
          inputmode="decimal" value="${escapeHtml(draft.targetPercentage || '')}"
          placeholder="Leave blank if not set" />
      </label>
      <div class="onboarding-summary">
        <strong>Profile setup: ${progress.percent}%</strong>
        <span>${progress.missingLabels.length
          ? `Still blank: ${escapeHtml(progress.missingLabels.join(', '))}. You can add these later in Profile.`
          : 'Everything is filled in. You can edit it any time in Profile.'}</span>
      </div>
      <div class="chip-row onboarding-actions">
        <button type="button" class="btn-secondary" id="onboardingBackBtn">Back</button>
        <button type="button" class="btn-primary onboarding-cta-inline" id="onboardingFinishBtn">Finish setup</button>
      </div>
      <button type="button" class="btn-secondary onboarding-wide" id="onboardingFinishSubjectsBtn">Finish + choose my subjects</button>
      ${skipBtn}`;
  }

  return `
    <section class="card onboarding-card" aria-label="Welcome to INVICTUS">
      <div class="onboarding-head">
        <div class="onboarding-dots" aria-label="Onboarding step ${onboardingStep + 1} of 3">${dots}</div>
        ${closeBtn}
      </div>
      ${body}
      <p class="muted onboarding-foot">Saved only on this device (IndexedDB) · Works offline · ${accountConfigured ? 'Account available in Profile' : 'Account not connected'}</p>
    </section>`;
}

function finishOnboarding(nextTab) {
  captureOnboardingDraft();
  let nextState;
  try {
    nextState = completeOnboarding(state, onboardingDraft, new Date().toISOString());
  } catch (error) {
    setAppStatus(error.message, true);
    renderApp();
    return;
  }
  onboardingOpen = false;
  onboardingDraft = null;
  activeTab = nextTab;
  if (nextTab === 'academics') pendingFocusId = 'section-subject-combination';
  commit(nextState, 'Profile saved on this device. Welcome to INVICTUS.');
}

function skipOnboardingUi() {
  // Skipping never touches the profile or any record.
  const nextState = skipOnboarding(state, new Date().toISOString());
  onboardingOpen = false;
  onboardingDraft = null;
  activeTab = 'home';
  commit(nextState, 'Welcome skipped. You can replay it any time from Profile.');
}

// ---- Step 11: Profile + settings ----

// ---- Step 13: account card (sign up / login / logout / forgot) ----
// Real state machine, three honest states:
// - not-connected: placeholder Firebase config. The full form is shown
//   so HARI can see/preview it, validation really runs, but submitting
//   only explains that setup is needed. No account/session is created,
//   nothing is sent anywhere, and the app stays fully local-only.
// - signed-out (config present): the form really calls Firebase Auth.
// - signed-in: shows the real account email and a logout flow with an
//   inline confirmation. Local IndexedDB data is never moved/deleted
//   by signing in or out.
function renderAccountCard() {
  const ui = InvictusAuth.uiState({
    configured: accountConfigured,
    user: accountUser,
    busy: Boolean(accountBusy),
  });
  const busy = Boolean(accountBusy);
  const message = accountMessage
    ? `<p class="account-message${accountMessageIsError ? ' is-error' : ' is-success'}"
        role="${accountMessageIsError ? 'alert' : 'status'}" aria-live="polite">${escapeHtml(accountMessage)}</p>`
    : '';

  if (ui.status === 'signed-in') {
    const confirm = accountConfirmLogout
      ? `<div class="account-confirm" role="group" aria-label="Confirm sign out">
           <p class="muted profile-note">Sign out of ${escapeHtml(accountUser.email)}? Your subjects, tasks and notes stay saved on this device — signing out deletes nothing.</p>
           <div class="chip-row">
             <button type="button" class="btn-secondary" id="accountLogoutCancelBtn" ${busy ? 'disabled' : ''}>Cancel</button>
             <button type="button" class="btn-primary account-submit-inline" id="accountLogoutConfirmBtn" ${busy ? 'disabled' : ''}>${accountBusy === 'logout' ? 'Signing out…' : 'Yes, sign out'}</button>
           </div>
         </div>`
      : accountConfirmDelete
      ? `<div class="account-confirm" role="group" aria-label="Confirm account deletion">
           <p class="muted profile-note">Delete account ${escapeHtml(accountUser.email)} forever? This deletes your Firebase login and cloud profile. Data on this device stays unless you reset it in Settings. Enter current password to confirm.</p>
           <label class="planner-field">Current password<input class="input" id="accountDeletePasswordInput" type="password" autocomplete="current-password" placeholder="Current password" ${busy ? 'disabled' : ''} /></label>
           <div class="chip-row">
             <button type="button" class="btn-secondary" id="accountDeleteCancelBtn" ${busy ? 'disabled' : ''}>Cancel</button>
             <button type="button" class="btn-primary account-submit-inline" id="accountDeleteConfirmBtn" ${busy ? 'disabled' : ''}>${accountBusy === 'delete' ? 'Deleting…' : 'Delete account forever'}</button>
           </div></div>`
      : `<span class="chip-row"><button type="button" class="btn-primary account-submit-inline" id="accountDashboardBtn" ${busy ? 'disabled' : ''}>Go to Today dashboard</button>
         <button type="button" class="btn-secondary" id="changePasswordBtn" ${busy ? 'disabled' : ''}>Change password</button>
         ${accountUser.emailVerified ? '' : `<button type="button" class="btn-secondary" id="resendVerificationBtn" ${busy ? 'disabled' : ''}>Resend verification email</button>`}
         <button type="button" class="btn-secondary" id="switchAccountBtn" ${busy ? 'disabled' : ''}>Switch account</button>
         <button type="button" class="btn-secondary" id="guestImportBtn" ${busy ? 'disabled' : ''}>Import guest/device data</button>
         <button type="button" class="btn-secondary profile-signout" id="signOutBtn" ${busy ? 'disabled' : ''}>Logout</button>
         <button type="button" class="btn-secondary planner-delete" id="deleteAccountBtn" ${busy ? 'disabled' : ''}>Delete account</button></span>`;
    return `
    <section class="card profile-account" id="section-account" tabindex="-1" aria-label="Account">
      <div class="section-head">
        <h2 class="section-title">Account</h2>
        <span class="type-chip chip-class">${ui.chip}</span>
      </div>
      <div class="account-identity">
        <div class="profile-avatar account-avatar" aria-hidden="true">${escapeHtml(profileInitials(accountUser.displayName || accountUser.email))}</div>
        <div>
          <strong>${escapeHtml(accountUser.displayName || accountUser.email)}</strong>
          <span>${escapeHtml(accountUser.email)}${accountUser.emailVerified ? ' · email verified' : ' · email not verified yet'}</span>
          <span>Cloud profile: ${escapeHtml(InvictusAuth.userDocPath(accountUser.uid))} (only you can access it)</span>
        </div>
      </div>
      <p class="muted profile-note">This account has its own private data space on this device (subjects, marks, tasks, notes, AI history and education profile). Other family accounts and guest data are separate and never shown here. Full-record cloud sync is not built; only your Firebase login and owner-only cloud profile exist online. Change password sends a secure Firebase reset link to your email; INVICTUS never sees or stores your password.</p>
      ${message}
      ${confirm}
    </section>`;
  }

  const mode = ['welcome', 'login', 'signup', 'forgot', 'switch'].includes(accountMode)
    ? accountMode : 'welcome';
  const submitLabel = busy
    ? 'Please wait…'
    : mode === 'signup' ? 'Create Account'
    : mode === 'forgot' ? 'Send reset email' : 'Sign In';
  const headline = mode === 'signup' ? 'Create your INVICTUS account'
    : mode === 'forgot' ? 'Reset your password'
    : mode === 'login' ? 'Welcome back to INVICTUS'
    : 'Welcome to your next chapter.';
  const subline = mode === 'signup'
    ? 'One account for your INVICTUS journey. Your records still stay on this device first.'
    : mode === 'forgot'
      ? 'Enter your account email and Firebase will send a secure reset link.'
      : mode === 'login'
        ? 'Exclusive access to your personal INVICTUS platform.'
        : 'Your Life. Your Goals. Your Victory.';
  const topSwitch = mode === 'login'
    ? `<span>New here?</span><button type="button" class="account-pill" data-account-mode="signup" ${busy ? 'disabled' : ''}>Create account</button>`
    : mode === 'signup'
      ? `<span>Already have an account?</span><button type="button" class="account-pill" data-account-mode="login" ${busy ? 'disabled' : ''}>Sign In</button>`
      : mode === 'forgot'
        ? `<span>Remember it?</span><button type="button" class="account-pill" data-account-mode="login" ${busy ? 'disabled' : ''}>Sign In</button>`
        : `<span class="type-chip chip-event">${ui.chip}</span>`;
  const iconMail = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  const iconLock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const iconUser = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>';
  const field = (label, icon, inner) => `
        <label class="account-field"><span class="account-field-label">${icon}${label}</span>${inner}</label>`;
  const passwordField = (id, label, autocomplete) => field(label, iconLock, `
          <span class="account-password-row">
            <input class="input account-input" id="${id}" type="password"
              autocomplete="${autocomplete}" placeholder="${label}" value=""
              ${busy || !accountConfigured ? 'disabled' : ''} />
            <button type="button" class="account-show-btn" data-toggle-password="${id}"
              aria-label="Show ${label.toLowerCase()}" ${busy || !accountConfigured ? 'disabled' : ''}>Show</button>
          </span>`);
  const legalModal = accountLegal ? `
      <div class="account-legal-backdrop">
        <div class="account-legal" role="dialog" aria-modal="true"
          aria-label="${accountLegal === 'terms' ? 'INVICTUS Terms' : 'INVICTUS Privacy Policy'}">
          <div class="section-head"><h3 class="section-title">${accountLegal === 'terms' ? 'Terms of Use' : 'Privacy Policy'}</h3>
            <button type="button" class="btn-secondary" id="accountLegalCloseBtn">Close</button></div>
          ${accountLegal === 'terms' ? `
          <p>INVICTUS is HARI's personal life-management and study app. By creating an account you agree to use it lawfully and only with your own email address.</p>
          <p>Your account is provided through Firebase Authentication. Keep your password private; INVICTUS never asks you to send it in chat, email or anywhere else.</p>
          <p>INVICTUS is local-first: your subjects, marks, tasks, notes and other records stay on your device unless a future cloud-sync feature is separately explained and you switch it on. Signing in does not upload those records by itself.</p>
          <p>AI Study answers generated on this device come from material you provide and are study help, not official examination results. Cloud AI, OCR and similar services are only used if a secure backend is configured and you confirm sending material.</p>
          <p>You can sign out or delete your account from Profile at any time. Deleting the account removes the Firebase login and cloud profile document; data on this device remains until you reset or delete it yourself.</p>
          <p>The app is provided as-is for personal use. Keep your own exported backup of important data.</p>`
          : `
          <p><strong>What stays on this device:</strong> your profile details, subjects, marks, attendance, timetable, tasks, notes, habits, goals, expenses, journal and study material are stored in this browser's IndexedDB on your device. They are not uploaded by signing in.</p>
          <p><strong>What Firebase holds:</strong> your email address, display name if you provide one, email-verification status, and an owner-only profile document at users/{your-id}. Firebase Authentication handles your password; INVICTUS never sees, stores or logs it.</p>
          <p><strong>Backups:</strong> exported backup files are under your control and never contain your password. Anyone with a backup file can read it, so store it safely.</p>
          <p><strong>AI features:</strong> local AI generators run on this device over categories you allow. Nothing is sent to an external AI service unless a secure backend is configured and you preview and confirm what is sent.</p>
          <p><strong>Your controls:</strong> change password by secure email link, resend verification, sign out, delete your account, export/import/reset local data from Profile and Settings.</p>
          <p>No advertising trackers are built into INVICTUS, and your personal data is not sold.</p>`}
        </div>
      </div>` : '';

  const knownAccounts = accountRegistryRead(window.localStorage);
  const panelBody = mode === 'switch' ? `
      <p class="account-intro">Choose an account. You must sign in with that account's own password every time — no private data is shown before sign-in.</p>
      ${message}
      <div class="account-welcome-actions">
        ${knownAccounts.map((a) => `<button type="button" class="btn-secondary account-welcome-signin" data-switch-email="${escapeHtml(a.email)}">${escapeHtml(a.name || a.email)} · ${escapeHtml(a.email)}</button>`).join('') || '<p class="account-note">No saved accounts on this device yet.</p>'}
        <button type="button" class="btn-primary account-submit" data-account-mode="login">Sign in another account</button>
        <button type="button" class="btn-secondary account-welcome-signin" data-account-mode="signup">Create new account</button>
        <button type="button" class="text-link account-forgot-link" data-account-mode="welcome">Back to Welcome</button>
      </div>`
    : mode === 'welcome' ? `
      <p class="account-intro">INVICTUS brings your academics, planner, habits, goals and AI Study tools into one private, premium place — local-first on this device, with an optional real account.</p>
      ${ui.status === 'not-connected'
        ? `<div class="account-blocked" role="note"><strong>Firebase setup needed before accounts can work.</strong>
             <span>Nothing you type is sent anywhere and INVICTUS remains fully usable local-only.</span></div>` : ''}
      ${message}
      <div class="account-welcome-actions">
        <button type="button" class="btn-primary account-submit" data-account-mode="signup" ${busy ? 'disabled' : ''}>Create Your Account</button>
        <button type="button" class="btn-secondary account-welcome-signin" data-account-mode="login" ${busy ? 'disabled' : ''}>Sign In</button>
        <button type="button" class="btn-secondary account-welcome-signin" data-account-mode="switch" ${busy ? 'disabled' : ''}>Switch account</button>
        <button type="button" class="text-link account-forgot-link" id="accountContinueBtn">Continue without an account</button>
      </div>
      <p class="account-note">No account is required to use INVICTUS on this device. Your data stays here either way.</p>`
    : `
      ${ui.status === 'not-connected'
        ? `<div class="account-blocked" role="note"><strong>Firebase setup needed before accounts can work.</strong>
             <span>This screen is ready, but no Firebase project is connected, so nothing you type is sent anywhere. INVICTUS remains fully usable local-only.</span></div>`
        : ''}
      <form id="accountForm" novalidate>
        ${mode === 'signup' ? field('Full name', iconUser, `
          <input class="input account-input" id="accountNameInput" maxlength="80" autocomplete="name"
            value="${escapeHtml(accountNameDraft)}" placeholder="Your full name" ${busy || !accountConfigured ? 'disabled' : ''} />`) : ''}
        ${field('Email', iconMail, `
          <input class="input account-input" id="accountEmailInput" type="email" autocomplete="email"
            inputmode="email" value="${escapeHtml(accountEmailDraft)}"
            placeholder="name@example.com" ${busy || !accountConfigured ? 'disabled' : ''} />`)}
        ${mode !== 'forgot' ? passwordField('accountPasswordInput', 'Password',
          mode === 'signup' ? 'new-password' : 'current-password')
          : '<p class="account-note">INVICTUS never sees or stores your password. If an account exists for that email, a reset link is sent.</p>'}
        ${mode === 'signup' ? `
        <div class="account-strength" aria-live="polite">
          <div class="account-strength-track"><span id="accountStrengthBar"></span></div>
          <span id="accountStrengthLabel">Password strength: enter a password (8+ characters, letter + number).</span>
        </div>
        ${passwordField('accountConfirmInput', 'Confirm password', 'new-password')}
        <label class="account-terms">
          <input type="checkbox" id="accountTermsInput" ${accountTermsAccepted ? 'checked' : ''}
            ${busy || !accountConfigured ? 'disabled' : ''} />
          <span>I accept the <button type="button" class="account-legal-link" data-account-legal="terms">Terms</button>
          and <button type="button" class="account-legal-link" data-account-legal="privacy">Privacy Policy</button>.</span>
        </label>` : ''}
        ${mode === 'login' ? `
        <label class="account-terms">
          <input type="checkbox" id="accountRememberInput" ${accountRememberMe ? 'checked' : ''}
            ${busy || !accountConfigured ? 'disabled' : ''} />
          <span>Remember me on this device</span>
        </label>` : ''}
        ${message}
        <button type="submit" class="btn-primary account-submit" id="accountSubmitBtn" ${busy ? 'disabled' : ''}>
          ${busy ? '<span class="account-spinner" aria-hidden="true"></span>' : ''}${submitLabel}${ui.status === 'not-connected' && !busy ? ' (setup needed)' : ''}
        </button>
      </form>
      ${mode === 'login'
        ? '<button type="button" class="text-link account-forgot-link" data-account-mode="forgot">Forgot password?</button>'
        : mode === 'forgot'
          ? '<button type="button" class="text-link account-forgot-link" data-account-mode="login">Back to Sign In</button>'
          : '<button type="button" class="text-link account-forgot-link" data-account-mode="login">Already have an account? Sign In</button>'}
      <button type="button" class="text-link account-forgot-link" data-account-mode="welcome">Back to Welcome</button>
      <p class="account-note">Your password is never saved on this device, in backups, or in logs. It goes only to Firebase Authentication.</p>`;

  return `
    <section class="card profile-account account-login-shell" id="section-account" tabindex="-1" aria-label="Account">
      <div class="account-split">
        <div class="account-art" aria-hidden="true">
          <svg class="account-art-svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" focusable="false">
            <defs>
              <linearGradient id="acctGradA" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#e9d5ff"/><stop offset=".45" stop-color="#a855f7"/><stop offset="1" stop-color="#4c1d95"/>
              </linearGradient>
              <linearGradient id="acctGradB" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#f0abfc"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#1e0a3c"/>
              </linearGradient>
              <radialGradient id="acctGlow" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#d946ef" stop-opacity=".55"/><stop offset="1" stop-color="#d946ef" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="400" height="560" fill="#160a2e"/>
            <circle cx="310" cy="110" r="190" fill="url(#acctGlow)"/>
            <ellipse cx="330" cy="70" rx="150" ry="95" fill="none" stroke="url(#acctGradA)" stroke-width="46" opacity=".85" transform="rotate(-24 330 70)"/>
            <ellipse cx="70" cy="330" rx="185" ry="105" fill="none" stroke="url(#acctGradB)" stroke-width="52" opacity=".9" transform="rotate(-18 70 330)"/>
            <ellipse cx="250" cy="500" rx="170" ry="90" fill="none" stroke="url(#acctGradA)" stroke-width="34" opacity=".55" transform="rotate(14 250 500)"/>
            <polygon points="40,150 210,90 260,190 90,250" fill="#7c3aed" opacity=".28"/>
            <polygon points="180,250 360,200 400,330 230,390" fill="#a855f7" opacity=".20"/>
            <path d="M-20 430 C110 360 240 470 420 390" fill="none" stroke="#e9d5ff" stroke-width="3" opacity=".5"/>
          </svg>
          <div class="account-art-brand">
            <span class="account-logo-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12Z"/><path d="M12 7 17 12 12 17 7 12Z"/></svg></span>
            <span>INVICTUS</span>
          </div>
          <p class="account-art-tagline">Think Less. Do More.</p>
          <div class="account-art-dots"><span class="is-active"></span><span></span><span></span></div>
        </div>
        <div class="account-panel">
          <div class="account-panel-top">${topSwitch}</div>
          <h2 class="account-headline">${headline}</h2>
          <p class="account-subline">${subline}</p>
          ${panelBody}
        </div>
      </div>
      ${legalModal}
    </section>`;
}

function setAccountMessage(message, isError = false) {
  accountMessage = message || '';
  accountMessageIsError = Boolean(isError);
}

// Capture only the non-secret drafts before a re-render. Password
// fields are deliberately never read here.
function captureAccountDrafts() {
  const email = document.getElementById('accountEmailInput');
  if (email) accountEmailDraft = email.value;
  const name = document.getElementById('accountNameInput');
  if (name) accountNameDraft = name.value;
  const terms = document.getElementById('accountTermsInput');
  if (terms) accountTermsAccepted = terms.checked;
  const remember = document.getElementById('accountRememberInput');
  if (remember) accountRememberMe = remember.checked;
}

async function handleAccountSubmit(event) {
  event.preventDefault();
  if (accountBusy) return;
  captureAccountDrafts();
  const mode = accountMode;
  // Read the password straight from the field for this one call only.
  // It is not copied into app state, storage, logs or messages, and
  // the re-render below clears the field.
  const password = document.getElementById('accountPasswordInput')?.value || '';
  const confirmPassword =
    document.getElementById('accountConfirmInput')?.value || '';
  const check = InvictusAuth.validateInput({
    mode,
    name: accountNameDraft,
    email: accountEmailDraft,
    password,
    confirmPassword,
    termsAccepted: accountTermsAccepted,
  });
  if (!check.ok) {
    setAccountMessage(check.errors.join(' '), true);
    renderApp();
    return;
  }
  accountEmailDraft = check.email;
  if (!accountConfigured) {
    setAccountMessage(InvictusAuth.notConnectedMessage, true);
    renderApp();
    return;
  }
  accountBusy = mode;
  setAccountMessage('');
  renderApp();
  try {
    if (mode === 'signup') {
      const result = await InvictusAuth.signUp({
        name: accountNameDraft, email: check.email, password, confirmPassword,
        termsAccepted: accountTermsAccepted,
      });
      accountUser = result.user;
      setAccountMessage(result.warning ||
        `Account created and signed in as ${result.user.email}. ` +
        (result.verificationSent
          ? 'A verification email was sent — please verify your address. '
          : '') +
        'Your local data stays on this device.',
        Boolean(result.warning));
    } else if (mode === 'forgot') {
      await InvictusAuth.resetPassword({ email: check.email });
      accountMode = 'login';
      setAccountMessage(
        `If an account exists for ${check.email}, Firebase has sent a password-reset email. Check your inbox and spam folder.`
      );
    } else {
      const result = await InvictusAuth.signIn({
        email: check.email, password, rememberMe: accountRememberMe,
      });
      accountUser = result.user;
      setAccountMessage(result.warning ||
        `Welcome back — signed in as ${result.user.email}.`,
        Boolean(result.warning));
    }
    if (mode === 'signup' || mode === 'login') {
      await switchAccountSpace(accountUser);
      // Authenticated users land on the Today dashboard.
      setAppStatus(accountMessage, accountMessageIsError);
      activeTab = 'home';
      activeSectionId = 'today';
      window.scrollTo?.(0, 0);
    }
  } catch (error) {
    setAccountMessage(InvictusAuth.errorMessage(error), true);
  } finally {
    accountBusy = '';
    renderApp();
  }
}

async function handleAccountLogout() {
  if (accountBusy || !accountUser) return;
  accountBusy = 'logout';
  setAccountMessage('');
  renderApp();
  try {
    await InvictusAuth.signOut();
    accountUser = null;
    accountConfirmLogout = false;
    accountEmailDraft = ''; accountNameDraft = '';
    appUnlocked = false; journalUnlocked = false;
    accountMode = 'welcome';
    accountTermsAccepted = false;
    activeTab = 'profile';
    activeSectionId = 'profile';
    pendingFocusId = 'section-account';
    setAccountMessage('Signed out. Your data stays saved on this device.');
  } catch (error) {
    setAccountMessage(InvictusAuth.errorMessage(error), true);
  } finally {
    accountBusy = '';
    renderApp();
  }
}

function renderProfile() {
  const profile = state.profile;
  const progress = profileSetupProgress(profile);
  const summary = profileDataSummary(state);
  const report = goalDailyReport(state, plannerTodayKey());
  const subtitle = [profileClassDivisionLabel(profile), profile.institution]
    .filter(Boolean).join(' · ') || 'Profile details not set yet';
  const selectedSubjects = profileSelectedSubjects(state);
  const detailRows = [
    ['Student ID', profile.studentId],
    ['School / college', profile.institution],
    ['Class', profile.className || profile.classDivision],
    ['Division', profile.division],
    ['Roll number', profile.rollNumber],
    ['Academic year', profile.academicYear],
    ['Education', profile.educationSystem],
    ['Grading system', profile.gradingSystem],
    ['Focus area', profile.focusArea],
    ['Profile goal', profile.profileGoal],
    ['Target', profile.targetPercentage > 0 ? `${profile.targetPercentage}%` : ''],
  ].filter(([, value]) => value);
  const completedAt = state.preferences.onboardingCompletedAt
    ? String(state.preferences.onboardingCompletedAt).slice(0, 10) : '';

  const dataRows = [
    ['Subjects', summary.subjects], ['Marks saved', summary.marks],
    ['Tasks / homework', summary.tasks], ['Timetable slots', summary.timetable],
    ['Events', summary.events], ['Goals', summary.goals],
    ['Notes', summary.notes], ['Focus sessions', summary.focusSessions],
    ['Habits', summary.habits], ['Budget entries', summary.expenses],
  ].map(([label, value]) =>
    `<div class="profile-data-item"><strong>${value}</strong><span>${label}</span></div>`
  ).join('');

  return `
    <section class="card profile-hero" aria-label="Your profile">
      <div class="profile-hero-row">
        ${profilePhotoDataUrlValid(profile.photoDataUrl)
          ? `<img class="profile-avatar profile-photo" src="${escapeHtml(profile.photoDataUrl)}" alt="Profile picture of ${escapeHtml(profile.name)}" />`
          : `<div class="profile-avatar" aria-hidden="true">${escapeHtml(profileInitials(profile.name))}</div>`}
        <div class="profile-hero-main">
          <h2 class="profile-name">${escapeHtml(profile.name)}</h2>
          <p class="muted profile-subtitle">${escapeHtml(subtitle)}</p>
          ${profile.focusArea ? `<p class="muted profile-subtitle">Focus: ${escapeHtml(profile.focusArea)}</p>` : ''}
          <div class="chip-row profile-chips">
            <span class="type-chip">Local data</span>
            <span class="type-chip chip-event">${accountUser ? `Signed in: ${escapeHtml(accountUser.email)}` : accountConfigured ? 'Account: signed out' : 'Account not connected'}</span>
            <span class="type-chip chip-class">${summary.points} XP</span>
          </div>
        </div>
        <div class="goal-ring profile-ring" style="--ring:${progress.percent}" role="img"
          aria-label="Profile setup ${progress.percent} percent complete">
          <span>${progress.percent}%</span>
        </div>
      </div>
      ${profile.bio ? `<p class="profile-bio">${escapeHtml(profile.bio)}</p>` : ''}
      ${detailRows.length ? `<div class="profile-detail-grid">${detailRows.map(([label, value]) => `
        <div class="profile-detail"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`
        : '<p class="muted profile-note">No student details saved yet — add your student ID, class, division and roll number below. INVICTUS never invents them.</p>'}
      <p class="muted profile-note">Selected subjects: ${selectedSubjects.length
        ? selectedSubjects.map((subject) => escapeHtml(subject.name)).join(', ')
        : 'none selected yet (choose from your real saved subjects below)'}.
        Goals: ${state.goals.length
          ? `${state.goals.filter((goal) => Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)).length}/${state.goals.length} reached — ${state.goals.slice(0, 3).map((goal) => escapeHtml(goal.title)).join(', ')}`
          : 'no goals saved yet'}.</p>
      <div class="chip-row">
        <label class="btn-secondary file-label" for="profilePhotoInput" tabindex="0" role="button">${profilePhotoDataUrlValid(profile.photoDataUrl) ? 'Change picture' : 'Add profile picture'}</label>
        <input class="input" id="profilePhotoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden />
        ${profilePhotoDataUrlValid(profile.photoDataUrl)
          ? '<button type="button" class="btn-secondary" id="removeProfilePhotoBtn">Remove picture</button>' : ''}
      </div>
      <p class="muted profile-note">Picture is checked (PNG/JPEG/WebP, max 2 MB), shrunk to a small thumbnail and stored only on this device (included in backup export).</p>
      <p class="muted profile-note">Profile setup ${progress.done} of ${progress.total} details saved${progress.missingLabels.length ? ` — still blank: ${escapeHtml(progress.missingLabels.join(', '))}` : ' — complete'}.</p>
      <div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${progress.percent}%"></div></div>
      <div class="chip-row">
        <button type="button" class="btn-secondary" id="replayWelcomeBtn">Replay welcome</button>
        <button type="button" class="btn-secondary" data-home-tab="goals">Daily report & goals</button>
        <button type="button" class="btn-secondary" data-open-more="true">More</button>
      </div>
      <p class="muted profile-note">${state.preferences.onboardingCompleted
        ? `Welcome setup completed${completedAt ? ` on ${escapeHtml(completedAt)}` : ''}. Replaying it never deletes your data.`
        : 'Welcome setup is not marked complete yet. Replay it whenever you like — it never deletes your data.'}</p>
    </section>

    <section class="card" aria-label="Today at a glance">
      <div class="section-head">
        <h2 class="section-title">Today at a glance</h2>
        <span class="type-chip">${report.streaks.current}d streak</span>
      </div>
      <div class="stats-grid profile-stats">
        <div class="stat-box"><p class="stat-label">Due today</p><p class="stat-value">${report.dueDone}/${report.dueTotal}</p><p class="stat-sub">${report.dueRate === null ? 'Nothing due today' : `${report.dueRate}% done`}</p></div>
        <div class="stat-box"><p class="stat-label">Overdue</p><p class="stat-value">${report.overdue}</p><p class="stat-sub">Pending past due</p></div>
        <div class="stat-box highlight"><p class="stat-label">XP</p><p class="stat-value">${report.xp}</p><p class="stat-sub">${summary.completedPomodoros} Pomodoros</p></div>
      </div>
      <p class="muted profile-note">From your real saved records today. Full daily report, badges and XP rules are in Goals.</p>
    </section>

    <section class="card" id="section-edit-profile" tabindex="-1" aria-label="Edit profile">
      <h2 class="section-title">Edit profile</h2>
      <p class="muted profile-note">Saved only on this device. Blank fields stay blank — INVICTUS does not invent your details.</p>
      <label class="planner-field">Your name
        <input class="input" id="profNameInput" maxlength="80" autocomplete="name"
          value="${escapeHtml(profile.name)}" placeholder="Your name" />
      </label>
      <div class="form-row">
        <label class="planner-field">Student ID
          <input class="input" id="profStudentIdInput" maxlength="40"
            value="${escapeHtml(profile.studentId || '')}" placeholder="Your student ID" />
        </label>
        <label class="planner-field">Roll number
          <input class="input" id="profRollInput" maxlength="20"
            value="${escapeHtml(profile.rollNumber || '')}" placeholder="Roll number" />
        </label>
      </div>
      <div class="form-row">
        <label class="planner-field">Class
          <input class="input" id="profClassNameInput" maxlength="40"
            value="${escapeHtml(profile.className || '')}" placeholder="e.g. FY B.Com" />
        </label>
        <label class="planner-field">Division
          <input class="input" id="profDivisionInput" maxlength="20"
            value="${escapeHtml(profile.division || '')}" placeholder="e.g. A" />
        </label>
        <label class="planner-field">Academic year
          <input class="input" id="profYearInput" maxlength="40"
            value="${escapeHtml(profile.academicYear)}" placeholder="e.g. 2026-27" />
        </label>
      </div>
      <label class="planner-field">College / institution
        <input class="input" id="profInstitutionInput" maxlength="120"
          value="${escapeHtml(profile.institution)}" placeholder="College or institution name" />
      </label>
      <div class="form-row">
        <label class="planner-field">Education system
          <select class="select" id="profBoardSelect">${educationOptionsHtml(profile.educationSystem)}</select>
        </label>
        <label class="planner-field">Grading system
          <input class="input" id="profGradingInput" maxlength="120"
            value="${escapeHtml(profile.gradingSystem)}" placeholder="e.g. Percentage, CGPA" />
        </label>
      </div>
      <div class="form-row">
        <label class="planner-field">Focus area
          <input class="input" id="profFocusInput" maxlength="120"
            value="${escapeHtml(profile.focusArea || '')}" placeholder="e.g. Commerce, exams" />
        </label>
        <label class="planner-field">Target percentage
          <input class="input" id="profTargetInput" type="number" min="0" max="100" step="0.1"
            inputmode="decimal" value="${profile.targetPercentage > 0 ? escapeHtml(profile.targetPercentage) : ''}"
            placeholder="Blank = not set" />
        </label>
      </div>
      <label class="planner-field">Your goal (optional)
        <input class="input" id="profGoalInput" maxlength="200"
          value="${escapeHtml(profile.profileGoal || '')}" placeholder="e.g. Score 85% this year" />
      </label>
      <fieldset class="profile-subjects-field">
        <legend>Selected subjects</legend>
        ${state.subjects.length ? state.subjects.map((subject) => `
        <label class="note-pin-row">
          <input type="checkbox" data-prof-subject="${escapeHtml(subject.id)}"
            ${selectedSubjects.some((item) => item.id === subject.id) ? 'checked' : ''} />
          ${escapeHtml(subject.name)}
        </label>`).join('')
          : '<p class="muted">No subjects saved yet. Add your real subjects in Study first, then select them here.</p>'}
      </fieldset>
      <label class="planner-field">About you (optional)
        <textarea class="textarea" id="profBioInput" maxlength="300" rows="3"
          placeholder="One or two lines about your goal">${escapeHtml(profile.bio || '')}</textarea>
      </label>
      <button type="button" class="btn-primary profile-save" id="saveProfileBtn">Save profile</button>
    </section>

    <section class="card" id="section-settings" tabindex="-1" aria-label="Settings">
      <h2 class="section-title">Settings</h2>

      <h3 class="menu-more-title">Account & profile</h3>
      <div class="profile-setting-row">
        <div><strong>Account</strong><span>${accountUser ? `Signed in as ${escapeHtml(accountUser.email)}` : accountConfigured ? 'Signed out' : 'Not connected — Firebase setup needed (see Account below)'}</span></div>
        <span class="chip-row"><button type="button" class="btn-secondary" data-scroll-to="section-account">Open account</button>${accountUser ? '<button type="button" class="btn-secondary" id="settingsLogoutBtn">Logout</button>' : ''}</span>
      </div>
      <div class="profile-setting-row">
        <div><strong>Profile</strong><span>${escapeHtml(profile.name)}${profile.studentId ? ` · ID ${escapeHtml(profile.studentId)}` : ''} — name, picture, class, subjects and goals</span></div>
        <button type="button" class="btn-secondary" data-scroll-to="section-edit-profile">Edit profile</button>
      </div>

      <h3 class="menu-more-title">Appearance</h3>
      <div class="profile-setting-row">
        <div><strong>Theme</strong><span>${state.preferences.darkMode ? 'Dark purple (on)' : 'Light (on)'}</span></div>
        <button type="button" class="btn-secondary" id="themeToggleBtn">Switch to ${state.preferences.darkMode ? 'light' : 'dark'}</button>
      </div>
      <p class="muted profile-note">Purple accent: <strong>${escapeHtml(settingsAccentById(state.preferences.accent).label)}</strong></p>
      <div class="chip-row accent-row" role="group" aria-label="Purple accent colour">
        ${SETTINGS_ACCENTS.map((accent) => `
        <button type="button" class="accent-swatch ${settingsNormalizeAccent(state.preferences.accent) === accent.id ? 'is-current' : ''}"
          data-accent="${accent.id}" aria-pressed="${settingsNormalizeAccent(state.preferences.accent) === accent.id}"
          aria-label="Accent ${escapeHtml(accent.label)}">
          <span style="background:${accent.color}" aria-hidden="true"></span>${escapeHtml(accent.label)}
        </button>`).join('')}
      </div>

      <h3 class="menu-more-title">Notifications</h3>
      ${toggleRowHtml('In-app reminders', state.preferences.remindersEnabled
        ? 'On — categories below show in Notifications'
        : 'Off — category choices are saved but reminders are paused',
        state.preferences.remindersEnabled, 'id="remindersToggleBtn"')}
      ${NOTIFICATION_CATEGORIES.map(({ id, label }) =>
        toggleRowHtml(label, notificationPrefsNormalize(state.preferences.notificationPrefs)[id]
          ? 'Shown in Notifications' : 'Hidden in Notifications',
          notificationPrefsNormalize(state.preferences.notificationPrefs)[id],
          `data-notif-pref="${id}"`)).join('')}
      <p class="muted profile-note">Background push notifications are not switched on yet, so INVICTUS will not claim to push reminders to your phone. Reminders appear inside the app from your real records.</p>
      <button type="button" class="btn-secondary" data-home-tab="notifications">Open Notifications</button>

      <h3 class="menu-more-title">Academic year</h3>
      <div class="form-row">
        <label class="planner-field">Current academic year
          <input class="input" id="settingsYearInput" maxlength="40" placeholder="e.g. 2026-27"
            value="${escapeHtml(profile.academicYear)}" /></label>
        <button type="button" class="btn-secondary" id="saveSettingsYearBtn">Save year</button>
      </div>
      <h3 class="menu-more-title">Real AI backend (secure setup)</h3>
      <p class="muted profile-note">Cloud AI is not connected. It needs your own backend holding the API key in a secret manager — never a key in this app. Saving the backend HTTPS URL here only records it for the wiring step with Muse.</p>
      <div class="form-row">
        <label class="planner-field">Backend HTTPS URL (optional)
          <input class="input" id="aiBackendUrlInput" type="url" maxlength="300" placeholder="https://your-backend.example.com"
            value="${escapeHtml(state.preferences.aiBackendUrl || '')}" /></label>
        <button type="button" class="btn-secondary" id="saveAiBackendBtn">Save URL</button>
      </div>
      <h3 class="menu-more-title">Language</h3>
      <label class="planner-field">Preferred language
        <select class="select" id="languageSelect">
          ${SETTINGS_LANGUAGES.map((language) => `
          <option value="${language.id}" ${settingsNormalizeLanguage(state.preferences.language) === language.id ? 'selected' : ''}>${escapeHtml(language.label)}</option>`).join('')}
        </select>
      </label>
      <p class="muted profile-note">${escapeHtml(SETTINGS_LANGUAGE_NOTE)}</p>

      <h3 class="menu-more-title">Grading system</h3>
      <div class="profile-setting-row">
        <div><strong>Your grading rule</strong><span>${parseGradingBands(state.preferences.gradingBands || '').bands.length
          ? `${parseGradingBands(state.preferences.gradingBands || '').bands.length} band(s) saved by you — grades/GPA use only your rule`
          : 'Not set — only plain percentages are shown, no grade is invented'}</span></div>
        <button type="button" class="btn-secondary" data-open-grading="1">Open grading</button>
      </div>

      <h3 class="menu-more-title">Backup & export</h3>
      <div class="profile-setting-row">
        <div><strong>Local backup</strong><span>One JSON file with all data, profile picture and AI history. Import previews first and saves a rollback copy.</span></div>
        <button type="button" class="btn-secondary" data-scroll-to="section-backup">Backup options</button>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" data-export-backup="1">Export backup</button>
        <button type="button" class="btn-secondary" data-home-tab="backup-sync">Backup & Sync</button>
      </div>

      <h3 class="menu-more-title">Privacy</h3>
      <p class="muted profile-note">Data lives in IndexedDB on this device. AI tools are local generators; shared categories: ${escapeHtml(AI_SHARE_KEYS.filter((key) => aiShareNormalize(state.preferences.aiShare)[key]).map((key) => AI_SHARE_LABELS[key]).join(', ') || 'none')}. AI history: ${aiHistoryNormalize(state.preferences.aiHistory).length} saved message(s).</p>
      <div class="chip-row">
        <button type="button" class="btn-secondary" data-home-tab="notes">AI privacy toggles</button>
        ${aiHistoryNormalize(state.preferences.aiHistory).length
          ? '<button type="button" class="btn-secondary" data-ai-history-clear="1">Clear AI history</button>' : ''}
      </div>

      <h3 class="menu-more-title">Security</h3>
      <p class="muted profile-note">Your account password is never saved on this phone or in backups. ${accountUser ? 'Sign out from the Account section below.' : accountConfigured ? 'Sign in from the Account section below.' : 'Accounts switch on only after Firebase is connected with your config — never send your password.'} Do not clear Safari site data without exporting a backup first.</p>
      <div class="chip-row">
        <button type="button" class="btn-secondary" data-scroll-to="section-account">Account security</button>
        <button type="button" class="btn-secondary" data-scroll-to="section-backup">Reset / restore</button>
      </div>
      <h3 class="menu-more-title">App lock & journal lock</h3>
      <p class="muted profile-note">${state.preferences.appLock
        ? 'App lock is ON. INVICTUS asks for your PIN when it opens. Only a salted hash is saved — never the PIN itself. This locks the screen; it does not encrypt IndexedDB, and there is no PIN recovery, so keep backups.'
        : 'Optional 4–8 digit PIN lock for this device. Only a salted hash is saved — never the PIN. It locks the screen (not IndexedDB encryption) and cannot be recovered if forgotten.'}</p>
      <div class="form-grid">
        <label>${state.preferences.appLock ? 'Current PIN' : 'New PIN (4–8 digits)'}<input class="input" id="lockSetPinInput" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>
        ${state.preferences.appLock ? '<label>New PIN (to change)<input class="input" id="lockNewPinInput" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>' : ''}
      </div>
      <div class="chip-row">
        ${state.preferences.appLock
          ? '<button type="button" class="btn-primary" id="changeLockPinBtn">Change PIN</button><button type="button" class="btn-secondary" id="removeLockPinBtn">Remove app lock</button><button type="button" class="btn-secondary" id="lockNowBtn">Lock now</button>'
          : '<button type="button" class="btn-primary" id="setLockPinBtn">Set app lock PIN</button>'}
      </div>
      ${toggleRowHtml('Journal lock', state.preferences.appLock
        ? (state.preferences.journalLockEnabled ? 'On — journal needs PIN each session' : 'Off — journal opens without PIN')
        : 'Set an app lock PIN first, then journal lock can use it',
        Boolean(state.preferences.journalLockEnabled && state.preferences.appLock),
        'id="journalLockToggleBtn"')}
      <h3 class="menu-more-title">Offline, update & backup status</h3>
      <p class="muted profile-note">${escapeHtml(extrasOnlineLabel(onlineNow))}. ${escapeHtml(extrasBackupStatus(state, plannerTodayKey()).label)} — ${escapeHtml(extrasBackupStatus(state, plannerTodayKey()).detail)}${updateAvailable ? ' A new version is ready: close and reopen INVICTUS to update.' : ''}</p>

      <h3 class="menu-more-title">Install app (iPhone & Android)</h3>
      <div class="profile-setting-row">
        <div><strong>${invictusIsStandalone() || installOutcome === 'installed' ? 'INVICTUS is installed on this device' : `Install on ${escapeHtml(invictusPlatformLabel())}`}</strong>
        <span>${invictusIsStandalone() || installOutcome === 'installed'
          ? 'You are using the installed home-screen app. Data stays on this device and works offline.'
          : deferredInstallPrompt
            ? 'Chrome is ready to install INVICTUS as a home-screen app (not a Play Store app).'
            : 'iPhone Safari: Share → Add to Home Screen. Android Chrome: menu ⋮ → Install app / Add to Home screen. This is a home-screen web app, not an App Store / Play Store app.'}</span></div>
        ${deferredInstallPrompt && !invictusIsStandalone()
          ? '<button type="button" class="btn-primary" id="installAppBtn">Install INVICTUS</button>' : ''}
      </div>
      <h3 class="menu-more-title">Help & about</h3>
      <div class="profile-setting-row">
        <div><strong>Help & Support</strong><span>Install, daily use, backup, offline, accounts and troubleshooting</span></div>
        <button type="button" class="btn-secondary" data-home-tab="help-support">Open help</button>
      </div>
      <p class="muted profile-note"><strong>About INVICTUS (${escapeHtml(typeof INVICTUS_VERSION !== 'undefined' ? INVICTUS_VERSION : '')}):</strong> your personal life-management app — premium black/purple, local-first and offline-capable, built for your academics and daily life. AI is local-only until a provider is connected with your approval. ${state.preferences.onboardingCompleted ? 'Welcome setup completed.' : 'Welcome setup not marked complete.'}</p>
      <div class="chip-row">
        <button type="button" class="btn-secondary" id="replayWelcomeBtn2">Replay welcome</button>
        <button type="button" class="btn-secondary" data-open-more="true">More options</button>
      </div>
      <div class="profile-setting-row">
        <div><strong>Offline mode</strong><span>Saved data is in IndexedDB on this device and the app shell is cached for offline use after it has loaded once.</span></div>
        <span class="type-chip chip-class">On device</span>
      </div>
    </section>

    <section class="card" id="section-backup" tabindex="-1" aria-label="Your data and backup">
      <h2 class="section-title">Your data on this device</h2>
      <div class="profile-data-grid">${dataRows}</div>
      <p class="muted profile-note">Export a JSON backup before changing phones or resetting. Import shows a preview and asks for confirmation before replacing data, and a rollback copy is saved first.</p>
      <div class="chip-row">
        <button type="button" class="btn-primary" data-export-backup="1">Export backup</button>
        <label class="btn-secondary file-label" for="importJsonInput" tabindex="0" role="button">Import backup</label>
        <input class="input" id="importJsonInput" type="file" accept="application/json,.json" hidden />
        <button type="button" class="btn-secondary" id="restoreRollbackBtn">Restore rollback</button>
        <button type="button" class="btn-secondary profile-danger" id="resetDbBtn">Reset data</button>
      </div>
    </section>

    ${renderAccountCard()}
  `;
}

function todayDateString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function countsSummary(counts) {
  if (!counts) return 'No records';
  return Object.entries(counts)
    .map(([store, count]) => `${store}: ${count}`)
    .join(', ');
}

// After a confirmed reset / import / rollback that lands on a clean
// setup, the welcome flow returns. Ordinary edits never trigger it.
function maybeReopenOnboarding() {
  if (state && shouldShowOnboarding(state)) {
    openOnboarding(0);
    renderApp();
  }
}

async function handleImportFile(file) {
  try {
    const data = await readImportJsonFile(file);
    const preview = previewImportJson(data);
    if (!preview.ok) {
      setAppStatus(
        `Import rejected. Existing data was not changed. ${preview.errors.join(' ')}`,
        true
      );
      renderApp();
      return;
    }
    // Step 27: verify checksum/counts when present and disclose whose
    // backup this is (profile, backend URL, AI sharing) before replacing.
    const integrity = await InvictusDB.verifyImportIntegrity(data);
    if (!integrity.ok) {
      setAppStatus(
        `Import rejected. Existing data was not changed. ${integrity.errors.join(' ')}`,
        true
      );
      renderApp();
      return;
    }
    const summary = preview.summary || {};
    const summaryText = [
      summary.profileName ? `Profile: ${summary.profileName}` : '',
      summary.studentId ? `Student ID: ${summary.studentId}` : '',
      summary.exportedAt ? `Exported: ${summary.exportedAt}` : '',
      summary.aiBackendUrl ? `AI backend URL in backup: ${summary.aiBackendUrl}` : '',
      summary.aiShare ? `AI sharing in backup: ${summary.aiShare}` : '',
      integrity.present ? 'Checksum verified.' : 'No checksum in this file.',
    ].filter(Boolean).join('\n');
    const warningText = preview.warnings.length
      ? `\n\nWarnings:\n${preview.warnings.join('\n')}`
      : '';
    const confirmed = window.confirm(
      `Import this ${preview.format} backup?\n\n${countsSummary(preview.counts)}` +
      `${summaryText ? `\n\n${summaryText}` : ''}${warningText}\n\n` +
      'Current data will be replaced only after a rollback copy is saved. ' +
      'Backups contain personal data in plain text — only import a file you trust.'
    );
    if (!confirmed) {
      setAppStatus('Import cancelled. Existing data was not changed.');
      renderApp();
      return;
    }
    await performDbOperation(
      () => importBackupJson(data, { confirmed: true }),
      'Import complete. A rollback copy of the previous data is available.'
    );
    maybeReopenOnboarding();
  } catch (error) {
    setAppStatus(`Import failed. Existing data was not changed. ${error.message}`, true);
    renderApp();
  }
}


// Step 15 — original line icons for the Main sections grid and the
// 5-item bottom bar. Drawn as inline SVG, no copied assets.
function menuIcon(id) {
  const paths = {
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    subjects: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
    marksheets: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/>',
    timetable: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    attendance: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0M9 14l2 2 4-4"/>',
    homework: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 13h6M9 17h4"/>',
    exams: '<path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/><circle cx="16" cy="16" r="3"/><path d="M16 14.5V16l1 1"/>',
    goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    analytics: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    planner: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    notes: '<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    life: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    study: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
    ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    progress: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    notifications: '<path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    'tasks-deadlines': '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5l1 1 2-2M4 11l1 1 2-2M4 17l1 1 2-2"/>',
    'target-calculator': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    achievements: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4l1 4H9z"/>',
    'backup-sync': '<path d="M7 18a4 4 0 1 1 .6-7.96A5.5 5.5 0 0 1 18.3 12 3.5 3.5 0 0 1 17.5 18z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    'help-support': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14M12 17.5h.01"/>',
    wellness: '<path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.2 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21z"/>',
    inbox: '<path d="M4 5h16v11h-5l-2 3h-2l-2-3H4z"/><path d="M4 13h5l2 2h2l2-2h5"/>',
    tools: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',
    saved: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    'recycle-bin': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  };
  return `<svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id] || paths.home}</svg>`;
}

// Step 19: sidebar + Menu sheet share this row renderer and the
// NAV_PRIMARY / NAV_MORE model, so labels, order and the current
// highlight can never drift apart.
function navRowHtml(section) {
  const current = section.id === activeSectionId;
  return `
    <button type="button" class="nav-row ${current ? 'is-current' : ''}"
      data-menu-section="${escapeHtml(section.id)}"
      ${current ? 'aria-current="page"' : ''}>
      <span class="nav-row-icon">${menuIcon(section.icon || section.id)}</span>
      <span class="nav-row-main"><strong>${escapeHtml(section.label)}</strong>
        <small>${escapeHtml(section.caption || '')}</small></span>
    </button>`;
}

function renderSidebar() {
  const el = document.getElementById('sidebarNav');
  if (!el) return;
  el.innerHTML = `
    <div class="sidebar-brand">
      <div class="brand-badge" aria-hidden="true">IN</div>
      <div><strong>INVICTUS</strong><small>Personal Life Management</small></div>
    </div>
    <nav class="sidebar-nav" aria-label="Main">
      ${NAV_PRIMARY.map(navRowHtml).join('')}
    </nav>
    <p class="sidebar-group-label">More</p>
    <nav class="sidebar-nav" aria-label="More">
      ${NAV_MORE.map(navRowHtml).join('')}
    </nav>`;
}

function renderMenuSheet() {
  if (!menuOpen) return '';
  return `
  <div class="menu-backdrop" id="menuBackdrop">
    <section class="menu-sheet" role="dialog" aria-modal="true" aria-labelledby="menuSheetTitle">
      <div class="section-head">
        <h2 class="section-title menu-sheet-title" id="menuSheetTitle">Menu</h2>
        <button type="button" class="icon-btn" id="menuCloseBtn" aria-label="Close menu">Close</button>
      </div>
      <nav class="menu-nav" aria-label="Main">${NAV_PRIMARY.map(navRowHtml).join('')}</nav>
      <h3 class="menu-more-title">More</h3>
      <nav class="menu-nav" aria-label="More">${NAV_MORE.map(navRowHtml).join('')}</nav>
      <p class="muted menu-sheet-note">Every item opens your real saved data. Nothing here is sample content.</p>
    </section>
  </div>`;
}

function openMenuSection(section) {
  if (!section || !state) return;
  menuOpen = false;
  onboardingOpen = false;
  stopVoiceInput();
  if (section.plannerFilter) plannerFilter = section.plannerFilter;
  // Step 27: calendar deep links must open Month view, where the
  // section-calendar target actually exists.
  if (section.focusId === 'section-calendar') plannerView = 'month';
  activeSectionId = section.id;
  activeTab = section.tab;
  pendingFocusId = section.focusId || '';
  state = extrasRecordRecent(state, section);
  commit(state, '', { skipRender: true });
  renderApp();
}

function renderExams() {
  const todayKey = plannerTodayKey();
  const exams = menuUpcomingExams(state, todayKey);
  if (!examDraft.date) examDraft.date = todayKey;
  return `
    <section class="card exams-hero" aria-label="Upcoming exams">
      <h2 class="section-title">Exams</h2>
      <p class="muted">Upcoming exams from your real saved events and tasks. Past marks stay in Marksheets — they are results, not upcoming exams.</p>
      ${exams.length ? exams.map((exam) => `
        <div class="row-item exam-row">
          <div><strong>${escapeHtml(exam.title)}</strong>
            <div class="muted">${escapeHtml([exam.subject, exam.source].filter(Boolean).join(' · '))}</div></div>
          <span class="type-chip chip-event">${escapeHtml(exam.dateKey ? plannerFormatDate(exam.dateKey) : `Saved date: ${exam.savedDateText || 'none'}`)}${exam.timeLabel ? ` · ${escapeHtml(exam.timeLabel)}` : ''}</span>
        </div>`).join('')
        : emptyStateHtml('No upcoming exams yet', 'Add your first real exam below and it will also appear in Planner and Calendar.')}
    </section>
    <section class="card" aria-label="Add exam">
      <h2 class="section-title">Add exam</h2>
      <div class="form-row">
        <input class="input" id="examTitleInput" placeholder="Exam name (e.g. Unit Test 2)" value="${escapeHtml(examDraft.title)}" aria-label="Exam name" />
      </div>
      <div class="form-row">
        ${subjectPickerHtml('examSubjectSelect', examDraft.subjectName || subjectNameForId(examDraft.subjectId))}
        <input class="input" id="examDateInput2" type="date" value="${escapeHtml(examDraft.date)}" aria-label="Exam date" />
        <input class="input" id="examTimeInput" type="time" value="${escapeHtml(examDraft.time)}" aria-label="Exam time" />
      </div>
      <button type="button" class="btn-primary" id="addExamBtn">Save exam</button>
      <p class="muted">Saved as a real Exam event on this device. No fake dates are added.</p>
    </section>`;
}

function renderReports() {
  const todayKey = plannerTodayKey();
  const report = menuBuildReport(state, todayKey);
  return `
    <section class="card report-card" aria-label="Your report">
      <div class="section-head">
        <h2 class="section-title">Reports</h2>
        <span class="muted">${escapeHtml(plannerFormatDate(todayKey))}</span>
      </div>
      <p class="muted">Built only from your real saved marks, attendance, homework and goals. Plain percentages only — no college grading rule is assumed.</p>
      <div class="stats-grid profile-stats">
        <div class="stat-box"><p class="stat-label">Overall average</p><p class="stat-value">${report.overallPct === null ? '—' : `${report.overallPct}%`}</p><p class="stat-sub">${report.overallPct === null ? 'No marks yet' : 'From saved marks'}</p></div>
        <div class="stat-box"><p class="stat-label">Attendance</p><p class="stat-value">${report.attendance.total ? `${report.attendance.pct}%` : '—'}</p><p class="stat-sub">${report.attendance.total ? `${report.attendance.attended}/${report.attendance.total} classes` : 'No classes yet'}</p></div>
        <div class="stat-box highlight"><p class="stat-label">Homework</p><p class="stat-value">${report.homeworkDone}/${report.homeworkTotal}</p><p class="stat-sub">Done</p></div>
      </div>
      <p class="muted">Goals reached: <strong>${report.goalsDone}/${report.goalsTotal}</strong> · Upcoming exams: <strong>${report.upcomingExams}</strong>${report.strongest ? ` · Strongest: <strong>${escapeHtml(report.strongest.name)} ${report.strongest.averagePct}%</strong>` : ''}${report.weakest && report.weakest.id !== report.strongest?.id ? ` · Needs attention: <strong>${escapeHtml(report.weakest.name)} ${report.weakest.averagePct}%</strong>` : ''}</p>
      ${report.subjects.length ? report.subjects.map((row) => `
        <div class="row-item">
          <div><strong>${escapeHtml(row.name)}</strong>
            <div class="muted">${row.marksCount ? `${row.scored}/${row.max} · ${row.marksCount} mark${row.marksCount === 1 ? '' : 's'}` : 'No marks yet'}${row.attendancePct === null ? '' : ` · attendance ${row.attendancePct}%`}${row.syllabusPct === null ? '' : ` · syllabus ${row.syllabusPct}%`}</div></div>
          <strong>${row.averagePct === null ? '—' : `${row.averagePct}%`}</strong>
        </div>`).join('')
        : emptyStateHtml('No subjects yet', 'Add a subject in Study, then your real report will build itself here.')}
      <div class="chip-row report-actions">
        <button type="button" class="btn-primary" id="downloadReportBtn">Download report</button>
        <button type="button" class="btn-secondary" id="printReportBtn">Print / Save PDF</button>
        <button type="button" class="btn-secondary" id="shareReportBtn">Share report</button>
        <button type="button" class="btn-secondary" id="exportBackupReportBtn">Export backup</button>
      </div>
    </section>`;
}

// Step 16 — More screen and its real sub-screens. The list follows
// HARI's photo (dark rows, line icons); every subtitle is a real
// count/state and every row opens a working screen.
function moreSubtitle(id) {
  const todayKey = plannerTodayKey();
  if (id === 'notifications') {
    const unread = moreUnreadCount(state);
    const due = state.preferences.remindersEnabled
      ? moreNotificationFeed(state, todayKey).length : 0;
    return state.preferences.remindersEnabled
      ? `${unread} unread · ${due} reminder${due === 1 ? '' : 's'} in app`
      : `${unread} unread · reminders off`;
  }
  if (id === 'tasks-deadlines') {
    const sum = moreTaskDeadlineSummary(state, todayKey);
    return sum.total
      ? `${sum.pending} pending · ${sum.overdue} overdue · ${sum.dueToday} due today`
      : 'No tasks saved yet';
  }
  if (id === 'target-calculator') {
    return state.profile.targetPercentage > 0
      ? `Your saved target: ${state.profile.targetPercentage}%`
      : 'Work out marks needed for your target';
  }
  if (id === 'achievements') {
    const badges = goalBadges(state, todayKey);
    const unlocked = badges.filter((badge) => badge.unlocked).length;
    return `${unlocked}/${badges.length} badges · ${state.points || 0} XP · ${goalStreaks(state, todayKey).current}d streak`;
  }
  if (id === 'backup-sync') {
    return moreSyncStatus(accountConfigured, accountUser).label;
  }
  if (id === 'settings') {
    return `${state.preferences.darkMode ? 'Dark' : 'Light'} · ${settingsAccentById(state.preferences.accent).label} accent · reminders ${state.preferences.remindersEnabled ? 'on' : 'off'}`;
  }
  if (id === 'wellness') {
    const sum = extrasWellnessSummary(state, todayKey);
    return sum.today ? 'Logged today · sleep, mood, water, exercise'
      : 'Sleep, mood, water and exercise logs';
  }
  if (id === 'inbox') {
    const n = extrasInboxItems(state).length;
    return n ? `${n} item${n === 1 ? '' : 's'} to sort` : 'Quick capture, sort later';
  }
  if (id === 'invictus-ai') return 'Assistant, tutor and notes — local, private';
  if (id === 'ai-study') return 'Notes, flashcards, quiz, tutor, simulations';
  if (id === 'global-edu') { const p = eduProfile(state); return p ? `${p.countryName} · ${p.boardAbbreviation || p.boardName} · ${p.subjects.length}/6 subjects` : 'Country, board, class and your 6 subjects'; }
  if (id === 'progress') return 'Analytics from your real records';
  if (id === 'profile') return 'You, account and settings';
  if (id === 'recycle-bin') {
    const n = extrasRecycleItems(state).length;
    return n ? `${n} deleted item${n === 1 ? '' : 's'} you can restore` : 'Restore deleted items';
  }
  if (id === 'tools') return 'Calculators, countdown, converter, stopwatch';
  if (id === 'master') return 'Routines, wishlist, vault, matrix, health';
  if (['routines','wishlist','vault','priority-matrix','data-health','yearly-calendar','activity','archive','debt','clock','meditation','diagnostics'].includes(id))
    return 'Open in Master Centre';
  if (id === 'search') return 'Search everything you saved';
  if (id === 'saved') {
    const n = extrasSavedItems(state).length;
    return n ? `${n} pinned or starred` : 'Pinned notes and starred tasks';
  }
  return 'Install, backup, offline and troubleshooting';
}

function appStatusCardHtml() {
  const backup = extrasBackupStatus(state, plannerTodayKey());
  return `<section class="card" aria-label="App status">
    <div class="section-head"><h3 class="menu-more-title">App status</h3>
      <span class="type-chip ${onlineNow ? 'chip-class' : 'chip-event'}">${escapeHtml(extrasOnlineLabel(onlineNow))}</span></div>
    <p class="muted">${escapeHtml(backup.label)} — ${escapeHtml(backup.detail)}</p>
    ${updateAvailable ? '<p class="muted">A new INVICTUS version is ready. Close and reopen INVICTUS to update — your data stays saved.</p>' : '<p class="muted">Offline shell is cached after first load; saved data lives in IndexedDB on this device.</p>'}
    <div class="chip-row">
      <button type="button" class="btn-secondary" data-export-backup="1">Export backup</button>
      <button type="button" class="btn-secondary" data-home-tab="backup-sync">Backup & Sync</button>
    </div>
  </section>`;
}
function renderMore() {
  const favourites = extrasFavouriteSections(state)
    .map((id) => menuSectionById(id)).filter(Boolean);
  const recent = extrasRecentSections(state)
    .map((entry) => ({ entry, section: menuSectionById(entry.id) }))
    .filter((row) => row.section);
  const sectionChips = (rows, kind) => rows.length ? `<div class="chip-row">${rows.map((row) => {
    const section = row.section || row;
    return `<button type="button" class="chip-btn" data-menu-section="${escapeHtml(section.id)}">${kind === 'fav' ? '★ ' : ''}${escapeHtml(section.label)}</button>`;
  }).join('')}</div>` : '';
  return `
    ${appStatusCardHtml()}
    ${favourites.length ? `<section class="card" aria-label="Favourite sections"><h3 class="menu-more-title">★ Favourite sections</h3>${sectionChips(favourites, 'fav')}</section>` : ''}
    ${recent.length ? `<section class="card" aria-label="Recently viewed"><h3 class="menu-more-title">Recently viewed</h3>${sectionChips(recent, 'recent')}</section>` : ''}
    <section class="card more-card" aria-label="More">
      <h2 class="section-title more-title">More</h2>
      <p class="muted">Tap ☆ on any row to favourite it. Favourites and recently viewed are saved on this phone only.</p>
      <nav class="more-list" aria-label="More options">
        ${MORE_ITEMS.map((item) => `
        <button type="button" class="more-row" data-more-item="${escapeHtml(item.id)}">
          <span class="more-row-icon">${menuIcon(item.id)}</span>
          <span class="more-row-main"><strong>${escapeHtml(item.label)}</strong>
            <small>${escapeHtml(moreSubtitle(item.id))}</small></span>
          <span class="more-chevron" aria-hidden="true">›</span>
        </button>
        <button type="button" class="chip-btn fav-btn" data-favourite-section="${escapeHtml(item.id)}"
          aria-pressed="${extrasFavouriteSections(state).includes(item.id)}"
          aria-label="${extrasFavouriteSections(state).includes(item.id) ? 'Remove' : 'Add'} ${escapeHtml(item.label)} ${extrasFavouriteSections(state).includes(item.id) ? 'from' : 'to'} favourites">${extrasFavouriteSections(state).includes(item.id) ? '★' : '☆'}</button>`).join('')}
      </nav>
      <p class="muted menu-sheet-note">Everything here uses your real saved data on this phone. No sample content.</p>
    </section>`;
}

function openMoreItem(item) {
  if (!item || !state) return;
  menuOpen = false;
  onboardingOpen = false;
  stopVoiceInput();
  // Step 22: deep-linked More items highlight their real section.
  activeSectionId = { 'target-calculator': 'academics',
    achievements: 'goals' }[item.id] || item.id;
  activeTab = item.tab;
  pendingFocusId = item.focusId || '';
  state = extrasRecordRecent(state, { id: activeSectionId, label: item.label, tab: item.tab, focusId: item.focusId || '' });
  commit(state, '', { skipRender: true });
  renderApp();
}

function renderMoreBack(title) {
  return `<div class="section-head more-back-head">
    <h2 class="section-title">${escapeHtml(title)}</h2>
    <button type="button" class="btn-secondary" data-open-more="true">‹ More</button>
  </div>`;
}

function renderNotifications() {
  const todayKey = plannerTodayKey();
  const saved = moreSavedNotifications(state);
  const unread = moreUnreadCount(state);
  const feed = state.preferences.remindersEnabled
    ? moreNotificationFeed(state, todayKey) : [];
  const prefs = notificationPrefsNormalize(state.preferences.notificationPrefs);
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const permission = supported ? window.Notification.permission : '';
  const categoryLabel = (id) =>
    NOTIFICATION_CATEGORIES.find((item) => item.id === id)?.label || id;
  return `
    <section class="card" aria-label="Notifications">
      ${renderMoreBack('Notifications')}
      <p class="muted">${escapeHtml(morePermissionLabel(supported, permission))}</p>
      <p class="muted">Honest limit: background push is not switched on yet (it needs a push service + your permission). These reminders are computed inside INVICTUS from your real records when you open the app — nothing is sent to your phone in the background.</p>
      ${supported && permission === 'default'
        ? '<button type="button" class="btn-secondary" id="requestNotifPermissionBtn">Ask browser notification permission</button>' : ''}
      ${toggleRowHtml('In-app reminders', state.preferences.remindersEnabled
        ? 'On — categories below are shown'
        : 'Off — turn on to see exam/homework/deadline/timetable/study/attendance/AI reminders',
        state.preferences.remindersEnabled, 'id="remindersToggleBtn"')}
      <h3 class="menu-more-title">Reminder categories</h3>
      ${NOTIFICATION_CATEGORIES.map(({ id, label }) =>
        toggleRowHtml(label, prefs[id] ? 'Shown below' : 'Hidden below',
          prefs[id], `data-notif-pref="${id}"`)).join('')}
      <h3 class="menu-more-title">Reminders from your real records (${feed.length})</h3>
      ${!state.preferences.remindersEnabled
        ? emptyStateHtml('Reminders are off', 'Turn on In-app reminders above and reminders from your real exams, homework, deadlines, timetable, study, attendance and local AI recommendations will appear here.')
        : feed.length ? feed.map((item) => `
        <div class="row-item ${item.overdue ? 'more-unread' : ''}">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(categoryLabel(item.category))} · ${escapeHtml(item.detail)}</div>
          </div>
          <button type="button" class="chip-btn" data-notif-open="${escapeHtml(item.id)}">${escapeHtml(item.actionLabel || 'Open')}</button>
        </div>`).join('')
        : emptyStateHtml('All clear', 'Nothing needs attention in the switched-on categories. New reminders appear here from your real records — exams within 14 days, work due within 3 days, today/tomorrow classes, study and attendance checks.')}
      <div class="section-head">
        <h3 class="menu-more-title">Saved notifications</h3>
        <span class="chip-row">
          ${unread ? '<button type="button" class="btn-secondary" id="markAllReadBtn">Mark all read</button>' : ''}
          ${saved.length ? '<button type="button" class="btn-secondary" id="clearSavedNotifBtn">Clear saved</button>' : ''}
        </span>
      </div>
      ${saved.length ? saved.map((note) => `
        <div class="row-item ${note.read ? '' : 'more-unread'}">
          <span>${escapeHtml(note.text)}</span>
          <span class="chip-row">
            <span class="type-chip">${note.read ? 'Read' : 'Unread'}</span>
            ${note.read ? '' : `<button type="button" class="chip-btn" data-mark-read="${escapeHtml(note.id)}">Mark read</button>`}
          </span>
        </div>`).join('')
        : '<p class="muted">No saved notifications yet.</p>'}
    </section>`;
}

function renderTasksDeadlines() {
  const todayKey = plannerTodayKey();
  const items = moreTaskDeadlineItems(state, todayKey);
  const sum = moreTaskDeadlineSummary(state, todayKey);
  return `
    <section class="card" aria-label="Tasks and deadlines">
      ${renderMoreBack('Tasks & Deadlines')}
      <p class="muted">${sum.total
        ? `${sum.pending} pending · ${sum.overdue} overdue · ${sum.dueToday} due today · ${sum.done} done · ${sum.deadlines} deadline${sum.deadlines === 1 ? '' : 's'} in total.`
        : 'No tasks, homework or deadlines saved yet.'}</p>
      ${items.length ? items.map((item) => `
        <div class="row-item planner-unified-row ${item.done ? 'is-done' : ''}">
          <div class="planner-unified-main">
            <strong>${escapeHtml(item.title)}</strong>
            <div class="muted">${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)} · ${escapeHtml(item.dueLabel)}${item.subtaskTotal ? ` · ${item.subtaskDone}/${item.subtaskTotal} subtasks` : ''}</div>
          </div>
          ${renderPlannerItemButtons(item)}
        </div>`).join('')
        : '<p class="muted">Add your first real task in Planner with + Add, and it will appear here with its real due date.</p>'}
      <div class="chip-row">
        <button type="button" class="btn-primary" data-home-tab="planner">Open Planner to add</button>
      </div>
    </section>`;
}

function renderBackupSync() {
  const summary = profileDataSummary(state);
  const sync = moreSyncStatus(accountConfigured, accountUser);
  const dataRows = [
    ['Subjects', summary.subjects], ['Marks saved', summary.marks],
    ['Tasks / homework', summary.tasks], ['Timetable slots', summary.timetable],
    ['Events', summary.events], ['Goals', summary.goals],
    ['Notes', summary.notes], ['Focus sessions', summary.focusSessions],
    ['Habits', summary.habits], ['Budget entries', summary.expenses],
  ].map(([label, value]) =>
    `<div class="profile-data-item"><strong>${value}</strong><span>${label}</span></div>`
  ).join('');
  return `
    <section class="card" aria-label="Backup and sync">
      ${renderMoreBack('Backup & Sync')}
      <div class="profile-setting-row">
        <div><strong>${escapeHtml(sync.label)}</strong><span>${escapeHtml(sync.detail)}</span></div>
        <span class="type-chip ${sync.connected ? 'chip-class' : 'chip-event'}">${sync.connected ? 'Signed in' : 'Local only'}</span>
      </div>
      <h3 class="menu-more-title">Your data on this device</h3>
      <div class="profile-data-grid">${dataRows}</div>
      <p class="muted profile-note">Export a JSON backup before changing phones or resetting. Import shows a preview and asks for confirmation before replacing data, and a rollback copy is saved first. Your password is never included in a backup.</p>
      <div class="chip-row">
        <button type="button" class="btn-primary" data-export-backup="1">Export backup</button>
        <label class="btn-secondary file-label" for="importJsonInput" tabindex="0" role="button">Import backup</label>
        <input class="input" id="importJsonInput" type="file" accept="application/json,.json" hidden />
        <button type="button" class="btn-secondary" id="restoreRollbackBtn">Restore rollback</button>
      </div>
      <p class="muted profile-note">Account sign-up, login, logout and forgot password live in Profile. Cloud sync switches on only after Firebase is connected — until then this screen honestly stays local-only.</p>
      <div class="chip-row">
        <button type="button" class="btn-secondary" data-home-tab="profile">Open Profile & account</button>
      </div>
    </section>`;
}

function renderHelpSupport() {
  return `
    <section class="card" aria-label="Help and support">
      ${renderMoreBack('Help & Support')}
      ${MORE_HELP_TOPICS.map((topic) => `
      <details class="more-help-topic">
        <summary>${escapeHtml(topic.title)}</summary>
        <p class="muted">${escapeHtml(topic.body)}</p>
      </details>`).join('')}
    </section>`;
}


// Step 21 shared toggle row (real switch button, saved preference).
function toggleRowHtml(label, detail, on, dataAttr) {
  return `
    <div class="profile-setting-row toggle-row">
      <div><strong>${escapeHtml(label)}</strong><span>${escapeHtml(detail)}</span></div>
      <button type="button" class="toggle-switch ${on ? 'is-on' : ''}" ${dataAttr}
        role="switch" aria-checked="${Boolean(on)}"
        aria-label="${escapeHtml(label)}: ${on ? 'on' : 'off'}"><span></span></button>
    </div>`;
}

function aiShareHtml() {
  const share = aiShareNormalize(state.preferences.aiShare);
  return `
    <strong class="assistant-subtitle">Data the local AI tools may use</strong>
    <p class="muted">Every category is OFF by default (Step 32 privacy fix). Only categories you switch on are read by the local AI generators, and everything stays on this phone either way.</p>
    ${AI_SHARE_KEYS.map((key) => toggleRowHtml(AI_SHARE_LABELS[key],
      share[key] ? 'Used by local AI tools' : 'Not used by local AI tools',
      share[key], `data-ai-share="${key}"`)).join('')}`;
}

function aiHistoryHtml() {
  const history = aiHistoryNormalize(state.preferences.aiHistory);
  return `
    <div class="section-head">
      <strong class="assistant-subtitle">Conversation history</strong>
      ${history.length ? '<button type="button" class="btn-secondary" data-ai-history-clear="1">Clear history</button>' : ''}
    </div>
    <p class="muted">Saved on this phone only (last ${AI_HISTORY_MAX} messages, included in your backup export). Clear it any time.</p>
    ${history.length ? `<div class="ai-history">${history.map((entry) => `
      <div class="chat-row ${entry.role === 'user' ? 'is-user' : 'is-assistant'}">
        ${entry.role === 'assistant' ? '<span class="chat-orb chat-orb-mini" aria-hidden="true"><span>IN</span></span>' : ''}
        <div class="ai-history-main">
          <p class="chat-bubble">${escapeHtml(entry.text)}</p>
          <small class="muted">${escapeHtml(entry.at ? entry.at.slice(0, 10) : '')}${entry.featureId ? ` · ${escapeHtml(aiFeatureById(entry.featureId)?.label || entry.featureId)}` : ''}</small>
          ${entry.role === 'assistant' ? `<button type="button" class="chip-btn" data-ai-history-save="${escapeHtml(entry.id)}">Save to Notes</button>` : ''}
        </div>
      </div>`).join('')}</div>`
      : '<p class="muted">No AI conversation yet. Ask below — for example “plan my day”, “weak subject” or a topic name — and the real local reply will be saved here.</p>'}`;
}


// ---- Step 32 screens: Wellness, Inbox, Tools, Search, Saved ----
function renderWellness() {
  const todayKey = plannerTodayKey();
  const logs = extrasWellnessLogs(state);
  const sum = extrasWellnessSummary(state, todayKey);
  const today = sum.today || {};
  const stat = (label, value, unit) => `<div class="profile-data-item"><strong>${value === null ? '—' : escapeHtml(value)}${value === null ? '' : unit}</strong><span>${label} (7 logs)</span></div>`;
  return `
    <section class="card" aria-label="Wellness">
      ${renderMoreBack('Wellness')}
      <p class="muted">Your own sleep, mood, water and exercise logs, saved only on this phone. INVICTUS does not diagnose anything — these are your records to notice patterns.</p>
      <div class="profile-data-grid">
        ${stat('Sleep avg', sum.avgSleep, 'h')}${stat('Water avg', sum.avgWater, '')}
        ${stat('Exercise avg', sum.avgExercise, 'm')}${stat('Mood avg', sum.avgMood, '/5')}
      </div>
      <h3 class="menu-more-title">${sum.today ? 'Update today' : 'Log today'} · ${escapeHtml(todayKey)}</h3>
      <div class="form-grid">
        <label>Sleep hours<input class="input" id="wellSleepInput" type="number" min="0" max="24" step="0.5" inputmode="decimal" value="${today.sleepHours ?? ''}" placeholder="e.g. 7.5"></label>
        <label>Mood<select class="input" id="wellMoodInput">
          <option value="">Not set</option>
          ${EXTRAS_MOODS.map((label, i) => `<option value="${i + 1}" ${today.mood === i + 1 ? 'selected' : ''}>${i + 1} · ${label}</option>`).join('')}
        </select></label>
        <label>Water glasses<input class="input" id="wellWaterInput" type="number" min="0" max="50" inputmode="numeric" value="${today.waterGlasses ?? ''}" placeholder="e.g. 6"></label>
        <label>Exercise minutes<input class="input" id="wellExerciseInput" type="number" min="0" max="1440" inputmode="numeric" value="${today.exerciseMinutes ?? ''}" placeholder="e.g. 30"></label>
        <label>Note<input class="input" id="wellNoteInput" maxlength="500" value="${escapeHtml(today.note || '')}" placeholder="Optional short note"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="saveWellnessBtn">Save today</button></div>
      <h3 class="menu-more-title">Recent logs (${logs.length})</h3>
      ${logs.length ? logs.slice(0, 14).map((log) => `
        <div class="row-item"><div><strong>${escapeHtml(log.date)}</strong>
          <div class="muted">${[
            log.sleepHours !== null ? `Sleep ${log.sleepHours}h` : '',
            log.mood ? `Mood ${log.mood}/5 ${EXTRAS_MOODS[log.mood - 1]}` : '',
            log.waterGlasses !== null ? `Water ${log.waterGlasses}` : '',
            log.exerciseMinutes !== null ? `Exercise ${log.exerciseMinutes}m` : '',
            log.note || '',
          ].filter(Boolean).map(escapeHtml).join(' · ') || 'No values'}</div></div>
          <button type="button" class="chip-btn" data-wellness-delete="${escapeHtml(log.id)}">Delete</button>
        </div>`).join('')
        : emptyStateHtml('No wellness logs yet', 'Save today above and your sleep, mood, water and exercise history will build here.')}
    </section>`;
}

function renderInbox() {
  const items = extrasInboxItems(state);
  return `
    <section class="card" aria-label="Inbox">
      ${renderMoreBack('Inbox')}
      <p class="muted">Quick capture: drop a thought here in seconds, sort it later into a task or a note. Saved only on this phone.</p>
      <div class="chip-row">
        <input class="input" id="inboxInput" maxlength="1000" placeholder="Capture anything…" aria-label="Capture to inbox">
        <button type="button" class="btn-primary" id="addInboxBtn">Capture</button>
      </div>
      <h3 class="menu-more-title">To sort (${items.length})</h3>
      ${items.length ? items.map((item) => `
        <div class="row-item"><div><strong>${escapeHtml(item.text)}</strong>
          <div class="muted">${escapeHtml(String(item.createdAt || '').slice(0, 10))}</div></div>
          <span class="chip-row">
            <button type="button" class="chip-btn" data-inbox-task="${escapeHtml(item.id)}">→ Task</button>
            <button type="button" class="chip-btn" data-inbox-note="${escapeHtml(item.id)}">→ Note</button>
            <button type="button" class="chip-btn" data-inbox-delete="${escapeHtml(item.id)}">Delete</button>
          </span></div>`).join('')
        : emptyStateHtml('Inbox zero', 'Nothing waiting to be sorted. Capture a thought above whenever one comes.')}
    </section>`;
}

function stopwatchElapsedMs() {
  return stopwatch.elapsedMs + (stopwatch.running && stopwatch.startedAt
    ? Date.now() - stopwatch.startedAt : 0);
}
function renderTools() {
  const keys = ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','+','%','^','C'];
  return `
    <section class="card" aria-label="Tools">
      ${renderMoreBack('Tools')}
      <h3 class="menu-more-title">Calculator</h3>
      <p class="muted">Works offline. Supports + − × ÷ % ^ brackets, sqrt( ), pi. No code is ever executed.</p>
      <input class="input calc-display" id="calcInput" maxlength="200" value="${escapeHtml(calcDraft)}"
        placeholder="e.g. (85+92)/2" aria-label="Calculation" inputmode="decimal">
      ${calcError ? `<p class="muted" role="alert">${escapeHtml(calcError)}</p>` : ''}
      ${calcResult !== '' ? `<p class="target-result">= <strong>${escapeHtml(calcResult)}</strong></p>` : ''}
      <div class="calc-grid">
        ${keys.map((key) => `<button type="button" class="btn-secondary calc-key" data-calc-key="${escapeHtml(key)}">${escapeHtml(key)}</button>`).join('')}
        <button type="button" class="btn-primary calc-key" id="calcEqualsBtn">=</button>
      </div>
      <h3 class="menu-more-title">Stopwatch</h3>
      <p class="muted">Runs while INVICTUS is open. Laps are session-only.</p>
      <p class="stopwatch-display" id="stopwatchDisplay">${extrasFormatStopwatch(stopwatchElapsedMs())}</p>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="stopwatchToggleBtn">${stopwatch.running ? 'Pause' : (stopwatch.elapsedMs ? 'Resume' : 'Start')}</button>
        <button type="button" class="btn-secondary" id="stopwatchLapBtn">Lap</button>
        <button type="button" class="btn-secondary" id="stopwatchResetBtn">Reset</button>
      </div>
      ${stopwatch.laps.length ? `<ol class="muted">${stopwatch.laps.map((lap) =>
        `<li>${extrasFormatStopwatch(lap)}</li>`).join('')}</ol>` : ''}
      <h3 class="menu-more-title">Percentage & marks calculator</h3>
      <div class="form-grid">
        <label>Obtained / part<input class="input" id="toolPctPart" type="number" step="any" inputmode="decimal" value="${escapeHtml(toolDraft.pctPart)}"></label>
        <label>Maximum / total<input class="input" id="toolPctWhole" type="number" step="any" inputmode="decimal" value="${escapeHtml(toolDraft.pctWhole)}"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolPctBtn">Calculate %</button></div>
      <h3 class="menu-more-title">Attendance calculator</h3>
      <div class="form-grid">
        <label>Attended<input class="input" id="toolAttAttended" type="number" min="0" inputmode="numeric" value="${escapeHtml(toolDraft.attAttended)}"></label>
        <label>Total classes<input class="input" id="toolAttTotal" type="number" min="0" inputmode="numeric" value="${escapeHtml(toolDraft.attTotal)}"></label>
        <label>Your target %<input class="input" id="toolAttTarget" type="number" min="1" max="100" inputmode="decimal" value="${escapeHtml(toolDraft.attTarget)}"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolAttBtn">Check attendance</button></div>
      <h3 class="menu-more-title">Age calculator</h3>
      <div class="form-grid"><label>Birth date<input class="input" id="toolBirthDate" type="date" value="${escapeHtml(toolDraft.birthDate)}"></label></div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolAgeBtn">Calculate age</button></div>
      <h3 class="menu-more-title">Countdown (exam / any date)</h3>
      <div class="form-grid">
        <label>Label<input class="input" id="toolCountdownLabel" maxlength="80" placeholder="e.g. Board exam" value="${escapeHtml(toolDraft.countdownLabel)}"></label>
        <label>Date<input class="input" id="toolCountdownDate" type="date" value="${escapeHtml(toolDraft.countdownDate)}"></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolCountdownBtn">Count days</button></div>
      <h3 class="menu-more-title">Unit converter</h3>
      <div class="form-grid">
        <label>Value<input class="input" id="toolConvValue" type="number" step="any" inputmode="decimal" value="${escapeHtml(toolDraft.convValue)}"></label>
        <label>From<select class="input" id="toolConvFrom">${Object.entries(EXTRAS_UNITS).map(([id, u]) => `<option value="${id}" ${toolDraft.convFrom === id ? 'selected' : ''}>${u.label}</option>`).join('')}</select></label>
        <label>To<select class="input" id="toolConvTo">${Object.entries(EXTRAS_UNITS).map(([id, u]) => `<option value="${id}" ${toolDraft.convTo === id ? 'selected' : ''}>${u.label}</option>`).join('')}</select></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolConvBtn">Convert</button></div>
      <div class="form-grid">
        <label>Temperature<input class="input" id="toolTempValue" type="number" step="any" inputmode="decimal" value="${escapeHtml(toolDraft.tempValue)}"></label>
        <label>From<select class="input" id="toolTempFrom">
          <option value="c" ${toolDraft.tempFrom === 'c' ? 'selected' : ''}>°C → °F</option>
          <option value="f" ${toolDraft.tempFrom === 'f' ? 'selected' : ''}>°F → °C</option></select></label>
      </div>
      <div class="chip-row"><button type="button" class="btn-primary" id="toolTempBtn">Convert temperature</button></div>
      ${toolError ? `<p class="muted" role="alert">${escapeHtml(toolError)}</p>` : ''}
      ${toolResult ? `<p class="target-result" role="status">${escapeHtml(toolResult)}</p>` : ''}
      <p class="muted">All tools run offline on numbers you type. No currency rates are fetched or invented.</p>
    </section>`;
}

function renderGlobalSearch() {
  const results = extrasGlobalSearch(state, globalSearchQuery);
  return `
    <section class="card" aria-label="Search">
      ${renderMoreBack('Search')}
      <p class="muted">Search subjects, tasks, events, classes, notes, goals, habits, finance, inbox and wellness — only your saved records, on this phone.</p>
      <input class="input" id="globalSearchInput" maxlength="100" value="${escapeHtml(globalSearchQuery)}"
        placeholder="Type at least 2 letters…" aria-label="Search everything">
      ${globalSearchQuery.trim().length < 2
        ? emptyStateHtml('Search everything', 'Start typing and matches from every section will appear here.')
        : results.length ? results.map((hit) => `
          <div class="row-item"><div><strong>${escapeHtml(hit.title)}</strong>
            <div class="muted">${escapeHtml(hit.kind)}${hit.detail ? ` · ${escapeHtml(hit.detail)}` : ''}</div></div>
            <button type="button" class="chip-btn" data-search-open="${escapeHtml(hit.tab)}">Open</button></div>`).join('')
          : emptyStateHtml('No matches', `Nothing saved matches “${globalSearchQuery.trim()}”. Try a shorter word.`)}
    </section>`;
}

function renderSaved() {
  const items = extrasSavedItems(state);
  return `
    <section class="card" aria-label="Saved">
      ${renderMoreBack('Saved')}
      <p class="muted">Everything you pinned or starred, in one place.</p>
      ${items.length ? items.map((item) => `
        <div class="row-item"><div><strong>${escapeHtml(item.title)}</strong>
          <div class="muted">${escapeHtml(item.kind)}${item.detail ? ` · ${escapeHtml(item.detail)}` : ''}</div></div>
          <button type="button" class="chip-btn" data-search-open="${escapeHtml(item.tab)}">Open</button></div>`).join('')
        : emptyStateHtml('Nothing saved yet', 'Pin a note in AI/Notes or star a task in Planner and it will appear here.')}
    </section>`;
}

function renderRecycleBin() {
  const items = extrasRecycleItems(state);
  return `
    <section class="card" aria-label="Recycle Bin">
      ${renderMoreBack('Recycle Bin')}
      <p class="muted">Deleted tasks, notes, goals, habits, finance entries, inbox items and wellness logs wait here (last 100) so a mistake is not data loss. Restore puts the exact record back; permanent delete removes it for good.</p>
      ${items.length ? items.map((item) => `
        <div class="row-item"><div><strong>${escapeHtml(item.label)}</strong>
          <div class="muted">${escapeHtml(item.kind)} · deleted ${escapeHtml(String(item.deletedAt || '').slice(0, 10))}</div></div>
          <span class="chip-row">
            <button type="button" class="chip-btn" data-recycle-restore="${escapeHtml(item.id)}">Restore</button>
            <button type="button" class="chip-btn planner-delete" data-recycle-purge="${escapeHtml(item.id)}">Delete forever</button>
          </span></div>`).join('')
        : emptyStateHtml('Recycle Bin is empty', 'When you delete a task, note, goal, habit, finance entry, inbox item or wellness log, it will wait here for restore.')}
      ${items.length ? '<div class="chip-row"><button type="button" class="btn-secondary" id="recycleEmptyBtn">Empty Recycle Bin</button></div>' : ''}
    </section>`;
}
function renderLockScreen() {
  return `
    <section class="card lock-card" aria-label="INVICTUS locked">
      <div class="chat-orb" aria-hidden="true"><span>IN</span></div>
      <h2 class="section-title">INVICTUS is locked</h2>
      <p class="muted">Enter your 4–8 digit PIN to open INVICTUS on this device. The PIN is checked against a salted hash — it is never saved or sent anywhere.</p>
      <label class="planner-field"><span>PIN</span>
        <input class="input" id="lockPinInput" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="PIN"></label>
      ${lockError ? `<p class="muted" role="alert">${escapeHtml(lockError)}</p>` : ''}
      <div class="chip-row"><button type="button" class="btn-primary" id="unlockBtn">Unlock</button></div>
      <p class="muted">Forgot the PIN? There is no back door and no reset by design — export backups regularly. This lock protects the screen; it does not encrypt IndexedDB.</p>
    </section>`;
}
const QUICK_ADD_ITEMS = [
  { id: 'task', label: 'Task' }, { id: 'event', label: 'Event' },
  { id: 'marks', label: 'Marks' }, { id: 'study', label: 'Study session' },
  { id: 'attendance', label: 'Attendance' }, { id: 'habit', label: 'Habit' },
  { id: 'note', label: 'Note' }, { id: 'expense', label: 'Expense' },
  { id: 'goal', label: 'Goal' },
];
function renderQuickAddSheet() {
  if (!quickAddOpen) return '';
  return `
  <div class="menu-backdrop" id="quickAddBackdrop">
    <section class="menu-sheet" role="dialog" aria-modal="true" aria-labelledby="quickAddTitle">
      <div class="section-head">
        <h2 class="section-title menu-sheet-title" id="quickAddTitle">Quick Add</h2>
        <button type="button" class="icon-btn" id="quickAddCloseBtn" aria-label="Close quick add">Close</button>
      </div>
      <div class="quick-add-grid">
        ${QUICK_ADD_ITEMS.map((item) => `<button type="button" class="btn-secondary quick-add-item" data-quick-add="${item.id}">${item.label}</button>`).join('')}
      </div>
      <p class="muted menu-sheet-note">Each choice opens the real form in its section — nothing is created until you save it.</p>
    </section>
  </div>`;
}
function renderAiPanel() {
  return `
    <section class="card ai-panel" aria-label="INVICTUS AI assistant">
      <div class="chat-head">
        <span class="chat-orb" aria-hidden="true"><span>IN</span></span>
        <div class="chat-head-main">
          <h2 class="section-title">INVICTUS AI</h2>
          <p class="muted chat-head-sub">Local study tools from your shared data. No cloud AI connected.</p>
        </div>
        <span class="type-chip chip-event">Local only</span>
      </div>
      <p class="muted ai-local-note">${escapeHtml(AI_NOT_CONNECTED_TEXT)}</p>
      <div class="ai-hero" aria-label="How may I help you today">
        <span class="ai-hero-orb" aria-hidden="true">✦</span>
        <div><strong>How may I help you today, ${escapeHtml(state.profile?.name || 'HARI')}?</strong>
        <p class="muted">${escapeHtml(aiMorningBriefing(aiScopedState(state), plannerTodayKey()).lines[1] || '')}</p></div>
      </div>
      <div class="ai-module-grid" role="group" aria-label="AI intelligence modules">
        ${[['morning-briefing','☀','Morning Briefing'],['daily-planner','▦','Daily Planner'],['smart-reminders','◔','Smart Reminders'],['smart-rescheduler','⇄','Rescheduler'],['life-coach','♥','Life Coach'],['goal-coach','◎','Goal Coach'],['focus-mode','◉','Focus Mode'],['ai-insights','↗','AI Insights'],['ai-memory','✎','Smart Memory'],['weekly-review','▤','Weekly Review']]
          .map(([id,icon,label]) => `<button type="button" class="ai-module-btn" data-ai-feature="${id}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}
      </div>
      <p class="muted">${escapeHtml(AI_DEPENDENCY_TEXT)}</p>
      <div class="assistant-bar">
        <input class="input" id="aiPromptInput" maxlength="500"
          placeholder="Ask INVICTUS… plan my day, weak subject, exam, a topic…"
          aria-label="Ask INVICTUS AI (local)" value="${escapeHtml(aiPromptDraft)}" />
        <button type="button" class="btn-primary" id="aiPromptSendBtn">Send</button>
      </div>
      <div class="chip-row" role="group" aria-label="Suggested AI prompts">
        ${['Morning briefing', 'Plan my day', 'Weak subject', 'Weekly review', 'Focus mode', 'AI insights']
          .map((prompt) => `<button type="button" class="filter-chip" data-ai-prompt="${escapeHtml(prompt)}">${escapeHtml(prompt)}</button>`).join('')}
      </div>
      ${aiHistoryHtml()}
      ${aiShareHtml()}
      <details class="ai-backend-setup">
        <summary>Real cloud AI — secure backend setup (not connected)</summary>
        <p class="muted">INVICTUS will never hold an AI API key in the app. Real AI needs your own secure backend; until it exists and you approve it, every answer above is a local generator and nothing is simulated.</p>
        <ol class="assistant-list">${AI_BACKEND_SETUP_STEPS.map((step) => `<li><span>${escapeHtml(step)}</span></li>`).join('')}</ol>
        <p class="muted">Backend URL saved: <strong>${state.preferences.aiBackendUrl ? escapeHtml(state.preferences.aiBackendUrl) : 'none yet'}</strong> — saving a URL alone does not connect AI; wiring + testing happens with Muse after the backend is deployed. Full guide: AI-BACKEND-SETUP.md in the project.</p>
      </details>
    </section>`;
}

// Step 17 — INVICTUS AI card + feature screens. Purple card from
// HARI's photo; every feature is a labelled LOCAL generator over
// HARI's saved data. No cloud AI is connected and no answer is faked.
function renderInvictusAiCard() {
  return `
    <section class="invictus-ai-card" aria-label="INVICTUS AI features">
      <div class="ai-card-head">
        <span class="ai-card-orb" aria-hidden="true">✦</span>
        <div class="ai-card-head-main">
          <h2 class="ai-card-title">INVICTUS AI <span class="ai-new-badge">New</span></h2>
          <p class="ai-card-sub">Your personal AI study partner.</p>
        </div>
      </div>
      <p class="ai-card-tagline">Understand more. Study smarter. Track your progress.</p>
      <div class="ai-feature-grid">
        ${AI_FEATURES.map((feature) => `
        <button type="button" class="ai-feature-btn" data-ai-feature="${escapeHtml(feature.id)}">
          <span aria-hidden="true">✦</span> ${escapeHtml(feature.label)}
        </button>`).join('')}
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" data-home-tab="ai-study">✦ Open AI Study System</button>
      </div>
      <p class="ai-card-note">AI Study System: assistant, notes/flashcard/quiz/written generators, AI Solve, exam prep, podcast, live tutor and simulations — local from your material, cloud only via your secure backend.</p>
      <p class="ai-card-note">${escapeHtml(AI_NOT_CONNECTED_TEXT)}</p>
      <p class="ai-card-note">Using shared data: ${escapeHtml(AI_SHARE_KEYS
        .filter((key) => aiShareNormalize(state.preferences.aiShare)[key])
        .map((key) => AI_SHARE_LABELS[key]).join(', ') || 'none — switch categories on in AI')}.
        Conversation history is saved on this phone; clear it in AI.</p>
    </section>`;
}

function aiListHtml(items, emptyText) {
  if (!items.length) return `<p class="muted">${escapeHtml(emptyText)}</p>`;
  return `<ul class="assistant-list">${items.map((item) =>
    `<li><span>${escapeHtml(item.title)}</span>${item.meta ? `<small>${escapeHtml(item.meta)}</small>` : ''}</li>`).join('')}</ul>`;
}

function renderAiFeature() {
  const feature = aiFeatureById(aiFeatureId) || AI_FEATURES[0];
  const todayKey = plannerTodayKey();
  // Step 21: generators only ever see shared categories.
  const aiState = aiScopedState(state);
  let body = '';
  const saveBtn = (kind, label) =>
    `<button type="button" class="btn-primary" data-ai-save="${kind}">${label}</button>`;

  if (feature.id === 'study-assistant') {
    const summary = aiStudyAssistant(aiState, todayKey);
    body = `
      <p class="muted">Your study overview from real saved data: ${summary.performance.overallPct === null ? 'no marks yet' : `${summary.performance.overallPct}% overall`} · ${summary.performance.tasksPending} pending · ${summary.performance.overdue} overdue · ${summary.performance.upcomingExams} upcoming exam${summary.performance.upcomingExams === 1 ? '' : 's'}.</p>
      ${summary.weakest ? `<p class="target-result">Focus first: <strong>${escapeHtml(summary.weakest.name)}</strong> — ${escapeHtml(summary.weakest.reasons.join(' · '))}</p>` : '<p class="muted">Add subjects and marks in Study and your focus subject will appear here.</p>'}
      <strong class="assistant-subtitle">Next actions</strong>
      ${aiListHtml(summary.nextActions.map((title) => ({ title })), 'Nothing pending. Add a task, chapter or exam and your next actions will appear here.')}
      <div class="chip-row">${saveBtn('plan', 'Save study plan as note')}</div>`;
  } else if (feature.id === 'explain-topic') {
    const template = aiExplainTemplate(aiState, aiTopicDraft);
    body = `
      <p class="muted"><strong>AI not connected.</strong> INVICTUS will not invent an explanation. Type a topic and get a structured study template plus your related saved material; fill it from your textbook/class notes, or save it for a future connected AI.</p>
      <div class="form-row">
        <input class="input" id="aiTopicInput" maxlength="200" placeholder="Topic, e.g. Photosynthesis"
          aria-label="Topic to explain" value="${escapeHtml(aiTopicDraft)}" />
        <button type="button" class="btn-primary" id="aiTopicBtn">Build template</button>
      </div>
      ${aiTopicDraft.trim() ? `
        ${template.related.notes.length || template.related.subjects.length
          ? `<p class="muted">Related saved material: ${escapeHtml([
              ...template.related.notes.map((note) => `Note: ${note.title}`),
              ...template.related.subjects.map((subject) => `Subject: ${subject.name}${subject.chapters.length ? ` (${subject.chapters.join(', ')})` : ''}`),
            ].join(' · '))}</p>`
          : '<p class="muted">No related saved notes/subjects found for this topic yet.</p>'}
        ${template.sections.map((section) => `
          <div class="row-item"><div><strong>${escapeHtml(section.title)}</strong>
            <div class="muted">${escapeHtml(section.prompt)}</div></div></div>`).join('')}
        <div class="chip-row">${saveBtn('explain', 'Save template to Notes')}</div>`
        : '<p class="muted">Your template will appear here.</p>'}`;
  } else if (feature.id === 'notes-generator') {
    const organised = aiNotesOrganiser(aiState);
    body = `
      <p class="muted">Local notes organiser: ${organised.total} notes · ${organised.pinned} pinned · ${organised.daily} daily · ${organised.unlinked} without a subject. It organises your own notes — it does not write fake notes for you.</p>
      ${aiListHtml(organised.bySubject.map((row) => ({
        title: row.subject, meta: `${row.count} note${row.count === 1 ? '' : 's'}`,
      })), 'No notes linked to subjects yet.')}
      ${organised.tags.length ? `<p class="muted">Tags: ${organised.tags.map((tag) => `#${escapeHtml(tag.tag)} (${tag.count})`).join(' · ')}</p>` : ''}
      ${organised.suggestions.length ? `<strong class="assistant-subtitle">Suggested links</strong>
        ${aiListHtml(organised.suggestions.map((item) => ({
          title: item.title,
          meta: `Suggested: ${item.suggestedSubject || 'add a subject'} / #${item.suggestedTag}`,
        })), '')}` : ''}
      <p class="muted">${escapeHtml(aiSummariseNotes(aiState).text).replace(/\n/g, '<br />')}</p>
      <div class="chip-row">${saveBtn('notes-index', 'Save notes index as note')}
        <button type="button" class="btn-secondary" data-home-tab="notes">Open Notes</button></div>`;
  } else if (feature.id === 'quiz-generator') {
    const quiz = aiQuiz(aiState);
    body = `
      <p class="muted">Local quiz generator from your own notes/chapters (${quiz.length} question${quiz.length === 1 ? '' : 's'}). Try each question before revealing the answer.</p>
      ${quiz.length ? quiz.map((question, index) => `
        <article class="ai-quiz-item">
          <strong>Q${index + 1}. ${escapeHtml(question.front)}</strong>
          ${question.kind === 'multiple-choice'
            ? `<ol class="ai-quiz-options">${question.options.map((option, optionIndex) =>
                `<li>${'ABCD'[optionIndex]}. ${escapeHtml(option)}</li>`).join('')}</ol>`
            : '<p class="muted">Short answer — say/write your answer first.</p>'}
          <details class="more-help-topic"><summary>Reveal answer</summary>
            <p class="muted">${question.kind === 'multiple-choice'
              ? `${'ABCD'[question.answerIndex]}. ` : ''}${escapeHtml(question.back)}<br />Source: ${escapeHtml(question.source)}</p>
          </details>
        </article>`).join('')
        : '<p class="muted">No quiz material yet. Add notes like “Term: definition” or add subject chapters, then your quiz will generate from them.</p>'}
      ${quiz.length ? `<div class="chip-row">${saveBtn('quiz', 'Save quiz as note')}</div>` : ''}`;
  } else if (feature.id === 'homework-helper') {
    const helper = aiHomeworkHelper(aiState, todayKey);
    body = `
      <p class="muted">Local homework prioritiser + break-down steps. It helps you start and organise — it does not write your homework answers.</p>
      ${helper.length ? helper.map(({ item, reasons, steps }) => `
        <article class="ai-quiz-item">
          <strong>${escapeHtml(item.title)}</strong>
          <p class="muted">${escapeHtml(plannerTypeLabel(item.type))} · ${escapeHtml(item.meta)} · ${escapeHtml(item.dueLabel)} · ${escapeHtml(reasons.join(', '))}</p>
          <ol class="ai-quiz-options">${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
          <button type="button" class="chip-btn" data-toggle-hw="${escapeHtml(item.id)}">Mark Done</button>
        </article>`).join('')
        : '<p class="muted">No pending homework/tasks. Add real homework in Planner and it will be prioritised here.</p>'}`;
  } else if (feature.id === 'study-planner') {
    const plan = aiStudyPlan(aiState, todayKey);
    body = `
      <p class="muted">Local study plan for ${escapeHtml(plannerFormatDate(todayKey))}: ${plan.sessions.length} focus block${plan.sessions.length === 1 ? '' : 's'} · ${plan.totalMinutes} minutes total. Built from due work, weak subjects and exams.</p>
      ${aiListHtml(plan.sessions.map((session) => ({
        title: `${session.minutes} min · ${session.kind}: ${session.title}`,
        meta: `Why: ${session.reason}`,
      })), 'Nothing to plan yet — add subjects, chapters, tasks or exams first.')}
      ${plan.sessions.length ? `<div class="chip-row">${saveBtn('plan', 'Save plan as note')}
        <button type="button" class="btn-secondary" id="aiPlanTaskBtn">Add first block as task today</button>
        <button type="button" class="btn-secondary" data-home-tab="life">Open Focus timer</button></div>` : ''}`;
  } else if (feature.id === 'exam-preparation') {
    const prep = aiExamPrep(aiState, todayKey);
    body = `
      <p class="muted">Exam checklists from your real saved exams, subject averages, chapters and pending work.</p>
      ${prep.length ? prep.map((exam) => `
        <article class="ai-quiz-item">
          <strong>${escapeHtml(exam.title)}</strong>
          <p class="muted">${escapeHtml([exam.subject, exam.dateKey ? plannerFormatDate(exam.dateKey) : `Saved date: ${exam.savedDateText || 'none'}`, exam.daysLeft !== null ? `${exam.daysLeft} days left` : ''].filter(Boolean).join(' · '))}</p>
          <ul class="assistant-list">${exam.checklist.map((item) =>
            `<li><span>☐ ${escapeHtml(item)}</span></li>`).join('')}</ul>
        </article>`).join('')
        : '<p class="muted">No upcoming exams saved yet. Add an exam in Menu → Exams and your preparation checklist will appear here.</p>'}
      <div class="chip-row"><button type="button" class="btn-secondary" data-ai-feature="flashcards">Make flashcards</button>
        <button type="button" class="btn-secondary" data-ai-feature="revision-assistant">Revision schedule</button></div>`;
  } else if (feature.id === 'performance-analysis') {
    const perf = aiPerformance(aiState, todayKey);
    body = `
      <div class="stats-grid profile-stats">
        <div class="stat-box"><p class="stat-label">Overall</p><p class="stat-value">${perf.overallPct === null ? '—' : `${perf.overallPct}%`}</p><p class="stat-sub">${perf.targetPct ? `Target ${perf.targetPct}%` : 'No target saved'}</p></div>
        <div class="stat-box"><p class="stat-label">Attendance</p><p class="stat-value">${perf.attendancePct === null ? '—' : `${perf.attendancePct}%`}</p><p class="stat-sub">${perf.totalClasses ? `${perf.attended}/${perf.totalClasses} classes` : 'No classes yet'}</p></div>
        <div class="stat-box highlight"><p class="stat-label">Work done</p><p class="stat-value">${perf.tasksDone}/${perf.tasksTotal}</p><p class="stat-sub">${perf.overdue} overdue</p></div>
      </div>
      <p class="muted">Syllabus: ${perf.syllabusPct === null ? 'no chapters saved' : `${perf.chaptersDone}/${perf.chaptersTotal} chapters (${perf.syllabusPct}%)`} · Notes: ${perf.notesCount} · Upcoming exams: ${perf.upcomingExams}</p>
      ${aiListHtml(perf.subjects.map((row) => ({
        title: row.name,
        meta: row.averagePct === null ? 'No marks yet'
          : `${row.averagePct}% average · ${row.chaptersLeft} chapters left · ${row.pendingWork} pending`,
      })), 'No subjects yet.')}
      <strong class="assistant-subtitle">Insights (with real numbers)</strong>
      ${aiListHtml(perf.insights.map((title) => ({ title })), 'Add marks/tasks and insights will appear.')}
      <div class="chip-row"><button type="button" class="btn-secondary" data-home-tab="progress">Open Progress analytics</button></div>`;
  } else if (feature.id === 'weak-subject-detector') {
    const weak = aiWeakSubjects(aiState);
    body = `
      <p class="muted">Ranked by your real subject averages${weak.overallPct === null ? '' : ` against your ${weak.overallPct}% overall`}. Subjects with no marks are listed separately — never treated as 0%.</p>
      ${weak.weakest.length ? weak.weakest.map((row, index) => `
        <div class="row-item"><div><strong>${index + 1}. ${escapeHtml(row.name)} — ${row.averagePct}%</strong>
          <div class="muted">${escapeHtml(row.reasons.join(' · '))}</div></div>
          ${index === 0 ? '<span class="type-chip chip-deadline">Focus first</span>' : ''}</div>`).join('')
        : '<p class="muted">No marks saved yet, so no weak subject can be detected honestly.</p>'}
      ${weak.noData.length ? `<p class="muted">No marks yet: ${escapeHtml(weak.noData.map((row) => row.name).join(', '))}.</p>` : ''}
      <div class="chip-row"><button type="button" class="btn-secondary" data-ai-feature="study-planner">Build study plan</button>
        <button type="button" class="btn-secondary" data-home-tab="academics">Open Study</button></div>`;
  } else if (feature.id === 'flashcards') {
    const cards = aiFlashcards(aiState);
    body = `
      <p class="muted">Local flashcards from your own notes (“Term: definition”), chapters and subject notes — ${cards.length} card${cards.length === 1 ? '' : 's'}. Guess first, then reveal.</p>
      ${cards.length ? cards.map((card) => `
        <details class="more-help-topic ai-flashcard">
          <summary>${escapeHtml(card.front)}</summary>
          <p class="muted">${escapeHtml(card.back)}<br />Source: ${escapeHtml(card.source)}</p>
        </details>`).join('')
        : '<p class="muted">No flashcard material yet. Add a note with lines like “Mitochondria: powerhouse of the cell”, or add subject chapters.</p>'}
      ${cards.length ? `<div class="chip-row">${saveBtn('flashcards', 'Save flashcards as note')}</div>` : ''}`;
  } else if (feature.id === 'doubt-solver') {
    const template = aiDoubtTemplate(aiState, aiDoubtDraft);
    body = `
      <p class="muted"><strong>AI not connected.</strong> INVICTUS will not invent a solution. Write your doubt, work the steps, check related saved material, and save it to Notes to ask your teacher/friend — or a future connected AI — with your attempt.</p>
      <div class="form-row">
        <input class="input" id="aiDoubtInput" maxlength="500" placeholder="Your doubt/question…"
          aria-label="Your doubt" value="${escapeHtml(aiDoubtDraft)}" />
        <button type="button" class="btn-primary" id="aiDoubtBtn">Work through it</button>
      </div>
      ${aiDoubtDraft.trim() ? `
        <ol class="ai-quiz-options">${template.steps.map((step) =>
          `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        ${template.related.notes.length || template.related.subjects.length
          ? `<p class="muted">Related saved material: ${escapeHtml([
              ...template.related.notes.map((note) => `Note: ${note.title}`),
              ...template.related.subjects.map((subject) => `Subject: ${subject.name}`),
            ].join(' · '))}</p>`
          : '<p class="muted">No related saved notes/subjects found yet.</p>'}
        <div class="chip-row">${saveBtn('doubt', 'Save doubt to Notes')}</div>`
        : '<p class="muted">Your step-by-step doubt sheet will appear here.</p>'}`;
  } else if (feature.id === 'revision-assistant') {
    const schedule = aiRevisionSchedule(aiState, todayKey);
    body = `
      <p class="muted">7-day local revision schedule from incomplete/tough chapters in your weakest subjects first — two 25-minute blocks a day.</p>
      ${aiListHtml(schedule.map((item) => ({
        title: `${plannerFormatShortDate(item.dateKey)} · ${item.minutes} min: ${item.title}`,
        meta: item.reason,
      })), 'Nothing to revise yet — add subjects/chapters and marks, then your schedule will build itself.')}
      ${schedule.length ? `<div class="chip-row">${saveBtn('revision', 'Save revision schedule as note')}
        <button type="button" class="btn-secondary" data-ai-feature="flashcards">Flashcards</button>
        <button type="button" class="btn-secondary" data-ai-feature="quiz-generator">Quiz me</button></div>` : ''}`;
  } else if (feature.id === 'morning-briefing') {
    const b = aiMorningBriefing(aiState, todayKey);
    body = `<div class="ai-hero"><span class="ai-hero-orb" aria-hidden="true">☀</span><div><strong>Good morning, ${escapeHtml(state.profile?.name || 'HARI')}</strong><p class="muted">${escapeHtml(plannerFormatDate(todayKey))} · from your authorised data only</p></div></div>
      ${aiListHtml(b.lines.map((title) => ({ title })), 'Add real data for your briefing.')}
      <strong class="assistant-subtitle">Smart reminders</strong>
      ${aiListHtml(b.reminders.map((r) => ({ title: r.title, meta: r.meta })), 'No reminders from authorised data.')}
      <div class="chip-row">${saveBtn('briefing', 'Save briefing as note')}<button type="button" class="btn-secondary" data-ai-feature="daily-planner">Open Daily Planner</button></div>`;
  } else if (feature.id === 'daily-planner') {
    const d = aiDailyPlanner(aiState, todayKey);
    body = `<p class="muted">Prioritised by deadline, priority, stars and subtasks. Conflicts are flagged; nothing moves without your confirmation.</p>
      <strong class="assistant-subtitle">Top priorities</strong>
      ${aiListHtml(d.priorities.map(({item,reasons}) => ({ title: item.title, meta: reasons.join(', ') || item.dueLabel })), 'No pending work — add tasks in Planner.')}
      <strong class="assistant-subtitle">Conflicts</strong>
      ${aiListHtml(d.conflicts.map((c) => ({ title: c.text })), 'No overlapping timed items today.')}
      <strong class="assistant-subtitle">Study blocks</strong>
      ${aiListHtml(d.studyPlan.sessions.map((x) => ({ title: `${x.minutes} min · ${x.title}`, meta: x.reason })), 'Add subjects/tasks for study blocks.')}
      <div class="chip-row"><button type="button" class="btn-secondary" data-ai-feature="smart-rescheduler">Smart Rescheduler</button><button type="button" class="btn-secondary" data-home-tab="planner">Open Planner</button></div>`;
  } else if (feature.id === 'smart-reminders') {
    const r = aiSmartReminders(aiState, todayKey);
    body = `<p class="muted">Context reminders from authorised work, exams, habits and conflicts. Background push still needs push infrastructure — these show inside INVICTUS.</p>
      ${aiListHtml(r.map((x) => ({ title: x.title, meta: `${x.kind} · ${x.meta}` })), 'No reminders yet. Add work, exams or switch on Habits sharing.')}`;
  } else if (feature.id === 'smart-rescheduler') {
    const r = aiRescheduleProposals(aiState, todayKey);
    body = `<p class="muted">Overdue items proposed for tomorrow (${escapeHtml(plannerFormatDate(plannerAddDays(todayKey,1)))}). Nothing changes until you confirm the exact list.</p>
      ${aiListHtml(r.map((x) => ({ title: x.title, meta: `Was due ${x.from} · ${x.reasons.join(', ')}` })), 'Nothing overdue — great, no rescheduling needed.')}
      ${r.length ? '<div class="chip-row"><button type="button" class="btn-primary" id="aiRescheduleBtn">Confirm: move these to tomorrow</button></div>' : ''}`;
  } else if (feature.id === 'life-coach' || feature.id === 'weekly-review') {
    const c = aiLifeCoach(aiState, todayKey);
    const review = aiWeeklyReview(aiState, todayKey);
    body = `<div class="stats-grid profile-stats">
        <div class="stat-box"><p class="stat-label">7-day focus</p><p class="stat-value">${c.week.focusMinutes}m</p><p class="stat-sub">${c.week.focusSessions} sessions</p></div>
        <div class="stat-box"><p class="stat-label">Habits 7d</p><p class="stat-value">${c.week.habitCheckIns}</p><p class="stat-sub">${c.week.habits} habits shared</p></div>
        <div class="stat-box highlight"><p class="stat-label">Done 7d</p><p class="stat-value">${c.week.doneTasks}</p><p class="stat-sub">30d focus ${c.month.focusMinutes}m</p></div></div>
      ${feature.id === 'weekly-review' ? aiListHtml(review.lines.map((title) => ({ title })), '') : ''}
      <strong class="assistant-subtitle">Coach recommendations</strong>
      ${aiListHtml(c.recommendations.map((title) => ({ title })), '')}
      <p class="muted">Habits/Goals/Focus sharing is off by default — switch it on below only if you want coaching from that data.</p>
      <div class="chip-row">${saveBtn('weekly-review', 'Save weekly review as note')}<button type="button" class="btn-secondary" data-home-tab="life">Open Life</button></div>`;
  } else if (feature.id === 'goal-coach') {
    const c = aiLifeCoach(aiState, todayKey);
    body = `<p class="muted">Long-term objectives from your shared goals. Progress is your entered current/target — never invented.</p>
      ${aiListHtml(c.goals.map((g) => ({ title: g.title, meta: `${g.pct === null ? 'No target set' : `${g.pct}% complete`}${g.targetDate ? ` · target ${g.targetDate}` : ''}` })), 'No goals shared yet. Switch on Goals below or add a goal in Progress.')}
      ${aiListHtml(c.recommendations.map((title) => ({ title })), '')}
      <div class="chip-row"><button type="button" class="btn-secondary" data-home-tab="progress">Open Goals</button></div>`;
  } else if (feature.id === 'focus-mode') {
    const f = aiFocusMode(aiState, todayKey);
    body = `<div class="ai-hero"><span class="ai-hero-orb" aria-hidden="true">◉</span><div><strong>Focus Mode</strong><p class="muted">${escapeHtml(f.text)}</p></div></div>
      ${aiListHtml(f.sessions.map((x) => ({ title: `${x.minutes} min · ${x.title}`, meta: x.reason })), 'Add a task/chapter/exam first.')}
      <div class="chip-row"><button type="button" class="btn-primary" data-home-tab="life">Start Focus timer</button></div>`;
  } else if (feature.id === 'ai-insights') {
    const ins = aiInsights(aiState, todayKey);
    body = `<div class="stats-grid profile-stats">
        <div class="stat-box"><p class="stat-label">Overall</p><p class="stat-value">${ins.performance.overallPct === null ? '—' : `${ins.performance.overallPct}%`}</p><p class="stat-sub">Academic</p></div>
        <div class="stat-box"><p class="stat-label">Due in 7d</p><p class="stat-value">${ins.upcoming7}</p><p class="stat-sub">${ins.performance.overdue} overdue</p></div>
        <div class="stat-box highlight"><p class="stat-label">Focus 7d</p><p class="stat-value">${ins.coach.week.focusMinutes}m</p><p class="stat-sub">Productivity</p></div></div>
      <strong class="assistant-subtitle">Patterns (real numbers)</strong>
      ${aiListHtml(ins.lines.map((title) => ({ title })), 'Add marks, tasks, habits or focus sessions.')}
      <strong class="assistant-subtitle">Workload warnings</strong>
      ${aiListHtml(ins.warnings.map((title) => ({ title })), 'No warnings from authorised data.')}`;
  } else if (feature.id === 'ai-memory') {
    const mem = aiMemoryNormalize(state.preferences.aiMemory);
    body = `<p class="muted">Only preferences you explicitly save here (max ${AI_MEMORY_MAX}, 200 characters each) are remembered on this phone and included in your backup. Inspect, edit or clear any time. Nothing is sent anywhere.</p>
      <div class="form-row"><input class="input" id="aiMemoryInput" maxlength="200" placeholder="e.g. I study best in the morning" aria-label="Preference to remember" value="${escapeHtml(aiMemoryDraft)}" />
      <button type="button" class="btn-primary" id="aiMemoryAddBtn">Remember</button></div>
      ${mem.length ? mem.map((e) => `<div class="row-item"><div><strong>${escapeHtml(e.text)}</strong><div class="muted">${escapeHtml(e.at ? e.at.slice(0,10) : '')}</div></div>
        <span class="chip-row"><button type="button" class="chip-btn" data-ai-memory-edit="${escapeHtml(e.id)}">Edit</button>
        <button type="button" class="chip-btn" data-ai-memory-remove="${escapeHtml(e.id)}">Remove</button></span></div>`).join('')
        : '<p class="muted">No saved preferences yet. Add one above, or type “remember I prefer morning study” in AI chat.</p>'}
      ${mem.length ? '<div class="chip-row"><button type="button" class="btn-secondary" id="aiMemoryClearBtn">Clear all AI memory</button></div>' : ''}`;
  }

  return `
    <section class="card ai-feature-card" aria-label="${escapeHtml(feature.label)}">
      <div class="section-head more-back-head">
        <h2 class="section-title">✦ ${escapeHtml(feature.label)}</h2>
        <button type="button" class="btn-secondary" data-home-tab="notes">‹ AI</button>
      </div>
      <p class="muted ai-local-note">${escapeHtml(AI_NOT_CONNECTED_TEXT)}</p>
      <p class="muted">${escapeHtml(AI_DEPENDENCY_TEXT)}</p>
      ${body}
      ${aiShareHtml()}
      ${aiHistoryHtml()}
      <strong class="assistant-subtitle">All INVICTUS AI features</strong>
      <div class="ai-feature-grid ai-feature-grid-light">
        ${AI_FEATURES.map((item) => `
        <button type="button" class="ai-feature-btn ${item.id === feature.id ? 'is-current' : ''}"
          data-ai-feature="${escapeHtml(item.id)}" aria-pressed="${item.id === feature.id}">
          <span aria-hidden="true">✦</span> ${escapeHtml(item.label)}
        </button>`).join('')}
      </div>
    </section>`;
}


function bindEvents() {
  bindSubjectPickers();
  if (typeof bindMasterEvents === 'function') bindMasterEvents();
  if (typeof bindStudyEvents === 'function') bindStudyEvents();
  if (typeof bindGlobalEduEvents === 'function') bindGlobalEduEvents();
  // Step 27: Enter submits the obvious single-input add/save forms.
  const enterTargets = {
    quickHwInput: 'quickHwBtn', newSubjectInput: 'addSubjectBtn',
    chapterTitleInput: 'addChapterBtn', renameSubjectInput: 'renameSubjectBtn',
    examNameInput: 'saveMarkBtn', examScoreInput: 'saveMarkBtn',
    goalTitleInput: 'addGoalBtn', habitTitleInput: 'saveHabitBtn',
    expenseTitleInput: 'saveExpenseBtn', settingsYearInput: 'saveSettingsYearBtn',
    aiBackendUrlInput: 'saveAiBackendBtn', plannerTitleInput: 'plannerSaveBtn',
    examTitleInput: 'addExamBtn',
  };
  Object.entries(enterTargets).forEach(([inputId, buttonId]) => {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.onkeydown = (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      document.getElementById(buttonId)?.click();
    };
  });
  // Step 22: file-picker labels are keyboard-operable (Enter/Space).
  document.querySelectorAll('label.file-label[for]').forEach((label) => {
    label.onkeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        document.getElementById(label.getAttribute('for'))?.click();
      }
    };
  });
  renderSidebar();
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const isCurrent = btn.dataset.tab === navBottomTab(activeTab);
    btn.classList.toggle('active', isCurrent);
    if (isCurrent) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
    btn.onclick = () => {
      if (!state) return;
      // Leaving via navigation closes onboarding for this session only;
      // Skip/Finish are what save the completed flag.
      onboardingOpen = false;
      menuOpen = false;
      pendingFocusId = '';
      stopVoiceInput();
      if (activeTab !== btn.dataset.tab) window.scrollTo?.(0, 0);
      activeTab = btn.dataset.tab;
      activeSectionId = navDefaultSectionId(activeTab);
      const section = menuSectionById(activeSectionId);
      if (section) { state = extrasRecordRecent(state, section); commit(state, '', { skipRender: true }); }
      renderApp();
    };
  });

  // Step 33 Quick Add: Task/Event/Marks/Study/Attendance/Habit/
  // Note/Expense/Goal — each opens its real form, nothing pre-created.
  const quickAddBtn = document.getElementById('quickAddBtn');
  if (quickAddBtn) {
    quickAddBtn.onclick = () => {
      if (!state) return;
      onboardingOpen = false;
      menuOpen = false;
      stopVoiceInput();
      quickAddOpen = !quickAddOpen;
      renderApp();
      if (quickAddOpen) document.getElementById('quickAddCloseBtn')?.focus();
    };
  }
  const quickAddCloseBtn = document.getElementById('quickAddCloseBtn');
  if (quickAddCloseBtn) quickAddCloseBtn.onclick = () => { quickAddOpen = false; renderApp(); };
  const quickAddBackdrop = document.getElementById('quickAddBackdrop');
  if (quickAddBackdrop) quickAddBackdrop.onclick = (event) => {
    if (event.target === quickAddBackdrop) { quickAddOpen = false; renderApp(); }
  };
  document.querySelectorAll('[data-quick-add]').forEach((btn) => {
    btn.onclick = () => {
      const kind = btn.dataset.quickAdd;
      quickAddOpen = false;
      if (kind === 'task' || kind === 'event') {
        plannerQuickOpen = true;
        plannerQuickType = kind;
        plannerSelectedDate = plannerTodayKey();
        activeTab = 'planner'; activeSectionId = 'planner'; pendingFocusId = '';
        renderApp();
        document.getElementById('plannerTitleInput')?.focus();
        return;
      }
      const dest = {
        marks: ['academics', 'academics', 'section-marksheets'],
        attendance: ['academics', 'attendance', 'section-attendance'],
        study: ['life', 'life', ''],
        habit: ['life', 'life', ''],
        expense: ['life', 'life', ''],
        note: ['notes', 'invictus-ai', ''],
        goal: ['goals', 'goals', ''],
      }[kind] || ['home', 'today', ''];
      [activeTab, activeSectionId, pendingFocusId] = dest;
      renderApp();
      const focusIds = { study: 'lifeTimerLabelInput', habit: 'habitTitleInput',
        expense: 'expenseTitleInput', note: 'noteTitleInput', goal: 'goalTitleInput' };
      if (focusIds[kind]) document.getElementById(focusIds[kind])?.focus();
    };
  });

  // Step 15 menu bar + Main sections sheet.
  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn) {
    menuBtn.setAttribute('aria-expanded', String(menuOpen));
    menuBtn.onclick = () => {
      if (!state) return;
      menuOpen = !menuOpen;
      renderApp();
      if (menuOpen) document.getElementById('menuCloseBtn')?.focus();
    };
  }
  const menuCloseBtn = document.getElementById('menuCloseBtn');
  if (menuCloseBtn) menuCloseBtn.onclick = () => {
    menuOpen = false;
    renderApp();
    document.getElementById('menuBtn')?.focus();
  };
  const menuBackdrop = document.getElementById('menuBackdrop');
  if (menuBackdrop) menuBackdrop.onclick = (event) => {
    if (event.target === menuBackdrop) {
      menuOpen = false; renderApp();
      document.getElementById('menuBtn')?.focus();
    }
  };
  document.querySelectorAll('[data-menu-section]').forEach((btn) => {
    btn.onclick = () => openMenuSection(menuSectionById(btn.dataset.menuSection));
  });
  // Step 16 More list + back/open buttons + mark-all-read.
  document.querySelectorAll('[data-more-item]').forEach((btn) => {
    btn.onclick = () => openMoreItem(moreItemById(btn.dataset.moreItem));
  });
  document.querySelectorAll('[data-open-more]').forEach((btn) => {
    btn.onclick = () => {
      if (!state) return;
      menuOpen = false;
      onboardingOpen = false;
      pendingFocusId = '';
      stopVoiceInput();
      activeTab = 'more';
      activeSectionId = 'more';
      renderApp();
    };
  });
  // Step 17 INVICTUS AI feature navigation + local saves.
  document.querySelectorAll('[data-ai-feature]').forEach((btn) => {
    btn.onclick = () => {
      if (!state) return;
      aiFeatureId = btn.dataset.aiFeature;
      menuOpen = false;
      onboardingOpen = false;
      pendingFocusId = '';
      stopVoiceInput();
      activeTab = 'ai-feature';
      activeSectionId = 'invictus-ai';
      renderApp();
    };
  });
  const aiTopicBtn = document.getElementById('aiTopicBtn');
  if (aiTopicBtn) aiTopicBtn.onclick = () => {
    aiTopicDraft = document.getElementById('aiTopicInput')?.value || '';
    renderApp();
  };
  const aiDoubtBtn = document.getElementById('aiDoubtBtn');
  if (aiDoubtBtn) aiDoubtBtn.onclick = () => {
    aiDoubtDraft = document.getElementById('aiDoubtInput')?.value || '';
    renderApp();
  };
  // Step 21 AI prompt/history/share bindings.
  const sendAiPrompt = (raw) => {
    const query = String(raw || '').trim();
    if (!query) { setAppStatus('Type a question first.', true); renderApp(); return; }
    const reply = aiLocalReply(state, plannerTodayKey(), query);
    aiPromptDraft = '';
    // Step 31: Smart Memory saves only after explicit confirmation.
    let nextState = state;
    if (reply.memoryText && window.confirm(
        `Remember this on this phone only?\n\n“${reply.memoryText}”`)) {
      nextState = aiMemoryAdd(state, reply.memoryText);
    }
    if (reply.featureId) {
      aiFeatureId = reply.featureId;
      if (reply.featureId === 'explain-topic') aiTopicDraft = query;
      activeTab = 'ai-feature';
      activeSectionId = 'invictus-ai';
    }
    commit(aiHistoryAppend(nextState, [
      { role: 'user', featureId: reply.featureId, text: query },
      { role: 'assistant', featureId: reply.featureId, text: reply.text },
    ]));
  };
  const aiPromptSendBtn = document.getElementById('aiPromptSendBtn');
  if (aiPromptSendBtn) aiPromptSendBtn.onclick = () =>
    sendAiPrompt(document.getElementById('aiPromptInput')?.value || '');
  const aiPromptInput = document.getElementById('aiPromptInput');
  if (aiPromptInput) {
    aiPromptInput.oninput = () => { aiPromptDraft = aiPromptInput.value; };
    aiPromptInput.onkeydown = (event) => {
      if (event.key === 'Enter') sendAiPrompt(aiPromptInput.value);
    };
  }
  document.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
    btn.onclick = () => sendAiPrompt(btn.dataset.aiPrompt);
  });
  document.querySelectorAll('[data-ai-share]').forEach((btn) => {
    btn.onclick = () => {
      const share = aiShareNormalize(state.preferences.aiShare);
      const key = btn.dataset.aiShare;
      commit({ ...state, preferences: { ...state.preferences,
        aiShare: { ...share, [key]: !share[key] }, aiShareConsentVersion: 1 } },
        `${AI_SHARE_LABELS[key]} ${share[key] ? 'will no longer be used' : 'will now be used'} by local AI tools.`);
    };
  });

  // ---- Step 32 bindings: Wellness / Inbox / Tools / Search / Saved ----
  const saveWellnessBtn = document.getElementById('saveWellnessBtn');
  if (saveWellnessBtn) saveWellnessBtn.onclick = () => {
    const num = (id) => {
      const v = document.getElementById(id)?.value;
      return v === '' || v === undefined ? null : Number(v);
    };
    const todayKey = plannerTodayKey();
    const moodRaw = document.getElementById('wellMoodInput')?.value;
    const entry = {
      id: `well-${todayKey}`, date: todayKey,
      sleepHours: num('wellSleepInput'),
      mood: moodRaw ? Number(moodRaw) : null,
      waterGlasses: num('wellWaterInput'),
      exerciseMinutes: num('wellExerciseInput'),
      note: (document.getElementById('wellNoteInput')?.value || '').trim().slice(0, 500),
    };
    const invalid = [['Sleep hours', entry.sleepHours, 24], ['Water glasses', entry.waterGlasses, 50],
      ['Exercise minutes', entry.exerciseMinutes, 1440]]
      .find(([, v, max]) => v !== null && (!Number.isFinite(v) || v < 0 || v > max));
    if (invalid) { setAppStatus(`${invalid[0]} must be between 0 and ${invalid[2]}.`, true); renderApp(); return; }
    const logs = extrasWellnessLogs(state).filter((log) => log.date !== todayKey);
    commit({ ...state, preferences: { ...state.preferences,
      wellnessLogs: [...logs, entry].slice(-365) } }, 'Wellness saved for today.');
  };
  document.querySelectorAll('[data-wellness-delete]').forEach((btn) => {
    btn.onclick = () => {
      const log = extrasWellnessLogs(state).find((entry) => entry.id === btn.dataset.wellnessDelete);
      if (!log || !window.confirm('Delete this wellness log? It will wait in the Recycle Bin.')) return;
      commit(extrasRecycleAdd({ ...state, preferences: { ...state.preferences,
        wellnessLogs: extrasWellnessLogs(state).filter((entry) => entry.id !== log.id) } },
        'wellness', log, `Wellness ${log.date}`),
        'Wellness log moved to Recycle Bin.');
    };
  });
  const addInbox = () => {
    const text = (document.getElementById('inboxInput')?.value || '').trim().slice(0, 1000);
    if (!text) { setAppStatus('Type something to capture first.', true); renderApp(); return; }
    commit({ ...state, preferences: { ...state.preferences,
      inboxItems: [...extrasInboxItems(state),
        { id: plannerMakeId('inbox'), text, createdAt: new Date().toISOString() }].slice(-200) } },
      'Captured to Inbox.');
  };
  const addInboxBtn = document.getElementById('addInboxBtn');
  if (addInboxBtn) addInboxBtn.onclick = addInbox;
  const inboxInput = document.getElementById('inboxInput');
  if (inboxInput) inboxInput.onkeydown = (event) => {
    if (event.key === 'Enter') addInbox();
  };
  const inboxConvert = (id, convert, message) => {
    const item = extrasInboxItems(state).find((entry) => entry.id === id);
    if (!item) return;
    const without = { ...state, preferences: { ...state.preferences,
      inboxItems: extrasInboxItems(state).filter((entry) => entry.id !== id) } };
    commit(convert(without, item.text), message);
  };
  document.querySelectorAll('[data-inbox-task]').forEach((btn) => {
    btn.onclick = () => inboxConvert(btn.dataset.inboxTask,
      (db, text) => addPlannerTask(db, { title: text, kind: 'task' }),
      'Moved to Planner as a task.');
  });
  document.querySelectorAll('[data-inbox-note]').forEach((btn) => {
    btn.onclick = () => inboxConvert(btn.dataset.inboxNote,
      (db, text) => addNote(db, { title: text.slice(0, 80), body: text }),
      'Moved to Notes.');
  });
  document.querySelectorAll('[data-inbox-delete]').forEach((btn) => {
    btn.onclick = () => {
      const item = extrasInboxItems(state).find((entry) => entry.id === btn.dataset.inboxDelete);
      if (!item || !window.confirm('Delete this inbox item? It will wait in the Recycle Bin.')) return;
      commit(extrasRecycleAdd({ ...state, preferences: { ...state.preferences,
        inboxItems: extrasInboxItems(state).filter((entry) => entry.id !== item.id) } },
        'inbox', item, item.text),
        'Inbox item moved to Recycle Bin.');
    };
  });
  const calcInput = document.getElementById('calcInput');
  const runCalc = () => {
    calcDraft = calcInput?.value || calcDraft;
    try {
      calcResult = String(extrasCalcEvaluate(calcDraft));
      calcError = '';
    } catch (error) {
      calcResult = '';
      calcError = error.message;
    }
    renderApp();
  };
  if (calcInput) {
    calcInput.oninput = () => { calcDraft = calcInput.value; };
    calcInput.onkeydown = (event) => { if (event.key === 'Enter') runCalc(); };
  }
  document.querySelectorAll('[data-calc-key]').forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.calcKey;
      calcDraft = key === 'C' ? '' : (calcDraft + key).slice(0, 200);
      if (key === 'C') { calcResult = ''; calcError = ''; }
      renderApp();
      document.getElementById('calcInput')?.focus();
    };
  });
  const calcEqualsBtn = document.getElementById('calcEqualsBtn');
  if (calcEqualsBtn) calcEqualsBtn.onclick = runCalc;
  const paintStopwatch = () => {
    const el = document.getElementById('stopwatchDisplay');
    if (el) el.textContent = extrasFormatStopwatch(stopwatchElapsedMs());
  };
  const stopwatchToggleBtn = document.getElementById('stopwatchToggleBtn');
  if (stopwatchToggleBtn) stopwatchToggleBtn.onclick = () => {
    if (stopwatch.running) {
      stopwatch.elapsedMs = stopwatchElapsedMs();
      stopwatch.running = false;
      stopwatch.startedAt = null;
      clearInterval(stopwatchInterval);
    } else {
      stopwatch.running = true;
      stopwatch.startedAt = Date.now();
      clearInterval(stopwatchInterval);
      stopwatchInterval = setInterval(paintStopwatch, 50);
    }
    renderApp();
  };
  const stopwatchLapBtn = document.getElementById('stopwatchLapBtn');
  if (stopwatchLapBtn) stopwatchLapBtn.onclick = () => {
    stopwatch.laps = [...stopwatch.laps, stopwatchElapsedMs()].slice(-50);
    renderApp();
  };
  const stopwatchResetBtn = document.getElementById('stopwatchResetBtn');
  if (stopwatchResetBtn) stopwatchResetBtn.onclick = () => {
    stopwatch = { running: false, startedAt: null, elapsedMs: 0, laps: [] };
    clearInterval(stopwatchInterval);
    renderApp();
  };
  const globalSearchInput = document.getElementById('globalSearchInput');
  if (globalSearchInput) globalSearchInput.oninput = () => {
    globalSearchQuery = globalSearchInput.value.slice(0, 100);
    renderApp();
  };
  document.querySelectorAll('[data-search-open]').forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.searchOpen;
      activeSectionId = navDefaultSectionId(activeTab);
      menuOpen = false;
      pendingFocusId = '';
      renderApp();
    };
  });
  // ---- Step 33 bindings: tools, finance, recycle, lock, favourites ----
  document.querySelectorAll('[data-favourite-section]').forEach((btn) => {
    btn.onclick = () => commit(extrasToggleFavourite(state, btn.dataset.favouriteSection),
      extrasFavouriteSections(state).includes(btn.dataset.favouriteSection)
        ? 'Removed from favourites.' : 'Added to favourites ★');
  });
  const toolRun = (fn) => {
    toolDraft = {
      pctPart: document.getElementById('toolPctPart')?.value ?? toolDraft.pctPart,
      pctWhole: document.getElementById('toolPctWhole')?.value ?? toolDraft.pctWhole,
      attAttended: document.getElementById('toolAttAttended')?.value ?? toolDraft.attAttended,
      attTotal: document.getElementById('toolAttTotal')?.value ?? toolDraft.attTotal,
      attTarget: document.getElementById('toolAttTarget')?.value ?? toolDraft.attTarget,
      birthDate: document.getElementById('toolBirthDate')?.value ?? toolDraft.birthDate,
      countdownDate: document.getElementById('toolCountdownDate')?.value ?? toolDraft.countdownDate,
      countdownLabel: document.getElementById('toolCountdownLabel')?.value ?? toolDraft.countdownLabel,
      convValue: document.getElementById('toolConvValue')?.value ?? toolDraft.convValue,
      convFrom: document.getElementById('toolConvFrom')?.value ?? toolDraft.convFrom,
      convTo: document.getElementById('toolConvTo')?.value ?? toolDraft.convTo,
      tempValue: document.getElementById('toolTempValue')?.value ?? toolDraft.tempValue,
      tempFrom: document.getElementById('toolTempFrom')?.value ?? toolDraft.tempFrom,
    };
    try { toolResult = fn(); toolError = ''; }
    catch (error) { toolResult = ''; toolError = error.message; }
    renderApp();
  };
  const toolBtn = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = () => toolRun(fn); };
  toolBtn('toolPctBtn', () => {
    const r = extrasMarksCalc(toolDraft.pctPart, toolDraft.pctWhole);
    return `${toolDraft.pctPart} / ${toolDraft.pctWhole} = ${r.pct}% (${r.lost} marks below maximum)`;
  });
  toolBtn('toolAttBtn', () => {
    const r = extrasAttendanceCalc(toolDraft.attAttended, toolDraft.attTotal, toolDraft.attTarget);
    return r.pct === null ? 'No classes recorded yet in these numbers.'
      : `Attendance ${r.pct}% · target ${toolDraft.attTarget}% · ${r.need ? `attend ${r.need} more of the counted classes to reach it` : `you can miss ${r.canMiss} more and stay at target`}`;
  });
  toolBtn('toolAgeBtn', () => {
    const r = extrasAgeCalc(toolDraft.birthDate, plannerTodayKey());
    return `Age ${r.years} years (${r.days} days)`;
  });
  toolBtn('toolCountdownBtn', () => {
    const r = extrasCountdown(toolDraft.countdownDate, plannerTodayKey());
    return `${toolDraft.countdownLabel.trim() || 'Countdown'} · ${toolDraft.countdownDate}: ${r.label}`;
  });
  toolBtn('toolConvBtn', () => `${toolDraft.convValue} ${EXTRAS_UNITS[toolDraft.convFrom].label} = ${extrasConvert(toolDraft.convValue, toolDraft.convFrom, toolDraft.convTo)} ${EXTRAS_UNITS[toolDraft.convTo].label}`);
  toolBtn('toolTempBtn', () => `${toolDraft.tempValue}°${toolDraft.tempFrom.toUpperCase()} = ${extrasTempConvert(toolDraft.tempValue, toolDraft.tempFrom)}°${toolDraft.tempFrom === 'c' ? 'F' : 'C'}`);
  // Finance accounts / recurring / savings
  const finVal = (id) => document.getElementById(id)?.value || '';
  const addFinanceAccountBtn = document.getElementById('addFinanceAccountBtn');
  if (addFinanceAccountBtn) addFinanceAccountBtn.onclick = () => {
    const name = finVal('finAccountName').trim().slice(0, 80);
    const opening = Number(finVal('finAccountOpening') || 0);
    if (!name) { setAppStatus('Give the account a name first.', true); renderApp(); return; }
    if (!Number.isFinite(opening)) { setAppStatus('Opening balance must be a number.', true); renderApp(); return; }
    commit({ ...state, preferences: { ...state.preferences,
      financeAccounts: [...extrasFinanceAccounts(state),
        { id: plannerMakeId('account'), name, type: finVal('finAccountType') || 'cash',
          openingBalance: Math.round(opening * 100) / 100, archived: false }].slice(-30) } },
      'Account added.');
  };
  document.querySelectorAll('[data-finance-account-archive]').forEach((btn) => {
    btn.onclick = () => commit({ ...state, preferences: { ...state.preferences,
      financeAccounts: extrasFinanceAccounts(state).map((a) => a.id === btn.dataset.financeAccountArchive
        ? { ...a, archived: !a.archived } : a) } }, 'Account updated. Entries linked to it are kept.');
  });
  document.querySelectorAll('[data-finance-account-delete]').forEach((btn) => {
    btn.onclick = () => {
      const account = extrasFinanceAccounts(state).find((a) => a.id === btn.dataset.financeAccountDelete);
      if (!account || !window.confirm(`Delete account "${account.name}"? Finance entries stay; they just lose this account label.`)) return;
      commit({ ...state,
        expenses: (state.expenses || []).map((e) => e.accountId === account.id ? { ...e, accountId: '' } : e),
        preferences: { ...state.preferences,
          financeAccounts: extrasFinanceAccounts(state).filter((a) => a.id !== account.id) } },
        'Account deleted. Entries kept.');
    };
  });
  const addFinanceRecurringBtn = document.getElementById('addFinanceRecurringBtn');
  if (addFinanceRecurringBtn) addFinanceRecurringBtn.onclick = () => {
    const item = { id: plannerMakeId('recurring'),
      title: finVal('finRecTitle').trim().slice(0, 200),
      amount: Number(finVal('finRecAmount')), kind: finVal('finRecKind') || 'expense',
      category: finVal('finRecCategory').trim().slice(0, 60),
      dayOfMonth: Number(finVal('finRecDay')), accountId: finVal('finRecAccount'),
      active: true, lastPostedMonth: null };
    if (!item.title || !(item.amount > 0) || !item.category ||
        !Number.isInteger(item.dayOfMonth) || item.dayOfMonth < 1 || item.dayOfMonth > 28) {
      setAppStatus('Recurring needs a title, amount above zero, your category and a day 1–28.', true);
      renderApp(); return;
    }
    item.amount = Math.round(item.amount * 100) / 100;
    commit({ ...state, preferences: { ...state.preferences,
      financeRecurring: [...extrasFinanceRecurring(state), item].slice(-100) } },
      'Recurring entry saved. Nothing posts until you tap Post due.');
  };
  document.querySelectorAll('[data-finance-recurring-toggle]').forEach((btn) => {
    btn.onclick = () => commit({ ...state, preferences: { ...state.preferences,
      financeRecurring: extrasFinanceRecurring(state).map((r) => r.id === btn.dataset.financeRecurringToggle
        ? { ...r, active: r.active === false } : r) } }, 'Recurring updated.');
  });
  document.querySelectorAll('[data-finance-recurring-delete]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this recurring entry? Already-posted finance entries stay.')) return;
      commit({ ...state, preferences: { ...state.preferences,
        financeRecurring: extrasFinanceRecurring(state).filter((r) => r.id !== btn.dataset.financeRecurringDelete) } },
        'Recurring deleted.');
    };
  });
  const postRecurringBtn = document.getElementById('postRecurringBtn');
  if (postRecurringBtn) postRecurringBtn.onclick = () => {
    const todayKey = plannerTodayKey();
    const due = extrasRecurringDue(state, todayKey);
    if (!due.length) { setAppStatus('Nothing due to post this month.', true); renderApp(); return; }
    if (!window.confirm(`Post ${due.length} recurring entr${due.length === 1 ? 'y' : 'ies'} for ${todayKey.slice(0, 7)}?\n\n${due.map((r) => `• ${r.title} ${lifeFormatMoney(r.amount)}`).join('\n')}`)) return;
    let next = state;
    due.forEach((r) => {
      next = addExpense(next, { title: r.title, amount: r.amount, kind: r.kind,
        category: r.category, accountId: r.accountId || '',
        date: `${todayKey.slice(0, 7)}-${String(r.dayOfMonth).padStart(2, '0')}`,
        note: 'Recurring entry posted by you' });
    });
    next = { ...next, preferences: { ...next.preferences,
      financeRecurring: extrasFinanceRecurring(next).map((r) => due.some((d) => d.id === r.id)
        ? { ...r, lastPostedMonth: todayKey.slice(0, 7) } : r) } };
    commit(next, `${due.length} recurring entr${due.length === 1 ? 'y' : 'ies'} posted.`);
  };
  const addFinanceSavingsBtn = document.getElementById('addFinanceSavingsBtn');
  if (addFinanceSavingsBtn) addFinanceSavingsBtn.onclick = () => {
    const goal = { id: plannerMakeId('savings'),
      title: finVal('finSaveTitle').trim().slice(0, 120),
      target: Number(finVal('finSaveTarget')), saved: Number(finVal('finSaveSaved') || 0),
      targetDate: finVal('finSaveDate') || null };
    if (!goal.title || !(goal.target > 0) || !(goal.saved >= 0)) {
      setAppStatus('Savings goal needs a name and a target above zero.', true); renderApp(); return;
    }
    goal.target = Math.round(goal.target * 100) / 100;
    goal.saved = Math.round(goal.saved * 100) / 100;
    commit({ ...state, preferences: { ...state.preferences,
      financeSavings: [...extrasFinanceSavings(state), goal].slice(-50) } }, 'Savings goal added.');
  };
  document.querySelectorAll('[data-savings-add]').forEach((btn) => {
    btn.onclick = () => {
      const input = document.querySelector(`[data-savings-amount="${btn.dataset.savingsAdd}"]`);
      const amount = Number(input?.value);
      if (!(amount > 0)) { setAppStatus('Enter an amount above zero to add.', true); renderApp(); return; }
      commit({ ...state, preferences: { ...state.preferences,
        financeSavings: extrasFinanceSavings(state).map((g) => g.id === btn.dataset.savingsAdd
          ? { ...g, saved: Math.round(((Number(g.saved) || 0) + amount) * 100) / 100 } : g) } },
        'Savings updated.');
    };
  });
  document.querySelectorAll('[data-savings-delete]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this savings goal? Finance entries are not changed.')) return;
      commit({ ...state, preferences: { ...state.preferences,
        financeSavings: extrasFinanceSavings(state).filter((g) => g.id !== btn.dataset.savingsDelete) } },
        'Savings goal deleted.');
    };
  });
  // Recycle bin restore / purge / empty
  document.querySelectorAll('[data-recycle-restore]').forEach((btn) => {
    btn.onclick = () => commit(extrasRecycleRestore(state, btn.dataset.recycleRestore),
      'Restored from Recycle Bin.');
  });
  document.querySelectorAll('[data-recycle-purge]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this item forever? This cannot be undone.')) return;
      commit({ ...state, preferences: { ...state.preferences,
        recycleBin: extrasRecycleItems(state).filter((i) => i.id !== btn.dataset.recyclePurge) } },
        'Deleted forever.');
    };
  });
  const recycleEmptyBtn = document.getElementById('recycleEmptyBtn');
  if (recycleEmptyBtn) recycleEmptyBtn.onclick = () => {
    if (!window.confirm('Empty the Recycle Bin forever? This cannot be undone.')) return;
    commit({ ...state, preferences: { ...state.preferences, recycleBin: [] } },
      'Recycle Bin emptied.');
  };
  // App lock / journal lock (PIN checked against salted hash only)
  const verifyPin = async (pin) => {
    const lock = state.preferences.appLock;
    if (!lock) return true;
    return extrasPinValid(pin) && (await extrasPinHash(pin, lock.salt)) === lock.hash;
  };
  const unlockBtn = document.getElementById('unlockBtn');
  if (unlockBtn) unlockBtn.onclick = async () => {
    const pin = document.getElementById('lockPinInput')?.value || '';
    if (Date.now() < pinLockedUntil) lockError = 'Too many wrong PINs. Wait a few seconds.';
    else if (await verifyPin(pin)) { appUnlocked = true; journalUnlocked = true; lockError = ''; pinFailures = 0; }
    else { pinFailures += 1; if (pinFailures >= 5) pinLockedUntil = Date.now() + Math.min(60000, 5000 * 2 ** (pinFailures - 5)); lockError = 'Wrong PIN. Try again.'; }
    renderApp();
  };
  const lockPinInput = document.getElementById('lockPinInput');
  if (lockPinInput) lockPinInput.onkeydown = (event) => {
    if (event.key === 'Enter') document.getElementById('unlockBtn')?.click();
  };
  const journalUnlockBtn = document.getElementById('journalUnlockBtn');
  if (journalUnlockBtn) journalUnlockBtn.onclick = async () => {
    const pin = document.getElementById('journalPinInput')?.value || '';
    if (await verifyPin(pin)) { journalUnlocked = true; setAppStatus('Journal unlocked for this session.'); }
    else setAppStatus('Wrong PIN for journal lock.', true);
    renderApp();
  };
  const setLockPinBtn = document.getElementById('setLockPinBtn');
  if (setLockPinBtn) setLockPinBtn.onclick = async () => {
    const pin = document.getElementById('lockSetPinInput')?.value || '';
    if (!extrasPinValid(pin)) { setAppStatus('PIN must be 4–8 digits.', true); renderApp(); return; }
    if (!window.confirm('Set this app lock PIN? It cannot be recovered if forgotten. Keep backups exported.')) return;
    try {
      const salt = extrasMakeSalt();
      const hash = await extrasPinHash(pin, salt);
      appUnlocked = true;
      commit({ ...state, preferences: { ...state.preferences, appLock: { salt, hash } } },
        'App lock set. INVICTUS will ask for this PIN when it opens.');
    } catch (error) { setAppStatus(error.message, true); renderApp(); }
  };
  const changeLockPinBtn = document.getElementById('changeLockPinBtn');
  if (changeLockPinBtn) changeLockPinBtn.onclick = async () => {
    const current = document.getElementById('lockSetPinInput')?.value || '';
    const next = document.getElementById('lockNewPinInput')?.value || '';
    if (!(await verifyPin(current))) { setAppStatus('Current PIN is wrong.', true); renderApp(); return; }
    if (!extrasPinValid(next)) { setAppStatus('New PIN must be 4–8 digits.', true); renderApp(); return; }
    const salt = extrasMakeSalt();
    const hash = await extrasPinHash(next, salt);
    commit({ ...state, preferences: { ...state.preferences, appLock: { salt, hash } } },
      'App lock PIN changed.');
  };
  const removeLockPinBtn = document.getElementById('removeLockPinBtn');
  if (removeLockPinBtn) removeLockPinBtn.onclick = async () => {
    const current = document.getElementById('lockSetPinInput')?.value || '';
    if (!(await verifyPin(current))) { setAppStatus('Enter your current PIN to remove the lock.', true); renderApp(); return; }
    if (!window.confirm('Remove app lock and journal lock?')) return;
    commit({ ...state, preferences: { ...state.preferences,
      appLock: null, journalLockEnabled: false } }, 'App lock removed.');
  };
  const lockNowBtn = document.getElementById('lockNowBtn');
  if (lockNowBtn) lockNowBtn.onclick = () => {
    appUnlocked = false; journalUnlocked = false; menuOpen = false; quickAddOpen = false;
    renderApp();
  };
  const journalLockToggleBtn = document.getElementById('journalLockToggleBtn');
  if (journalLockToggleBtn) journalLockToggleBtn.onclick = () => {
    if (!state.preferences.appLock) {
      setAppStatus('Set an app lock PIN first, then journal lock can use it.', true);
      renderApp(); return;
    }
    journalUnlocked = false;
    commit({ ...state, preferences: { ...state.preferences,
      journalLockEnabled: !state.preferences.journalLockEnabled } },
      state.preferences.journalLockEnabled ? 'Journal lock off.' : 'Journal lock on.');
  };
  document.querySelectorAll('[data-ai-history-clear]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Clear the saved AI conversation history on this phone? Notes and other data stay.')) return;
      commit(aiHistoryClear(state), 'AI conversation history cleared.');
    };
  });
  document.querySelectorAll('[data-ai-history-save]').forEach((btn) => {
    btn.onclick = () => {
      const entry = aiHistoryNormalize(state.preferences.aiHistory)
        .find((item) => item.id === btn.dataset.aiHistorySave);
      if (!entry) return;
      commit(addNote(state, {
        title: `INVICTUS AI reply · ${entry.at ? entry.at.slice(0, 10) : 'saved'}`,
        body: entry.text, tags: ['invictus-ai', 'local'],
      }), 'AI reply saved to Notes.');
    };
  });
  const aiPlanTaskBtn = document.getElementById('aiPlanTaskBtn');
  if (aiPlanTaskBtn) aiPlanTaskBtn.onclick = () => {
    const plan = aiStudyPlan(aiScopedState(state), plannerTodayKey());
    if (!plan.sessions.length) return;
    commit(addPlannerTask(state, {
      title: plan.sessions[0].title, kind: 'task',
      dueDate: plannerTodayKey(), priority: 'High',
      subtasks: [`Focus ${plan.sessions[0].minutes} minutes`, 'Check mistakes / mark Done'],
    }), 'First study block added as a task for today.');
  };
  // Step 31 bindings: reschedule + Smart Memory (confirm first).
  const aiRescheduleBtn = document.getElementById('aiRescheduleBtn');
  if (aiRescheduleBtn) aiRescheduleBtn.onclick = () => {
    const todayKey = plannerTodayKey();
    const proposals = aiRescheduleProposals(aiScopedState(state), todayKey);
    if (!proposals.length) return;
    if (!window.confirm(`Move ${proposals.length} overdue item(s) to tomorrow?\n\n${proposals.map((x) => `• ${x.title}`).join('\n')}`)) return;
    commit(aiApplyReschedule(state, proposals.map((x) => x.id),
      plannerAddDays(todayKey, 1)), 'Overdue items moved to tomorrow.');
  };
  const aiMemoryInput = document.getElementById('aiMemoryInput');
  if (aiMemoryInput) aiMemoryInput.oninput = () => { aiMemoryDraft = aiMemoryInput.value; };
  const aiMemoryAddBtn = document.getElementById('aiMemoryAddBtn');
  if (aiMemoryAddBtn) aiMemoryAddBtn.onclick = () => {
    const text = document.getElementById('aiMemoryInput')?.value.trim() || '';
    if (!text) { setAppStatus('Type a preference first.', true); renderApp(); return; }
    if (!window.confirm(`Remember this on this phone only?\n\n“${text}”`)) return;
    aiMemoryDraft = '';
    commit(aiMemoryAdd(state, text), 'Saved to AI Smart Memory on this phone.');
  };
  document.querySelectorAll('[data-ai-memory-edit]').forEach((btn) => {
    btn.onclick = () => {
      const entry = aiMemoryNormalize(state.preferences.aiMemory)
        .find((e) => e.id === btn.dataset.aiMemoryEdit);
      if (!entry) return;
      const text = window.prompt('Edit remembered preference:', entry.text);
      if (text === null || !text.trim()) return;
      commit(aiMemoryEdit(state, entry.id, text), 'AI memory updated.');
    };
  });
  document.querySelectorAll('[data-ai-memory-remove]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Remove this remembered preference?')) return;
      commit(aiMemoryRemove(state, btn.dataset.aiMemoryRemove), 'AI memory entry removed.');
    };
  });
  const aiMemoryClearBtn = document.getElementById('aiMemoryClearBtn');
  if (aiMemoryClearBtn) aiMemoryClearBtn.onclick = () => {
    if (!window.confirm('Clear ALL AI Smart Memory on this phone? Other data stays.')) return;
    commit(aiMemoryClear(state), 'AI Smart Memory cleared.');
  };
  document.querySelectorAll('[data-ai-save]').forEach((btn) => {
    btn.onclick = () => {
      const todayKey = plannerTodayKey();
      const kind = btn.dataset.aiSave;
      let title = ''; let bodyText = ''; let tags = ['invictus-ai', 'local'];
      if (kind === 'plan') {
        title = `Study plan · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiStudyPlanText(aiStudyPlan(aiScopedState(state), todayKey));
      } else if (kind === 'notes-index') {
        title = `Notes index · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiNotesIndexText(aiScopedState(state), todayKey);
      } else if (kind === 'flashcards') {
        title = `Flashcards · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiFlashcards(aiScopedState(state))
          .map((card) => `${card.front}: ${card.back}`).join('\n');
      } else if (kind === 'quiz') {
        title = `Quiz · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiQuiz(aiScopedState(state)).map((question, index) =>
          `Q${index + 1}. ${question.front}\nAnswer: ${question.back}`).join('\n\n');
      } else if (kind === 'revision') {
        title = `Revision schedule · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiRevisionSchedule(aiScopedState(state), todayKey)
          .map((item) => `${item.dateKey} · ${item.minutes} min: ${item.title} (${item.reason})`)
          .join('\n');
      } else if (kind === 'explain') {
        const template = aiExplainTemplate(aiScopedState(state), aiTopicDraft);
        if (!template.topic) { setAppStatus('Type a topic first.', true); renderApp(); return; }
        title = `Explain: ${template.topic}`;
        bodyText = aiExplainNoteText(template);
        tags = ['doubt', 'explain'];
      } else if (kind === 'briefing') {
        title = `Morning briefing · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiMorningBriefing(aiScopedState(state), todayKey).lines.join('\n');
      } else if (kind === 'weekly-review') {
        title = `Weekly review · ${plannerFormatShortDate(todayKey)}`;
        bodyText = aiWeeklyReview(aiScopedState(state), todayKey).lines.join('\n');
      } else if (kind === 'doubt') {
        const template = aiDoubtTemplate(aiScopedState(state), aiDoubtDraft);
        if (!template.question) { setAppStatus('Type your doubt first.', true); renderApp(); return; }
        title = `Doubt: ${template.question.slice(0, 80)}`;
        bodyText = aiDoubtNoteText(template);
        tags = ['doubt'];
      }
      if (!bodyText.trim()) {
        setAppStatus('Nothing to save yet — add real data first.', true);
        renderApp();
        return;
      }
      commit(aiHistoryAppend(addNote(state, { title, body: bodyText, tags }),
        [{ role: 'assistant', featureId: aiFeatureId, text: `Saved to Notes: ${title}` }]),
        'Saved to Notes on this phone.');
    };
  });
  document.querySelectorAll('#downloadProgressReportBtn, #downloadProgressReportBtn2')
    .forEach((btn) => {
      btn.onclick = () => {
        const blob = new Blob([progressReportText(state, plannerTodayKey())],
          { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invictus-progress-report-${plannerTodayKey()}.txt`;
        link.click();
        URL.revokeObjectURL(url);
      };
    });
  const markAllReadBtn = document.getElementById('markAllReadBtn');
  if (markAllReadBtn) markAllReadBtn.onclick = () => commit({
    ...state,
    notifications: state.notifications.map((note) => ({ ...note, read: true })),
  }, 'All notifications marked read.');
  document.querySelectorAll('[data-mark-read]').forEach((btn) => {
    btn.onclick = () => commit({
      ...state,
      notifications: state.notifications.map((note) =>
        note.id === btn.dataset.markRead ? { ...note, read: true } : note),
    }, 'Notification marked read.');
  });
  const clearSavedNotifBtn = document.getElementById('clearSavedNotifBtn');
  if (clearSavedNotifBtn) {
    clearSavedNotifBtn.onclick = () => {
      if (!window.confirm('Clear all saved notifications? Reminders from your records will still be computed.')) return;
      commit({ ...state, notifications: [] }, 'Saved notifications cleared.');
    };
  }
  document.querySelectorAll('[data-notif-open]').forEach((btn) => {
    btn.onclick = () => {
      const item = moreNotificationFeed(state, plannerTodayKey())
        .find((entry) => entry.id === btn.dataset.notifOpen);
      if (!item) { renderApp(); return; }
      if (item.featureId) aiFeatureId = item.featureId;
      activeTab = item.tab;
      activeSectionId = navDefaultSectionId(item.tab);
      pendingFocusId = item.focusId || '';
      menuOpen = false;
      onboardingOpen = false;
      renderApp();
    };
  });
  const requestNotifPermissionBtn =
    document.getElementById('requestNotifPermissionBtn');
  if (requestNotifPermissionBtn) {
    requestNotifPermissionBtn.onclick = async () => {
      try {
        const result = await window.Notification.requestPermission();
        setAppStatus(result === 'granted'
          ? 'Browser permission granted. Background push is still not switched on — reminders show inside INVICTUS.'
          : 'Browser permission was not granted. Reminders still show inside INVICTUS.');
      } catch (error) {
        setAppStatus(`Notification permission could not be asked: ${error.message}`, true);
      }
      renderApp();
    };
  }
  document.onkeydown = (event) => {
    if (event.key === 'Escape' && menuOpen) {
      menuOpen = false;
      renderApp();
      document.getElementById('menuBtn')?.focus();
      return;
    }
    // Step 27: keep Tab inside the modal menu sheet.
    if (event.key === 'Tab' && menuOpen) {
      const sheet = document.querySelector('.menu-sheet');
      if (!sheet) return;
      const focusables = [...sheet.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
  };

  // Step 15 Exams add + Reports actions.
  const addExamBtn = document.getElementById('addExamBtn');
  if (addExamBtn) addExamBtn.onclick = () => {
    const title = document.getElementById('examTitleInput').value.trim();
    const subjectName = document.getElementById('examSubjectSelect').value;
    const ensuredExam = ensureSubjectForSave(state, subjectName);
    const subject = ensuredExam.subject;
    const subjectId = subject?.id || '';
    const date = document.getElementById('examDateInput2').value;
    const time = document.getElementById('examTimeInput').value;
    examDraft = { title, subjectId, subjectName, date, time };
    if (!title) { setAppStatus('Enter the exam name first.', true); renderApp(); return; }
    if (!plannerValidDateKey(date)) { setAppStatus('Choose the real exam date.', true); renderApp(); return; }
    examDraft = { title: '', subjectId: '', subjectName: '', date: '', time: '' };
    commit(addPlannerEvent(ensuredExam.state, {
      title, date, type: 'Exam', startTime: time || null,
      subjectId: subjectId || null, subject: subject ? subject.name : '',
    }), 'Exam saved. It also appears in Planner and Calendar.');
  };
  const downloadReportBtn = document.getElementById('downloadReportBtn');
  if (downloadReportBtn) downloadReportBtn.onclick = () => {
    const text = menuReportText(menuBuildReport(state, plannerTodayKey()));
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invictus-report-${plannerTodayKey()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const shareReportBtn = document.getElementById('shareReportBtn');
  if (shareReportBtn) shareReportBtn.onclick = async () => {
    const message = await shareText('INVICTUS report',
      menuReportText(menuBuildReport(state, plannerTodayKey())),
      `invictus-report-${plannerTodayKey()}.txt`);
    if (message) { setAppStatus(message); renderApp(); }
  };
  const printReportBtn = document.getElementById('printReportBtn');
  if (printReportBtn) printReportBtn.onclick = () => window.print();
  const exportBackupReportBtn = document.getElementById('exportBackupReportBtn');
  if (exportBackupReportBtn) exportBackupReportBtn.onclick = async () => {
    try {
      const exported = await exportBackupJson();
      setAppStatus(`Backup exported. ${exported.warning}`, exported.tooLargeToReimport);
    }
    catch (error) { setAppStatus(`Export failed: ${error.message}`, true); }
    renderApp();
  };

  const reloadExternalBtn = document.getElementById('reloadExternalBtn');
  if (reloadExternalBtn) {
    reloadExternalBtn.onclick = async () => {
      try {
        state = await InvictusDB.loadState();
        confirmedState = state;
        databaseRevision = await InvictusDB.getRevision();
        pendingExternalReload = false;
        setAppStatus('Latest data loaded.');
      } catch (error) {
        setAppStatus(`Reload failed: ${error.message}`, true);
      }
      renderApp();
    };
  }

  if (!state) return;

  document.getElementById('alertsBtn').onclick = () => {
    // Step 16: Alerts opens the real Notifications screen (saved
    // notifications + due reminders), not a placeholder panel.
    menuOpen = false;
    onboardingOpen = false;
    pendingFocusId = '';
    activeTab = 'notifications';
    activeSectionId = 'notifications';
    renderApp();
  };

  document.querySelectorAll('[data-home-tab]').forEach((btn) => {
    btn.onclick = () => {
      menuOpen = false;
      onboardingOpen = false;
      pendingFocusId = '';
      stopVoiceInput();
      if (activeTab !== btn.dataset.homeTab) window.scrollTo?.(0, 0);
      activeTab = btn.dataset.homeTab;
      activeSectionId = navDefaultSectionId(activeTab);
      renderApp();
    };
  });
  document.querySelectorAll('[data-home-grade]').forEach((btn) => {
    btn.onclick = () => {
      selectedSubjectId = btn.dataset.homeGrade;
      openMenuSection(menuSectionById('marksheets'));
    };
  });
  document.querySelectorAll('[data-home-section]').forEach((btn) => {
    btn.onclick = () => openMenuSection(menuSectionById(btn.dataset.homeSection));
  });

  document.querySelectorAll('[data-att-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.attSub,
        date: plannerValidDateKey(attendanceDate) ? attendanceDate : todayDateString(),
        status: 'present',
      }),
      'Attendance saved.'
    );
  });
  document.querySelectorAll('[data-abs-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.absSub,
        date: plannerValidDateKey(attendanceDate) ? attendanceDate : todayDateString(),
        status: 'absent',
      }),
      'Attendance saved.'
    );
  });

  const quickHwBtn = document.getElementById('quickHwBtn');
  if (quickHwBtn) {
    quickHwBtn.onclick = () => {
      const val = document.getElementById('quickHwInput').value;
      if (!val.trim()) {
        setAppStatus('Type the task first, then tap Add.', true); renderApp(); return;
      }
      const tomorrowKey = plannerAddDays(plannerTodayKey(), 1);
      performDbOperation(
        () => InvictusDB.tasks.create({
          subjectId: null,
          subject: 'General',
          title: val.trim(),
          kind: 'task',
          due: tomorrowKey,
          dueDate: tomorrowKey,
          dueTime: null,
          priority: 'Medium',
          done: false,
          starred: false,
          subtasks: [],
        }),
        'Task saved for tomorrow.'
      );
    };
  }

  document.querySelectorAll('[data-toggle-hw]').forEach((btn) => {
    btn.onclick = () => commit(toggleHomeworkTask(state, btn.dataset.toggleHw));
  });

  document.querySelectorAll('[data-widget]').forEach((btn) => {
    btn.onclick = () => {
      const widgets = dashboardWidgetsNormalize(state.preferences.dashboardWidgets);
      const key = btn.dataset.widget;
      commit({ ...state, preferences: { ...state.preferences,
        dashboardWidgets: { ...widgets, [key]: !widgets[key] } } },
        'Dashboard updated. Hidden widgets keep their data.');
    };
  });
  document.querySelectorAll('[data-leave-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.leaveSub, date: plannerValidDateKey(attendanceDate) ? attendanceDate : todayDateString(), status: 'leave',
      }), 'Leave recorded. It does not count in your attendance percentage.');
  });
  const attendanceDateInput = document.getElementById('attendanceDateInput');
  if (attendanceDateInput) attendanceDateInput.onchange = () => {
    if (plannerValidDateKey(attendanceDateInput.value) &&
        attendanceDateInput.value <= plannerTodayKey()) {
      attendanceDate = attendanceDateInput.value;
      setAppStatus(`Attendance date set to ${plannerFormatDate(attendanceDate)}. Tap Present/Absent/Leave/Cancelled to save for that day.`);
    } else setAppStatus('Choose today or a past date for attendance.', true);
    renderApp();
  };
  document.querySelectorAll('[data-cancelled-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.cancelledSub,
        date: plannerValidDateKey(attendanceDate) ? attendanceDate : todayDateString(),
        status: 'cancelled',
      }), 'Cancelled class recorded. It does not count in your percentage.');
  });
  document.querySelectorAll('[data-delete-attendance]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this attendance record? Subject totals will update.')) return;
      performDbOperation(() => InvictusDB.attendance.remove(btn.dataset.deleteAttendance),
        'Attendance record deleted.');
    };
  });
  const subjectSearchInput = document.getElementById('subjectSearchInput');
  if (subjectSearchInput) {
    subjectSearchInput.oninput = (event) => {
      subjectSearchQuery = event.target.value;
      const query = subjectSearchQuery.trim().toLocaleLowerCase();
      document.querySelectorAll('[data-select-sub]').forEach((btn) => {
        const subject = state.subjects.find((item) => item.id === btn.dataset.selectSub);
        btn.style.display = !query || subject?.name.toLocaleLowerCase().includes(query)
          ? ''
          : 'none';
      });
    };
  }

  // Step 28 subject-combination wizard handlers.
  const comboSyncDraft = () => {
    if (!comboDraft) comboDraft = comboDraftFromState();
    const get = (id) => document.getElementById(id)?.value ?? comboDraft[id.replace('combo', '').toLowerCase()] ?? '';
    comboDraft.country = document.getElementById('comboCountry')?.value ?? comboDraft.country;
    comboDraft.board = document.getElementById('comboBoard')?.value ?? comboDraft.board;
    comboDraft.institution = document.getElementById('comboInstitution')?.value ?? comboDraft.institution;
    comboDraft.level = document.getElementById('comboLevel')?.value ?? comboDraft.level;
    comboDraft.stream = document.getElementById('comboStream')?.value ?? comboDraft.stream;
    comboDraft.academicYear = document.getElementById('comboYear')?.value ?? comboDraft.academicYear;
    return comboDraft;
  };
  ['comboCountry', 'comboBoard', 'comboInstitution', 'comboLevel', 'comboStream', 'comboYear']
    .forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.onchange = () => { comboSyncDraft(); renderApp(); };
    });
  const comboSearchEl = document.getElementById('comboSearch');
  if (comboSearchEl) comboSearchEl.oninput = (e) => {
    comboSyncDraft(); comboSearchQuery = e.target.value;
    const q = subjectNormalizeName(comboSearchQuery);
    document.querySelectorAll('[data-combo-pick]').forEach((box) => {
      box.closest('.combo-row').style.display =
        !q || subjectNormalizeName(box.dataset.comboPick).includes(q) ? '' : 'none';
    });
  };
  const comboToggleAll = document.getElementById('comboToggleAll');
  if (comboToggleAll) comboToggleAll.onclick = () => {
    comboSyncDraft(); comboShowAllStreams = !comboShowAllStreams; renderApp();
  };
  document.querySelectorAll('[data-combo-pick]').forEach((box) => {
    box.onchange = () => {
      comboSyncDraft();
      const name = box.dataset.comboPick;
      if (box.checked) {
        if (!comboDraft.picks.some((p) => subjectNormalizeName(p.name) === subjectNormalizeName(name))) {
          comboDraft.picks.push({ name, category: box.dataset.comboCategory || '', selectionType: 'optional' });
        }
      } else {
        comboDraft.picks = comboDraft.picks.filter(
          (p) => subjectNormalizeName(p.name) !== subjectNormalizeName(name));
      }
      renderApp();
    };
  });
  document.querySelectorAll('[data-combo-type]').forEach((sel) => {
    sel.onchange = () => {
      comboSyncDraft();
      const pick = comboDraft.picks.find(
        (p) => subjectNormalizeName(p.name) === subjectNormalizeName(sel.dataset.comboType));
      if (pick) pick.selectionType = sel.value;
      renderApp();
    };
  });
  document.querySelectorAll('[data-combo-remove-custom]').forEach((btn) => {
    btn.onclick = () => {
      comboSyncDraft();
      comboDraft.picks = comboDraft.picks.filter(
        (p) => subjectNormalizeName(p.name) !== subjectNormalizeName(btn.dataset.comboRemoveCustom));
      renderApp();
    };
  });
  const comboAddCustom = document.getElementById('comboAddCustom');
  if (comboAddCustom) comboAddCustom.onclick = () => {
    comboSyncDraft();
    const name = document.getElementById('comboCustomName').value.trim();
    if (!name) { setAppStatus('Type the custom subject name first.', true); renderApp(); return; }
    if (comboDraft.picks.some((p) => subjectNormalizeName(p.name) === subjectNormalizeName(name))) {
      setAppStatus(`"${name}" is already in your combination.`, true); renderApp(); return;
    }
    comboDraft.picks.push({ name, category: 'Custom',
      selectionType: document.getElementById('comboCustomType').value });
    setAppStatus(`Custom subject "${name}" added — tap Save my combination to keep it.`);
    renderApp();
  };
  const comboSave = document.getElementById('comboSave');
  if (comboSave) comboSave.onclick = () => {
    comboSyncDraft();
    const result = subjectApplyCombination(state, comboDraft,
      () => `subject-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
    if (result.errors.length) {
      setAppStatus(result.errors.join(' '), true); renderApp(); return;
    }
    comboDraft = null;
    commit(result.state,
      `Subject combination saved: ${result.subjectIds.length} subjects.` +
      (result.archivedCount ? ` ${result.archivedCount} removed subject(s) archived with history preserved.` : ''));
  };
  const comboRecommend = document.getElementById('comboRecommend');
  if (comboRecommend) comboRecommend.onclick = () => {
    comboSyncDraft(); comboShowRecommendations = !comboShowRecommendations; renderApp();
  };
  const comboExport = document.getElementById('comboExport');
  if (comboExport) comboExport.onclick = async () => {
    const text = JSON.stringify(subjectCombinationExport(state), null, 2);
    const message = await shareText('INVICTUS subject combination', text,
      'invictus-subject-combination.json');
    if (message) { setAppStatus(message); renderApp(); }
  };
  const comboImport = document.getElementById('comboImport');
  if (comboImport) comboImport.onchange = async () => {
    const file = comboImport.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setAppStatus('That combination file is too large (max 1 MB).', true); renderApp(); return;
    }
    const parsed = subjectParseCombinationImport(await file.text());
    if (parsed.errors.length) {
      setAppStatus(parsed.errors.join(' '), true); renderApp(); return;
    }
    comboDraft = parsed.draft;
    setAppStatus('Combination imported into the wizard. Review it, then tap Save my combination.');
    renderApp();
  };
  const comboArchiveYear = document.getElementById('comboArchiveYear');
  if (comboArchiveYear) comboArchiveYear.onclick = () => {
    const year = document.getElementById('comboNewYear').value.trim();
    const level = document.getElementById('comboNewLevel').value;
    if (!window.confirm('Archive this academic year? Subjects and all history stay saved; you can restore any subject.')) return;
    const result = subjectArchiveYear(state, { academicYear: year, level });
    comboDraft = null;
    commit(result.state,
      `Academic year archived: ${result.archivedCount} subject(s) preserved. Build the new combination above.`);
  };
  document.querySelectorAll('[data-combo-archive]').forEach((btn) => {
    btn.onclick = () => {
      const subject = state.subjects.find((s) => s.id === btn.dataset.comboArchive);
      if (!subject || !window.confirm(`Archive ${subject.name}? History is preserved.`)) return;
      commit(setSubjectArchived(state, subject.id, true),
        `${subject.name} archived. Its history is preserved.`);
    };
  });

  const addSubBtn = document.getElementById('addSubjectBtn');
  if (addSubBtn) {
    addSubBtn.onclick = async () => {
      const val = subjectResolveCatalogueName(
        document.getElementById('newSubjectInput').value.trim());
      if (!val) {
        setAppStatus('Search or type the subject name first, then tap Add.', true); renderApp(); return;
      }
      const existing = state.subjects.find((x) =>
        subjectNormalizeName(x.name) === subjectNormalizeName(val));
      if (existing) {
        selectedSubjectId = existing.id;
        setAppStatus(`${existing.name} is already in My Subjects.`);
        renderApp(); return;
      }
      const entry = subjectCatalogueEntry(val);
      const created = await performDbOperation(
        () => InvictusDB.subjects.create({ name: val, category: entry?.category || 'Custom' }),
        'Subject saved.'
      );
      if (created) {
        selectedSubjectId = created.id;
        renderApp();
      }
    };
  }

  document.querySelectorAll('[data-select-sub]').forEach((btn) => {
    btn.onclick = () => {
      selectedSubjectId = btn.dataset.selectSub;
      renderApp();
    };
  });

  const renameSubjectBtn = document.getElementById('renameSubjectBtn');
  if (renameSubjectBtn) {
    renameSubjectBtn.onclick = () => {
      const name = document.getElementById('renameSubjectInput').value.trim();
      if (!name) return;
      performDbOperation(
        () => InvictusDB.subjects.update(selectedSubjectId, { name }),
        'Subject renamed.'
      );
    };
  }

  const deleteSubjectBtn = document.getElementById('deleteSubjectBtn');
  if (deleteSubjectBtn) {
    deleteSubjectBtn.onclick = () => {
      const subject = state.subjects.find((item) => item.id === selectedSubjectId);
      if (!subject) return;
      if (subject.archived) {
        commit(setSubjectArchived(state, subject.id, false),
          `${subject.name} restored with its full history.`);
        return;
      }
      const confirmed = window.confirm(
        `Archive ${subject.name}?\n\nNothing is deleted: ` +
        `${(subject.marks || []).length} marks, ${(subject.chapters || []).length} chapters, ` +
        `attendance, tasks and timetable links all stay saved. ` +
        `You can restore the subject any time.`);
      if (!confirmed) return;
      commit(setSubjectArchived(state, subject.id, true),
        `${subject.name} archived. Its history is preserved.`);
    };
  }
  const saveSubjectDetailsBtn = document.getElementById('saveSubjectDetailsBtn');
  if (saveSubjectDetailsBtn) {
    saveSubjectDetailsBtn.onclick = () => {
      const maxV = Number(document.getElementById('subMaxMarksInput').value);
      const passV = document.getElementById('subPassMarksInput').value;
      if (passV !== '' && maxV > 0 && Number(passV) > maxV) {
        setAppStatus('Passing marks cannot be more than maximum marks.', true); renderApp(); return;
      }
      commit(updateSubjectDetails(state, selectedSubjectId, {
      code: document.getElementById('subCodeInput').value,
      category: document.getElementById('subCategoryInput').value,
      teacher: document.getElementById('subTeacherInput').value,
      credits: document.getElementById('subCreditsInput').value,
      description: document.getElementById('subDescriptionInput').value,
      stream: document.getElementById('subStreamInput').value,
      board: document.getElementById('subBoardInput').value,
      classYear: document.getElementById('subClassYearInput').value,
      semester: document.getElementById('subSemesterInput').value,
      maxMarks: document.getElementById('subMaxMarksInput').value,
      passMarks: document.getElementById('subPassMarksInput').value,
      targetMarks: document.getElementById('subTargetMarksInput').value,
      examType: document.getElementById('subExamTypeInput').value,
      selectionType: document.getElementById('subSelectionTypeInput').value,
      note: document.getElementById('subNoteInput').value,
      }), 'Subject details saved.');
    };
  }
  const shareMarksBtn = document.getElementById('shareMarksBtn');
  if (shareMarksBtn) {
    shareMarksBtn.onclick = async () => {
      const subject = state.subjects.find((item) => item.id === selectedSubjectId);
      if (!subject) return;
      const bands = parseGradingBands(state.preferences.gradingBands || '').bands;
      const message = await shareText(`INVICTUS marks — ${subject.name}`,
        subjectShareText(subject, bands),
        `invictus-marks-${subject.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`);
      if (message) { setAppStatus(message); renderApp(); }
    };
  }

  document.querySelectorAll('[data-interval]').forEach((btn) => {
    btn.onclick = () => {
      academicIntervalKey = btn.dataset.interval;
      renderApp();
    };
  });

  document.querySelectorAll('[data-analytics-period]').forEach((btn) => {
    btn.onclick = () => {
      progressPeriod = analyticsValidPeriod(btn.dataset.analyticsPeriod);
      renderApp();
    };
  });

  const calcTargetBtn = document.getElementById('calcTargetBtn');
  if (calcTargetBtn) {
    calcTargetBtn.onclick = () => {
      targetCalc = {
        targetPct: document.getElementById('targetPctInput').value,
        currentScore: document.getElementById('targetCurrentScoreInput').value,
        currentMax: document.getElementById('targetCurrentMaxInput').value,
        remainingMax: document.getElementById('targetRemainingMaxInput').value,
        result: null, error: '', touched: true,
      };
      targetCalc.result = calcTargetMarks(targetCalc);
      if (!targetCalc.result) {
        targetCalc.error = 'Check the numbers: target must be 1–100%, scored cannot be more than the maximum so far, and remaining marks cannot be negative.';
      }
      renderApp();
    };
  }

  const saveAttendanceThresholdBtn = document.getElementById('saveAttendanceThresholdBtn');
  if (saveAttendanceThresholdBtn) {
    saveAttendanceThresholdBtn.onclick = () => {
      const value = Number(document.getElementById('attendanceThresholdInput').value);
      if (!Number.isFinite(value) || value <= 0 || value > 100) {
        setAppStatus('Enter an attendance threshold between 1 and 100%.', true);
        renderApp();
        return;
      }
      commit({
        ...state,
        preferences: { ...state.preferences, attendanceThresholdPct: value },
      }, 'Attendance threshold saved.');
    };
  }

  const saveGradingBtn = document.getElementById('saveGradingBtn');
  if (saveGradingBtn) {
    saveGradingBtn.onclick = () => {
      const text = document.getElementById('gradingBandsInput').value;
      const parsed = parseGradingBands(text);
      gradingDraft = text;
      if (!parsed.bands.length || parsed.errors.length) {
        setAppStatus(parsed.errors[0] ||
          'Add at least one band, e.g. 90 A+ 4. Nothing was saved.', true);
        renderApp();
        return;
      }
      gradingDraft = null;
      commit({ ...state, preferences: { ...state.preferences, gradingBands: text.trim() } },
        'Your grading rule saved. Grades now use only your bands.');
    };
  }
  const clearGradingBtn = document.getElementById('clearGradingBtn');
  if (clearGradingBtn) {
    clearGradingBtn.onclick = () => {
      gradingDraft = null;
      commit({ ...state, preferences: { ...state.preferences, gradingBands: '' } },
        'Grading rule cleared. Percentages only again.');
    };
  }
  document.querySelectorAll('[data-att-month]').forEach((btn) => {
    btn.onclick = () => {
      const action = btn.dataset.attMonth;
      attendanceMonth = action === 'today'
        ? plannerMonthKey(plannerTodayKey())
        : plannerShiftMonth(attendanceMonth, action === 'prev' ? -1 : 1);
      renderApp();
    };
  });

  const saveMarkBtn = document.getElementById('saveMarkBtn');
  if (saveMarkBtn) {
    saveMarkBtn.onclick = () => {
      const exam = document.getElementById('examNameInput').value;
      const score = document.getElementById('examScoreInput').value;
      const max = document.getElementById('examMaxInput').value || '100';
      const date = document.getElementById('examDateInput').value;
      if (score === '' || !(Number(max) > 0) || Number(score) < 0 || Number(score) > Number(max)) {
        setAppStatus('Enter a score between 0 and the maximum marks.', true);
        renderApp();
        return;
      }
      targetCalc.touched = false;
      const markPatch = { exam, score, max, date: date || null,
        type: document.getElementById('examTypeSelect')?.value,
        weight: document.getElementById('examWeightInput')?.value };
      if (editingMarkId) {
        const id = editingMarkId; editingMarkId = '';
        commit(updateExamScore(state, selectedSubjectId, id, markPatch), 'Mark updated.');
      } else {
        commit(addExamScore(state, selectedSubjectId, exam, score, max, date || null, markPatch), 'Mark saved.');
      }
    };
  }

  const addChapterBtn = document.getElementById('addChapterBtn');
  if (addChapterBtn) {
    addChapterBtn.onclick = () => {
      const title = document.getElementById('chapterTitleInput').value;
      if (!title.trim()) {
        setAppStatus('Type the chapter name first, then tap Add.', true); renderApp(); return;
      }
      commit(addChapterToSubject(state, selectedSubjectId, title, false), 'Chapter added.');
    };
  }

  document.querySelectorAll('[data-toggle-ch]').forEach((btn) => {
    btn.onclick = () => commit(toggleChapterStatus(state, selectedSubjectId, btn.dataset.toggleCh));
  });
  document.querySelectorAll('[data-edit-mark]').forEach((btn) => {
    btn.onclick = () => {
      const subject = state.subjects.find((s) => s.id === selectedSubjectId);
      const mark = subject?.marks.find((m) => m.id === btn.dataset.editMark);
      if (!mark) return;
      editingMarkId = mark.id; renderApp();
      const set = (id, value) => { const el = document.getElementById(id); if (el) el.value = value ?? ''; };
      set('examNameInput', mark.exam); set('examScoreInput', mark.score);
      set('examMaxInput', mark.max); set('examDateInput', getAssessmentDateKey(mark) || '');
      set('examTypeSelect', mark.type || 'custom'); set('examWeightInput', mark.weight || 1);
      document.getElementById('examNameInput')?.focus();
    };
  });
  const cancelEditMarkBtn = document.getElementById('cancelEditMarkBtn');
  if (cancelEditMarkBtn) cancelEditMarkBtn.onclick = () => { editingMarkId = ''; renderApp(); };
  document.querySelectorAll('[data-delete-mark]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this mark? Averages will update.')) return;
      if (editingMarkId === btn.dataset.deleteMark) editingMarkId = '';
      commit(deleteExamScore(state, selectedSubjectId, btn.dataset.deleteMark), 'Mark deleted.');
    };
  });
  document.querySelectorAll('[data-rename-ch]').forEach((btn) => {
    btn.onclick = () => {
      const subject = state.subjects.find((s) => s.id === selectedSubjectId);
      const chapter = subject?.chapters.find((c) => c.id === btn.dataset.renameCh);
      const title = window.prompt('Chapter name', chapter?.title || '');
      if (title === null) return;
      if (!title.trim()) { setAppStatus('Chapter name cannot be empty.', true); renderApp(); return; }
      commit(renameChapter(state, selectedSubjectId, btn.dataset.renameCh, title), 'Chapter renamed.');
    };
  });
  document.querySelectorAll('[data-delete-ch]').forEach((btn) => {
    btn.onclick = () => {
      if (!window.confirm('Delete this chapter?')) return;
      commit(deleteChapter(state, selectedSubjectId, btn.dataset.deleteCh), 'Chapter deleted.');
    };
  });

  const noteArea = document.getElementById('subjectNoteArea');
  if (noteArea) {
    // Step 27: skipRender so blur-save does not eat the next tap.
    noteArea.onchange = (e) => commit(
      updateSubjectNote(state, selectedSubjectId, e.target.value), '', { skipRender: true });
  }

  const capturePlannerDraft = () => {
    const titleInput = document.getElementById('plannerTitleInput');
    if (!titleInput) return;
    plannerDraft = {
      title: titleInput.value,
      date: document.getElementById('plannerDateInput')?.value || '',
      time: document.getElementById('plannerTimeInput')?.value || '',
      endTime: document.getElementById('plannerEndTimeInput')?.value || '',
      subjectName: document.getElementById('plannerSubjectSelect')?.value || '',
      subjectId: '',
      priority: document.getElementById('plannerPrioritySelect')?.value || 'Medium',
      subtasks: document.getElementById('plannerSubtasksInput')?.value || '',
      room: document.getElementById('plannerRoomInput')?.value || plannerDraft.room || '',
      teacher: document.getElementById('plannerTeacherInput')?.value || plannerDraft.teacher || '',
      classKind: document.getElementById('plannerClassKindSelect')?.value || plannerDraft.classKind || 'class',
      classRecurrence: document.getElementById('plannerClassRecurrenceSelect')?.value || plannerDraft.classRecurrence || 'weekly',
      taskRecurrence: document.getElementById('plannerTaskRecurrenceSelect')?.value || plannerDraft.taskRecurrence || 'none',
    };
  };

  const plannerAddBtn = document.getElementById('plannerAddBtn');
  if (plannerAddBtn) {
    plannerAddBtn.onclick = () => {
      if (plannerQuickOpen) capturePlannerDraft();
      plannerQuickOpen = !plannerQuickOpen;
      renderApp();
    };
  }
  document.querySelectorAll('[data-planner-add]').forEach((btn) => {
    btn.onclick = () => {
      plannerQuickType = btn.dataset.plannerAdd;
      plannerDraft = { ...plannerDraft, date: plannerSelectedDate };
      plannerQuickOpen = true;
      renderApp();
    };
  });
  const plannerCancelBtn = document.getElementById('plannerCancelBtn');
  if (plannerCancelBtn) {
    plannerCancelBtn.onclick = () => {
      capturePlannerDraft();
      plannerEditing = null;
      plannerQuickOpen = false;
      renderApp();
    };
  }
  document.querySelectorAll('[data-quick-type]').forEach((btn) => {
    btn.onclick = () => {
      capturePlannerDraft();
      plannerQuickType = btn.dataset.quickType;
      if (plannerEditing && plannerEditing.type !== plannerQuickType) plannerEditing = null;
      renderApp();
    };
  });
  const readAttachment = async (file) => {
    const error = attachmentFileError(file);
    if (error) throw new Error(error);
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const clean = attachmentClean({ name: file.name, type: file.type, dataUrl });
    if (!clean) throw new Error('That attachment could not be stored safely on this device.');
    return clean;
  };
  const plannerAttachmentInput = document.getElementById('plannerAttachmentInput');
  if (plannerAttachmentInput) {
    plannerAttachmentInput.onchange = async (event) => {
      const [file] = event.target.files || []; event.target.value = '';
      if (!file) return;
      capturePlannerDraft();
      try { plannerAttachment = await readAttachment(file); setAppStatus('Attachment ready. It stays on this device.'); }
      catch (error) { plannerAttachment = null; setAppStatus(error.message, true); }
      renderApp();
    };
  }
  const plannerSearchInput = document.getElementById('plannerSearchInput');
  const applyPlannerSearch = () => {
    const needle = plannerSearchQuery.trim().toLocaleLowerCase();
    document.querySelectorAll('[data-planner-row]').forEach((row) => {
      row.style.display = !needle || (row.dataset.plannerRow || '').includes(needle) ? '' : 'none';
    });
  };
  if (plannerSearchInput) {
    plannerSearchInput.oninput = () => {
      plannerSearchQuery = plannerSearchInput.value;
      applyPlannerSearch();
    };
    // Step 27: re-apply after any re-render (star, filter, save).
    applyPlannerSearch();
  }
  const plannerPrioritySelect = document.getElementById('plannerPriorityFilterSelect');
  if (plannerPrioritySelect) {
    plannerPrioritySelect.onchange = () => { plannerPriorityFilter = plannerPrioritySelect.value; renderApp(); };
  }
  const plannerSaveBtn = document.getElementById('plannerSaveBtn');
  if (plannerSaveBtn) {
    plannerSaveBtn.onclick = () => {
      capturePlannerDraft();
      const { title, date, time, endTime, priority, subtasks } = plannerDraft;
      const ensured = ensureSubjectForSave(state, plannerDraft.subjectName || subjectNameForId(plannerDraft.subjectId));
      const baseState = ensured.state;
      const subject = ensured.subject;
      const fail = (message) => { setAppStatus(message, true); renderApp(); };
      if (!title.trim()) return fail('Give it a title first.');
      if (time && endTime && endTime <= time) {
        return fail('End time must be after the start time.');
      }
      let nextState = null;
      let message = '';
      const editing = plannerEditing;
      if (plannerIsTaskType(plannerQuickType)) {
        const taskInput = {
          kind: plannerQuickType,
          title,
          subjectId: subject?.id || null,
          subject: subject?.name || 'General',
          dueDate: date || null,
          dueTime: time || null,
          priority,
          subtasks: subtasks.split('\n'),
          recurrence: plannerDraft.taskRecurrence,
          attachment: plannerAttachment,
        };
        nextState = editing ? updatePlannerItem(baseState, editing.type, editing.id, taskInput)
          : addPlannerTask(baseState, taskInput);
        message = editing ? 'Changes saved.' : `${plannerTypeLabel(plannerQuickType)} saved.`;
      } else if (plannerQuickType === 'event') {
        if (!plannerValidDateKey(date)) return fail('Choose a real date for the event.');
        const eventInput = { title, date, type: 'Event', startTime: time || null, endTime: endTime || null };
        nextState = editing ? updatePlannerItem(state, 'event', editing.id, eventInput)
          : addPlannerEvent(state, eventInput);
        message = editing ? 'Changes saved.' : 'Event saved.';
      } else {
        if (!plannerValidDateKey(date)) return fail('Choose the weekday for this class.');
        if (!plannerValidTime(time)) return fail('Choose a start time for this class.');
        const classInput = {
          title,
          subjectId: subject?.id || null,
          tag: subject?.name || 'Class',
          dayOfWeek: plannerDraft.classRecurrence === 'once' ? null : plannerWeekday(date),
          date: plannerDraft.classRecurrence === 'once' ? date : null,
          startTime: time,
          endTime: endTime || null,
          room: plannerDraft.room, teacher: plannerDraft.teacher,
          kind: plannerDraft.classKind, recurrence: plannerDraft.classRecurrence,
        };
        nextState = editing ? updatePlannerItem(baseState, 'class', editing.id, classInput)
          : addPlannerClass(baseState, classInput);
        message = editing ? 'Changes saved.' : plannerDraft.classRecurrence === 'daily' ? 'Saved for every day.' : plannerDraft.classRecurrence === 'once' ? 'Saved for that date only.' : `Class saved for every ${PLANNER_WEEKDAYS[plannerWeekday(date)]}.`;
      }
      plannerDraft = { title: '', date: '', time: '', endTime: '', subjectId: '', subjectName: '', priority: 'Medium', subtasks: '', room: '', teacher: '', classKind: 'class', classRecurrence: 'weekly', taskRecurrence: 'none' };
      plannerAttachment = null;
      plannerEditing = null;
      plannerQuickOpen = false;
      if (plannerValidDateKey(date)) {
        plannerSelectedDate = date;
        plannerMonth = plannerMonthKey(date);
      }
      commit(nextState, message);
    };
  }

  document.querySelectorAll('[data-planner-view]').forEach((btn) => {
    btn.onclick = () => { plannerView = btn.dataset.plannerView; renderApp(); };
  });
  document.querySelectorAll('[data-cal-nav]').forEach((btn) => {
    btn.onclick = () => {
      const todayKey = plannerTodayKey();
      if (btn.dataset.calNav === 'today') {
        plannerSelectedDate = todayKey;
        plannerMonth = plannerMonthKey(todayKey);
      } else {
        plannerMonth = plannerShiftMonth(
          plannerMonth || plannerMonthKey(todayKey),
          btn.dataset.calNav === 'next' ? 1 : -1
        );
      }
      renderApp();
    };
  });
  document.querySelectorAll('[data-cal-date]').forEach((btn) => {
    btn.onclick = () => {
      plannerSelectedDate = btn.dataset.calDate;
      plannerMonth = plannerMonthKey(plannerSelectedDate);
      renderApp();
    };
  });
  document.querySelectorAll('[data-planner-filter]').forEach((btn) => {
    btn.onclick = () => {
      plannerFilter = btn.dataset.plannerFilter;
      renderApp();
    };
  });
  document.querySelectorAll('[data-star-task]').forEach((btn) => {
    btn.onclick = () => commit(togglePlannerStar(state, btn.dataset.starTask));
  });
  document.querySelectorAll('[data-toggle-subtask]').forEach((btn) => {
    btn.onclick = () => {
      const value = btn.dataset.toggleSubtask;
      const splitAt = value.lastIndexOf(':');
      commit(togglePlannerSubtask(state, value.slice(0, splitAt), value.slice(splitAt + 1)));
    };
  });
  document.querySelectorAll('[data-add-subtask]').forEach((btn) => {
    btn.onclick = () => {
      const input = document.getElementById(`subtaskInput-${btn.dataset.addSubtask}`);
      const title = input?.value || '';
      if (!title.trim()) return;
      commit(addPlannerSubtask(state, btn.dataset.addSubtask, title), 'Subtask saved.');
    };
  });
  document.querySelectorAll('[data-edit-planner]').forEach((btn) => {
    btn.onclick = () => {
      const value = btn.dataset.editPlanner;
      const splitAt = value.indexOf(':');
      const type = value.slice(0, splitAt); const id = value.slice(splitAt + 1);
      const item = plannerUnifiedItems(state, 'all', plannerTodayKey())
        .find((entry) => entry.type === type && entry.id === id);
      if (!item) return;
      const raw = item.raw || {};
      plannerEditing = { type, id };
      plannerQuickType = type;
      plannerQuickOpen = true;
      plannerAttachment = raw.attachment || null;
      plannerDraft = {
        title: raw.title || '',
        date: type === 'class'
          ? (plannerValidDateKey(raw.date) ? raw.date
            : plannerAddDays(plannerTodayKey(), ((raw.dayOfWeek ?? plannerWeekday(plannerTodayKey())) - plannerWeekday(plannerTodayKey()) + 7) % 7))
          : (item.dateKey || ''),
        time: raw.startTime || raw.dueTime || '',
        endTime: raw.endTime || '',
        subjectId: raw.subjectId || '',
        priority: raw.priority || 'Medium',
        subtasks: plannerSubtasks(raw).map((s) => s.title).join('\n'),
        room: raw.room || '', teacher: raw.teacher || '',
        classKind: raw.kind === 'break' ? 'break' : 'class',
        classRecurrence: raw.recurrence && ['weekly','daily','once'].includes(raw.recurrence) ? raw.recurrence : 'weekly',
        taskRecurrence: raw.recurrence && TASK_RECURRENCES.includes(raw.recurrence) ? raw.recurrence : 'none',
      };
      renderApp();
      document.getElementById('plannerTitleInput')?.focus();
    };
  });
  document.querySelectorAll('[data-delete-planner]').forEach((btn) => {
    btn.onclick = () => {
      const value = btn.dataset.deletePlanner;
      const splitAt = value.indexOf(':');
      const type = value.slice(0, splitAt);
      const id = value.slice(splitAt + 1);
      const item = plannerUnifiedItems(state, 'all', plannerTodayKey())
        .find((entry) => entry.type === type && entry.id === id);
      if (!item) return;
      if (!window.confirm(`Delete ${plannerTypeLabel(type).toLowerCase()} "${item.title}"?${type !== 'class' && type !== 'event' ? ' It will wait in the Recycle Bin.' : ''}`)) return;
      const deleted = deletePlannerItem(state, type, id);
      const rawTask = (state.homework || []).find((task) => task.id === id);
      commit(rawTask ? extrasRecycleAdd(deleted, 'task', rawTask, rawTask.title) : deleted,
        rawTask ? 'Moved to Recycle Bin.' : 'Deleted.');
    };
  });

  document.querySelectorAll('[data-assistant-panel]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      assistantPanel = btn.dataset.assistantPanel;
      renderApp();
    };
  });
  document.querySelectorAll('[data-assistant-quick-note]').forEach((btn) => {
    btn.onclick = () => document.getElementById('quickCreateInput')?.focus();
  });
  // Step 14 chat home bindings
  const chatSearchInput = document.getElementById('chatSearchInput');
  if (chatSearchInput) {
    chatSearchInput.oninput = (event) => {
      chatSearchQuery = event.target.value;
      const results = document.getElementById('chatSearchResults');
      if (results) results.innerHTML = chatSearchResultsHtml(chatSearchQuery);
    };
  }
  const chatHome = document.querySelector('.chat-home');
  if (chatHome) {
    chatHome.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-chat-open]');
      if (opener) openChatItem(opener.dataset.chatOpen);
    });
  }
  document.querySelectorAll('[data-chat-command]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      runAssistantCommand(btn.dataset.chatCommand);
    };
  });
  document.querySelectorAll('[data-chat-clear]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      chatThread = [];
      assistantReply = '';
      renderApp();
    };
  });
  document.querySelectorAll('[data-chat-tag]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      noteTagFilter = noteTagFilter === btn.dataset.chatTag
        ? '' : btn.dataset.chatTag;
      renderApp();
      document.getElementById('noteList')?.scrollIntoView({ behavior: 'smooth' });
    };
  });
  const voiceOrbBtn = document.getElementById('voiceOrbBtn');
  if (voiceOrbBtn) voiceOrbBtn.onclick = toggleVoiceInput;
  const assistantMicBtn = document.getElementById('assistantMicBtn');
  if (assistantMicBtn) assistantMicBtn.onclick = toggleVoiceInput;

  const assistantSendBtn = document.getElementById('assistantSendBtn');
  if (assistantSendBtn) {
    const sendAssistant = () => {
      captureNoteDrafts();
      runAssistantCommand(document.getElementById('assistantInput')?.value || '');
    };
    assistantSendBtn.onclick = sendAssistant;
    document.getElementById('assistantInput').onkeydown = (event) => {
      if (event.key === 'Enter') sendAssistant();
    };
  }

  const newNoteBtn = document.getElementById('newNoteBtn');
  if (newNoteBtn) {
    newNoteBtn.onclick = () => {
      editingNoteId = '';
      noteDraft = { title: '', body: '', tags: '', subjectId: '', subjectName: '', pinned: false };
      renderApp();
      document.getElementById('noteTitleInput')?.focus();
    };
  }
  const quickCreateNoteBtn = document.getElementById('quickCreateNoteBtn');
  if (quickCreateNoteBtn) {
    quickCreateNoteBtn.onclick = () => {
      const text = document.getElementById('quickCreateInput')?.value.trim() || '';
      if (!text) {
        setAppStatus('Type something first, then save it as a note or task.', true);
        renderApp();
        return;
      }
      captureNoteDrafts();
      quickCreateDraft = '';
      commit(addNote(state, { title: text, body: '', kind: 'quick' }),
        'Quick note saved.');
    };
  }
  const quickCreateTaskBtn = document.getElementById('quickCreateTaskBtn');
  if (quickCreateTaskBtn) {
    quickCreateTaskBtn.onclick = () => {
      const text = document.getElementById('quickCreateInput')?.value.trim() || '';
      if (!text) {
        setAppStatus('Type something first, then save it as a note or task.', true);
        renderApp();
        return;
      }
      captureNoteDrafts();
      quickCreateDraft = '';
      commit(addPlannerTask(state, {
        kind: 'task', title: text, dueDate: plannerTodayKey(),
        subject: 'General', priority: 'Medium',
      }), 'Task saved for today.');
    };
  }
  const dailyNoteDateInput = document.getElementById('dailyNoteDateInput');
  if (dailyNoteDateInput) {
    dailyNoteDateInput.onchange = () => {
      captureNoteDrafts();
      if (plannerValidDateKey(dailyNoteDateInput.value)) {
        dailyNoteDate = dailyNoteDateInput.value;
        dailyDraft = '';
        dailyDraftTouched = false;
      }
      renderApp();
    };
  }
  document.querySelectorAll('[data-daily-date]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      dailyNoteDate = btn.dataset.dailyDate;
      dailyDraft = '';
      dailyDraftTouched = false;
      renderApp();
    };
  });
  const saveDailyNoteBtn = document.getElementById('saveDailyNoteBtn');
  if (saveDailyNoteBtn) {
    saveDailyNoteBtn.onclick = () => {
      const body = document.getElementById('dailyNoteInput')?.value.trim() || '';
      if (!body) {
        setAppStatus('Write your daily note first.', true);
        renderApp();
        return;
      }
      captureNoteDrafts();
      dailyDraft = '';
      dailyDraftTouched = false;
      commit(upsertDailyNote(state, dailyNoteDate, body), 'Daily note saved.');
    };
  }
  const noteAttachmentInput = document.getElementById('noteAttachmentInput');
  if (noteAttachmentInput) {
    noteAttachmentInput.onchange = async (event) => {
      const [file] = event.target.files || []; event.target.value = '';
      if (!file) return;
      captureNoteDrafts();
      try {
        const error = attachmentFileError(file);
        if (error) throw new Error(error);
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject; reader.readAsDataURL(file);
        });
        noteAttachment = attachmentClean({ name: file.name, type: file.type, dataUrl });
        if (!noteAttachment) throw new Error('That attachment could not be stored safely.');
        setAppStatus('Attachment ready. It stays on this device.');
      } catch (error) { noteAttachment = null; setAppStatus(error.message, true); }
      renderApp();
    };
  }
  const removeNoteAttachmentBtn = document.getElementById('removeNoteAttachmentBtn');
  if (removeNoteAttachmentBtn) removeNoteAttachmentBtn.onclick = () => {
    captureNoteDrafts(); noteAttachment = null; renderApp();
  };
  const saveNoteBtn = document.getElementById('saveNoteBtn');
  if (saveNoteBtn) {
    saveNoteBtn.onclick = () => {
      captureNoteDrafts();
      if (!noteDraft.title.trim() && !noteDraft.body.trim()) {
        setAppStatus('Give the note a title or some text first.', true);
        renderApp();
        return;
      }
      const ensuredNote = ensureSubjectForSave(state,
        noteDraft.subjectName || subjectNameForId(noteDraft.subjectId));
      const input = { ...noteDraft, subjectId: ensuredNote.subject?.id || '',
        tags: noteNormalizeTags(noteDraft.tags), attachment: noteAttachment };
      const wasEditing = Boolean(editingNoteId);
      const nextState = wasEditing
        ? updateNote(ensuredNote.state, editingNoteId, input)
        : addNote(ensuredNote.state, input);
      editingNoteId = '';
      noteDraft = { title: '', body: '', tags: '', subjectId: '', subjectName: '', pinned: false };
      noteAttachment = null;
      commit(nextState, wasEditing ? 'Note updated.' : 'Note saved.');
    };
  }
  const cancelEditNoteBtn = document.getElementById('cancelEditNoteBtn');
  if (cancelEditNoteBtn) {
    cancelEditNoteBtn.onclick = () => {
      captureNoteDrafts();
      editingNoteId = '';
      noteDraft = { title: '', body: '', tags: '', subjectId: '', subjectName: '', pinned: false };
      renderApp();
    };
  }
  const noteSearchInput = document.getElementById('noteSearchInput');
  if (noteSearchInput) {
    const applyNoteSearch = () => {
      noteSearchQuery = noteSearchInput.value;
      const words = noteSearchQuery.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      let visibleCount = 0;
      document.querySelectorAll('[data-note-card]').forEach((card) => {
        const haystack = card.dataset.noteSearch || '';
        const show = words.every((word) => haystack.includes(word));
        card.style.display = show ? '' : 'none';
        if (show) visibleCount += 1;
      });
      const empty = document.getElementById('noteSearchEmpty');
      if (empty) empty.classList.toggle('hidden', visibleCount > 0 || !words.length);
    };
    noteSearchInput.oninput = applyNoteSearch;
    if (noteSearchQuery) applyNoteSearch();
  }
  document.querySelectorAll('[data-note-tag-filter]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      noteTagFilter = btn.dataset.noteTagFilter;
      renderApp();
    };
  });
  const noteSubjectFilterSelect = document.getElementById('noteSubjectFilterSelect');
  if (noteSubjectFilterSelect) noteSubjectFilterSelect.onchange = () => {
    captureNoteDrafts(); noteSubjectFilter = noteSubjectFilterSelect.value; renderApp();
  };
  document.querySelectorAll('[data-note-tag]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      noteTagFilter = btn.dataset.noteTag;
      renderApp();
    };
  });
  document.querySelectorAll('[data-pin-note]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      commit(togglePinNote(state, btn.dataset.pinNote));
    };
  });
  document.querySelectorAll('[data-edit-note]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      const note = (state.notes || []).find((item) => item.id === btn.dataset.editNote);
      if (!note) return;
      editingNoteId = note.id;
      noteDraft = {
        title: note.title || '',
        body: note.body || '',
        tags: (note.tags || []).join(', '),
        subjectId: note.subjectId || '',
        pinned: Boolean(note.pinned),
      };
      noteAttachment = note.attachment || null;
      renderApp();
      document.getElementById('noteTitleInput')?.focus();
    };
  });
  document.querySelectorAll('[data-note-to-task]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      const note = (state.notes || []).find((item) => item.id === btn.dataset.noteToTask);
      if (!note) return;
      const subject = state.subjects.find((item) => item.id === note.subjectId);
      commit(addPlannerTask(state, {
        kind: 'task',
        title: note.title || note.body.split('\n')[0].slice(0, 120),
        dueDate: plannerTodayKey(),
        subjectId: subject?.id || null,
        subject: subject?.name || 'General',
        priority: 'Medium',
      }), 'Task created from note for today.');
    };
  });
  document.querySelectorAll('[data-delete-note]').forEach((btn) => {
    btn.onclick = () => {
      captureNoteDrafts();
      const note = (state.notes || []).find((item) => item.id === btn.dataset.deleteNote);
      if (!note) return;
      if (!window.confirm(`Delete note "${note.title || 'Untitled note'}"?`)) return;
      if (editingNoteId === note.id) {
        editingNoteId = '';
        noteDraft = { title: '', body: '', tags: '', subjectId: '', subjectName: '', pinned: false };
      }
      commit(extrasRecycleAdd(deleteNote(state, note.id), 'note', note, note.title || 'Untitled note'), 'Note moved to Recycle Bin.');
    };
  });

  const goalInputIds = {
    title: 'goalTitleInput', current: 'goalCurrentInput',
    target: 'goalTargetInput', unit: 'goalUnitInput', targetDate: 'goalDateInput', category: 'goalCategoryInput',
  };
  const captureGoalDraft = () => {
    if (!document.getElementById('goalTitleInput')) return;
    goalDraft = Object.fromEntries(Object.entries(goalInputIds)
      .map(([key, id]) => [key, document.getElementById(id)?.value || '']));
  };
  Object.values(goalInputIds).forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.oninput = captureGoalDraft;
  });
  const addGoalBtn = document.getElementById('addGoalBtn');
  if (addGoalBtn) {
    addGoalBtn.onclick = () => {
      captureGoalDraft();
      const error = goalValidateInput(goalDraft);
      if (error) {
        setAppStatus(error, true);
        renderApp();
        return;
      }
      const wasEditing = Boolean(editingGoalId);
      const nextState = wasEditing
        ? updateGoal(state, editingGoalId, goalDraft)
        : addGoal(state, goalDraft);
      editingGoalId = '';
      goalDraft = { title: '', current: '0', target: '', unit: '', targetDate: '', category: '' };
      commit(nextState, wasEditing ? 'Goal saved.' : 'Goal added.');
    };
  }
  const cancelEditGoalBtn = document.getElementById('cancelEditGoalBtn');
  if (cancelEditGoalBtn) {
    cancelEditGoalBtn.onclick = () => {
      editingGoalId = '';
      goalDraft = { title: '', current: '0', target: '', unit: '', targetDate: '', category: '' };
      renderApp();
    };
  }
  document.querySelectorAll('[data-inc-goal]').forEach((btn) => {
    btn.onclick = () => commit(incrementStudentGoal(state, btn.dataset.incGoal));
  });
  document.querySelectorAll('[data-dec-goal]').forEach((btn) => {
    btn.onclick = () => commit(adjustGoalProgress(state, btn.dataset.decGoal, -1));
  });
  document.querySelectorAll('[data-edit-goal]').forEach((btn) => {
    btn.onclick = () => {
      const goal = state.goals.find((item) => item.id === btn.dataset.editGoal);
      if (!goal) return;
      editingGoalId = goal.id;
      goalDraft = {
        title: goal.title || '',
        current: String(goal.current ?? 0),
        target: String(goal.target ?? ''),
        unit: goal.unit || '',
        targetDate: goal.targetDate || '',
        category: goal.category || '',
      };
      renderApp();
      document.getElementById('goalTitleInput')?.focus();
    };
  });
  document.querySelectorAll('[data-delete-goal]').forEach((btn) => {
    btn.onclick = () => {
      const goal = state.goals.find((item) => item.id === btn.dataset.deleteGoal);
      if (!goal) return;
      if (!window.confirm(`Delete goal "${goal.title}"?`)) return;
      if (editingGoalId === goal.id) {
        editingGoalId = '';
        goalDraft = { title: '', current: '0', target: '', unit: '', targetDate: '', category: '' };
      }
      commit(extrasRecycleAdd(deleteGoal(state, goal.id), 'goal', goal, goal.title), 'Goal moved to Recycle Bin.');
    };
  });

  // Step 10 — Life + focus bindings.
  document.querySelectorAll('[data-life-mode]').forEach((btn) => {
    btn.onclick = () => {
      if (lifeTimer.sessionId) return;
      captureLifeDrafts();
      lifeTimerReset(btn.dataset.lifeMode);
      renderApp();
    };
  });
  const lifeTimerMinutesInput = document.getElementById('lifeTimerMinutesInput');
  if (lifeTimerMinutesInput) {
    lifeTimerMinutesInput.onchange = () => {
      if (lifeTimer.sessionId) return;
      captureLifeDrafts();
      lifeTimerReset(lifeTimer.mode, lifeTimerMinutesInput.value);
      renderApp();
    };
  }
  const lifeTimerStartBtn = document.getElementById('lifeTimerStartBtn');
  if (lifeTimerStartBtn) {
    lifeTimerStartBtn.onclick = () => {
      captureLifeDrafts();
      if (!lifeTimer.sessionId) {
        const minutesInput = document.getElementById('lifeTimerMinutesInput');
        if (minutesInput) {
          lifeTimer = {
            ...lifeTimer,
            minutes: lifeClampMinutes(lifeTimer.mode, minutesInput.value),
          };
          lifeTimer.remainingSeconds = lifeTimerPlannedSeconds();
        }
        lifeTimer = {
          ...lifeTimer,
          sessionId: plannerMakeId('focus'),
          startedAt: new Date().toISOString(),
        };
      }
      lifeTimer = {
        ...lifeTimer,
        running: true,
        endsAt: Date.now() + lifeTimer.remainingSeconds * 1000,
      };
      lifeTimerStopInterval();
      lifeTimerInterval = setInterval(lifeTimerTick, 250);
      renderApp();
    };
  }
  const lifeTimerPauseBtn = document.getElementById('lifeTimerPauseBtn');
  if (lifeTimerPauseBtn) {
    lifeTimerPauseBtn.onclick = () => {
      captureLifeDrafts();
      if (lifeTimer.endsAt) {
        lifeTimer.remainingSeconds = Math.max(0,
          Math.ceil((lifeTimer.endsAt - Date.now()) / 1000));
      }
      lifeTimer = { ...lifeTimer, running: false, endsAt: null };
      lifeTimerStopInterval();
      renderApp();
    };
  }
  const lifeTimerResetBtn = document.getElementById('lifeTimerResetBtn');
  if (lifeTimerResetBtn) {
    lifeTimerResetBtn.onclick = () => {
      captureLifeDrafts();
      lifeTimerReset(lifeTimer.mode);
      renderApp();
    };
  }
  const lifeTimerPartialBtn = document.getElementById('lifeTimerPartialBtn');
  if (lifeTimerPartialBtn) {
    lifeTimerPartialBtn.onclick = () => {
      if (lifeTimer.endsAt) {
        lifeTimer.remainingSeconds = Math.max(0,
          Math.ceil((lifeTimer.endsAt - Date.now()) / 1000));
      }
      lifeTimerStopInterval();
      lifeTimer = { ...lifeTimer, running: false, endsAt: null };
      if (lifeTimerElapsedSeconds() < 60) {
        setAppStatus('Focus for at least 1 minute before saving a partial session.', true);
        renderApp();
        return;
      }
      lifeTimerFinish('partial');
    };
  }
  document.querySelectorAll('[data-delete-session]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      if (!window.confirm('Delete this session? Its minutes will leave your study time. XP and Pomodoros already earned stay.')) return;
      commit(deleteFocusSession(state, btn.dataset.deleteSession), 'Session deleted.');
    };
  });

  const habitInputIds = ['habitTitleInput', 'habitNoteInput', 'habitTargetSelect'];
  habitInputIds.forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.oninput = captureLifeDrafts;
  });
  const saveHabitBtn = document.getElementById('saveHabitBtn');
  if (saveHabitBtn) {
    saveHabitBtn.onclick = () => {
      captureLifeDrafts();
      const error = habitValidateInput(habitDraft);
      if (error) {
        setAppStatus(error, true);
        renderApp();
        return;
      }
      const wasEditing = Boolean(editingHabitId);
      const nextState = wasEditing
        ? updateHabit(state, editingHabitId, habitDraft)
        : addHabit(state, habitDraft);
      editingHabitId = '';
      habitDraft = { title: '', note: '', targetDaysPerWeek: '7' };
      commit(nextState, wasEditing ? 'Habit saved.' : 'Habit added.');
    };
  }
  const cancelEditHabitBtn = document.getElementById('cancelEditHabitBtn');
  if (cancelEditHabitBtn) {
    cancelEditHabitBtn.onclick = () => {
      editingHabitId = '';
      habitDraft = { title: '', note: '', targetDaysPerWeek: '7' };
      renderApp();
    };
  }
  document.querySelectorAll('[data-habit-check]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      commit(toggleHabitCheckIn(state, btn.dataset.habitCheck,
        plannerTodayKey(), plannerTodayKey()));
    };
  });
  document.querySelectorAll('[data-edit-habit]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      const habit = (state.habits || []).find((item) => item.id === btn.dataset.editHabit);
      if (!habit) return;
      editingHabitId = habit.id;
      habitDraft = {
        title: habit.title || '',
        note: habit.note || '',
        targetDaysPerWeek: String(habit.targetDaysPerWeek || 7),
      };
      renderApp();
      document.getElementById('habitTitleInput')?.focus();
    };
  });
  document.querySelectorAll('[data-archive-habit]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      commit(toggleHabitArchived(state, btn.dataset.archiveHabit));
    };
  });
  document.querySelectorAll('[data-delete-habit]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      const habit = (state.habits || []).find((item) => item.id === btn.dataset.deleteHabit);
      if (!habit) return;
      if (!window.confirm(`Delete habit "${habit.title}" and its check-ins?`)) return;
      if (editingHabitId === habit.id) {
        editingHabitId = '';
        habitDraft = { title: '', note: '', targetDaysPerWeek: '7' };
      }
      commit(extrasRecycleAdd(deleteHabit(state, habit.id), 'habit', habit, habit.title), 'Habit moved to Recycle Bin.');
    };
  });

  document.querySelectorAll('[data-expense-month]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      expenseMonth = btn.dataset.expenseMonth === 'today'
        ? plannerMonthKey(plannerTodayKey())
        : plannerShiftMonth(expenseMonth, btn.dataset.expenseMonth === 'next' ? 1 : -1);
      renderApp();
    };
  });
  const budgetLimitInput = document.getElementById('budgetLimitInput');
  if (budgetLimitInput) {
    budgetLimitInput.oninput = () => { budgetDraft = budgetLimitInput.value; };
  }
  const saveBudgetLimitBtn = document.getElementById('saveBudgetLimitBtn');
  if (saveBudgetLimitBtn) {
    saveBudgetLimitBtn.onclick = () => {
      captureLifeDrafts();
      const raw = document.getElementById('budgetLimitInput')?.value.trim() || '';
      const value = raw === '' ? null : Number(raw);
      if (value !== null && (!Number.isFinite(value) || value <= 0)) {
        setAppStatus('Enter a monthly budget above zero, or leave it empty for no limit.', true);
        renderApp();
        return;
      }
      budgetDraft = null;
      commit({
        ...state,
        preferences: { ...state.preferences, budgetMonthlyLimit: value },
      }, value === null ? 'Monthly budget limit removed.' : 'Monthly budget limit saved.');
    };
  }
  ['expenseTitleInput', 'expenseAmountInput', 'expenseCategoryInput',
   'expenseDateInput', 'expenseNoteInput', 'expenseKindSelect'].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.oninput = captureLifeDrafts;
  });
  const saveExpenseBtn = document.getElementById('saveExpenseBtn');
  if (saveExpenseBtn) {
    saveExpenseBtn.onclick = () => {
      captureLifeDrafts();
      const error = expenseValidateInput(expenseDraft);
      if (error) {
        setAppStatus(error, true);
        renderApp();
        return;
      }
      const wasEditing = Boolean(editingExpenseId);
      const nextState = wasEditing
        ? updateExpense(state, editingExpenseId, expenseDraft)
        : addExpense(state, expenseDraft);
      editingExpenseId = '';
      expenseMonth = plannerMonthKey(expenseDraft.date);
      expenseDraft = {
        kind: 'expense', title: '', amount: '', category: '',
        date: plannerTodayKey(), note: '', accountId: '',
      };
      commit(nextState, wasEditing ? 'Entry saved.' : 'Entry added.');
    };
  }
  const cancelEditExpenseBtn = document.getElementById('cancelEditExpenseBtn');
  if (cancelEditExpenseBtn) {
    cancelEditExpenseBtn.onclick = () => {
      editingExpenseId = '';
      expenseDraft = {
        kind: 'expense', title: '', amount: '', category: '',
        date: plannerTodayKey(), note: '', accountId: '',
      };
      renderApp();
    };
  }
  document.querySelectorAll('[data-edit-expense]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      const entry = (state.expenses || [])
        .find((item) => item.id === btn.dataset.editExpense);
      if (!entry) return;
      editingExpenseId = entry.id;
      expenseDraft = {
        kind: entry.kind || 'expense',
        title: entry.title || '',
        amount: String(entry.amount ?? ''),
        category: entry.category || '',
        date: entry.date || plannerTodayKey(),
        note: entry.note || '',
        accountId: entry.accountId || '',
      };
      renderApp();
      document.getElementById('expenseTitleInput')?.focus();
    };
  });
  document.querySelectorAll('[data-delete-expense]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      const entry = (state.expenses || [])
        .find((item) => item.id === btn.dataset.deleteExpense);
      if (!entry) return;
      if (!window.confirm(`Delete "${entry.title}" (${lifeFormatMoney(entry.amount)})?`)) return;
      if (editingExpenseId === entry.id) {
        editingExpenseId = '';
        expenseDraft = {
          kind: 'expense', title: '', amount: '', category: '',
          date: plannerTodayKey(), note: '',
        };
      }
      commit(extrasRecycleAdd(deleteExpense(state, entry.id), 'expense', entry, entry.title), 'Entry moved to Recycle Bin.');
    };
  });

  const journalInput = document.getElementById('journalInput');
  if (journalInput) {
    journalInput.oninput = () => {
      journalDraft = journalInput.value;
      journalDraftTouched = true;
    };
  }
  const journalDateInput = document.getElementById('journalDateInput');
  if (journalDateInput) {
    journalDateInput.onchange = () => {
      captureLifeDrafts();
      if (plannerValidDateKey(journalDateInput.value)) {
        journalDate = journalDateInput.value;
        journalDraft = '';
        journalDraftTouched = false;
      }
      renderApp();
    };
  }
  document.querySelectorAll('[data-journal-date]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      journalDate = btn.dataset.journalDate;
      journalDraft = '';
      journalDraftTouched = false;
      renderApp();
    };
  });
  const saveJournalBtn = document.getElementById('saveJournalBtn');
  if (saveJournalBtn) {
    saveJournalBtn.onclick = () => {
      const body = document.getElementById('journalInput')?.value.trim() || '';
      if (!body) {
        setAppStatus('Write your journal entry first.', true);
        renderApp();
        return;
      }
      captureLifeDrafts();
      journalDraft = '';
      journalDraftTouched = false;
      commit(upsertDailyNote(state, journalDate, body), 'Journal entry saved.');
    };
  }
  document.querySelectorAll('[data-delete-journal]').forEach((btn) => {
    btn.onclick = () => {
      captureLifeDrafts();
      if (!window.confirm('Delete this journal entry? It is the daily note for that date, so it will also leave Notes.')) return;
      journalDraft = '';
      journalDraftTouched = false;
      const journalNote = (state.notes || []).find((note) => note.id === btn.dataset.deleteJournal);
      commit(journalNote
        ? extrasRecycleAdd(deleteNote(state, journalNote.id), 'note', journalNote, `Journal ${journalNote.date || ''}`)
        : deleteNote(state, btn.dataset.deleteJournal),
        'Journal entry moved to Recycle Bin.');
    };
  });

  const onboardingStartBtn = document.getElementById('onboardingStartBtn');
  if (onboardingStartBtn) {
    onboardingStartBtn.onclick = () => { onboardingStep = 1; renderApp(); };
  }
  const openAccountEntry = (mode) => {
    if (accountUser) {
      // Authenticated users opening account entry go to Today.
      onboardingOpen = false;
      onboardingDraft = null;
      activeTab = 'home';
      activeSectionId = 'today';
      renderApp();
      return;
    }
    onboardingOpen = false;
    onboardingDraft = null;
    accountMode = mode;
    activeTab = 'profile';
    activeSectionId = 'profile';
    pendingFocusId = 'section-account';
    renderApp();
  };
  const onboardingCreateBtn = document.getElementById('onboardingCreateBtn');
  if (onboardingCreateBtn) {
    onboardingCreateBtn.onclick = () => openAccountEntry('signup');
  }
  const onboardingDashboardBtn =
    document.getElementById('onboardingDashboardBtn');
  if (onboardingDashboardBtn) {
    onboardingDashboardBtn.onclick = () => openAccountEntry('login');
  }
  const onboardingSignInBtn = document.getElementById('onboardingSignInBtn');
  if (onboardingSignInBtn) {
    onboardingSignInBtn.onclick = () => openAccountEntry('login');
  }
  const onboardingNextBtn = document.getElementById('onboardingNextBtn');
  if (onboardingNextBtn) {
    onboardingNextBtn.onclick = () => {
      captureOnboardingDraft();
      const check = validateProfilePatch(state.profile, onboardingDraft);
      if (!check.ok) {
        setAppStatus(check.errors.join(' '), true);
        renderApp();
        return;
      }
      setAppStatus('');
      onboardingStep = 2;
      renderApp();
    };
  }
  const onboardingBackBtn = document.getElementById('onboardingBackBtn');
  if (onboardingBackBtn) {
    onboardingBackBtn.onclick = () => {
      captureOnboardingDraft();
      onboardingStep = Math.max(0, onboardingStep - 1);
      renderApp();
    };
  }
  const onboardingFinishBtn = document.getElementById('onboardingFinishBtn');
  if (onboardingFinishBtn) onboardingFinishBtn.onclick = () => finishOnboarding('home');
  const onboardingFinishSubjectsBtn =
    document.getElementById('onboardingFinishSubjectsBtn');
  if (onboardingFinishSubjectsBtn) {
    onboardingFinishSubjectsBtn.onclick = () => finishOnboarding('academics');
  }
  const onboardingSkipBtn = document.getElementById('onboardingSkipBtn');
  if (onboardingSkipBtn) onboardingSkipBtn.onclick = skipOnboardingUi;
  const onboardingCloseBtn = document.getElementById('onboardingCloseBtn');
  if (onboardingCloseBtn) {
    onboardingCloseBtn.onclick = () => {
      onboardingOpen = false;
      onboardingDraft = null;
      activeTab = 'profile';
      renderApp();
    };
  }
  const replayWelcomeBtn = document.getElementById('replayWelcomeBtn');
  if (replayWelcomeBtn) {
    replayWelcomeBtn.onclick = () => { openOnboarding(0); renderApp(); };
  }
  // Step 13 account bindings. Mode switches keep only email/name
  // drafts; password fields re-render empty, every time.
  document.querySelectorAll('[data-account-mode]').forEach((btn) => {
    btn.onclick = () => {
      captureAccountDrafts();
      accountMode = btn.dataset.accountMode;
      setAccountMessage('');
      renderApp();
    };
  });
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.onclick = () => {
      const field = document.getElementById(btn.dataset.togglePassword);
      if (!field) return;
      const showing = field.type === 'text';
      field.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-label',
        `${showing ? 'Show' : 'Hide'} password`);
      field.focus();
    };
  });
  const accountForm = document.getElementById('accountForm');
  if (accountForm) accountForm.onsubmit = handleAccountSubmit;
  const accountContinueBtn = document.getElementById('accountContinueBtn');
  if (accountContinueBtn) {
    accountContinueBtn.onclick = () => {
      activeTab = 'home';
      activeSectionId = 'today';
      window.scrollTo?.(0, 0);
      renderApp();
    };
  }
  const accountDashboardBtn = document.getElementById('accountDashboardBtn');
  if (accountDashboardBtn) {
    accountDashboardBtn.onclick = () => {
      activeTab = 'home';
      activeSectionId = 'today';
      window.scrollTo?.(0, 0);
      renderApp();
    };
  }
  document.querySelectorAll('[data-account-legal]').forEach((btn) => {
    btn.onclick = () => {
      captureAccountDrafts();
      accountLegal = btn.dataset.accountLegal;
      pendingFocusId = 'accountLegalCloseBtn';
      renderApp();
    };
  });
  const accountLegalCloseBtn =
    document.getElementById('accountLegalCloseBtn');
  if (accountLegalCloseBtn) {
    accountLegalCloseBtn.onclick = () => {
      accountLegal = '';
      pendingFocusId = 'section-account';
      renderApp();
    };
  }
  const accountPasswordInput =
    document.getElementById('accountPasswordInput');
  const accountStrengthBar = document.getElementById('accountStrengthBar');
  if (accountPasswordInput && accountStrengthBar) {
    accountPasswordInput.oninput = () => {
      // Score only; the password value is never stored anywhere.
      const strength = InvictusAuth.passwordStrength(
        accountPasswordInput.value);
      accountStrengthBar.style.width = `${strength.percent}%`;
      accountStrengthBar.dataset.score = String(strength.score);
      const label = document.getElementById('accountStrengthLabel');
      if (label) {
        label.textContent = accountPasswordInput.value
          ? `Password strength: ${strength.label}. Use 8+ characters with a letter and a number.`
          : 'Password strength: enter a password (8+ characters, letter + number).';
      }
    };
  }
  const changePasswordBtn = document.getElementById('changePasswordBtn');
  if (changePasswordBtn) {
    changePasswordBtn.onclick = async () => {
      if (!accountConfigured || !accountUser) {
        setAccountMessage('Password change needs a connected Firebase account. Nothing was sent.', true);
        renderApp(); return;
      }
      try {
        await InvictusAuth.resetPassword({ email: accountUser.email });
        setAccountMessage(`Password reset link sent to ${accountUser.email}. Open it to choose a new password.`);
      } catch (error) {
        setAccountMessage(InvictusAuth.errorMessage(error), true);
      }
      renderApp();
    };
  }
  const signOutBtn = document.getElementById('signOutBtn');
  if (signOutBtn) {
    signOutBtn.onclick = () => {
      // Real confirmation step; only a signed-in user ever sees this.
      accountConfirmLogout = true;
      setAccountMessage('');
      renderApp();
    };
  }
  const switchAccountBtn = document.getElementById('switchAccountBtn');
  if (switchAccountBtn) switchAccountBtn.onclick = async () => {
    if (!window.confirm('Switch account? You will be signed out and must sign in with the other account password. Nothing is deleted.')) return;
    await handleAccountLogout();
    accountMode = 'switch'; renderApp();
  };
  document.querySelectorAll('[data-switch-email]').forEach((btn) => {
    btn.onclick = () => {
      accountEmailDraft = btn.dataset.switchEmail;
      accountMode = 'login'; renderApp();
      document.getElementById('accountPasswordInput')?.focus();
    };
  });
  const guestImportBtn = document.getElementById('guestImportBtn');
  if (guestImportBtn) guestImportBtn.onclick = async () => {
    if (accountBusy || !accountUser) return;
    try {
      const guest = await InvictusDB.readGuestState();
      const plan = accountGuestImportPlan(guest, state);
      if (!window.confirm(`Import guest/device data into ${accountUser.email}?\nGuest: ${plan.guest.subjects} subjects, ${plan.guest.tasks} tasks, ${plan.guest.notes} notes.\n${plan.warning}`)) return;
      commit(guest, 'Guest data copied into your account. Original guest data preserved.');
    } catch (error) {
      setAccountMessage(`Guest import failed: ${error.message}`, true);
      renderApp();
    }
  };
  const settingsLogoutBtn = document.getElementById('settingsLogoutBtn');
  if (settingsLogoutBtn) settingsLogoutBtn.onclick = () => {
    accountConfirmLogout = true; pendingFocusId = 'section-account';
    renderApp();
    document.getElementById('section-account')?.scrollIntoView({ block: 'start' });
  };
  const accountLogoutCancelBtn =
    document.getElementById('accountLogoutCancelBtn');
  if (accountLogoutCancelBtn) {
    accountLogoutCancelBtn.onclick = () => {
      accountConfirmLogout = false;
      renderApp();
    };
  }
  const accountLogoutConfirmBtn =
    document.getElementById('accountLogoutConfirmBtn');
  if (accountLogoutConfirmBtn) {
    accountLogoutConfirmBtn.onclick = handleAccountLogout;
  }
  const resendVerificationBtn = document.getElementById('resendVerificationBtn');
  if (resendVerificationBtn) resendVerificationBtn.onclick = async () => {
    if (accountBusy) return; accountBusy='verify'; renderApp();
    try { const r=await InvictusAuth.resendVerification(); setAccountMessage(r.alreadyVerified?'Email already verified.':`Verification email sent to ${r.email}.`); }
    catch(e){ setAccountMessage(InvictusAuth.errorMessage(e),true); }
    finally{ accountBusy=''; renderApp(); }
  };
  const deleteAccountBtn = document.getElementById('deleteAccountBtn');
  if (deleteAccountBtn) deleteAccountBtn.onclick = () => { accountConfirmDelete=true; accountConfirmLogout=false; setAccountMessage(''); renderApp(); };
  const accountDeleteCancelBtn = document.getElementById('accountDeleteCancelBtn');
  if (accountDeleteCancelBtn) accountDeleteCancelBtn.onclick = () => { accountConfirmDelete=false; renderApp(); };
  const accountDeleteConfirmBtn = document.getElementById('accountDeleteConfirmBtn');
  if (accountDeleteConfirmBtn) accountDeleteConfirmBtn.onclick = async () => {
    if (accountBusy) return;
    const password=document.getElementById('accountDeletePasswordInput')?.value||'';
    if(!password){ setAccountMessage('Enter your current password to delete the account.',true); renderApp(); return; }
    accountBusy='delete'; renderApp();
    try{ await InvictusAuth.deleteAccount({password}); accountUser=null; accountConfirmDelete=false; accountMode='welcome'; setAccountMessage('Account deleted. Data on this device was not deleted.'); }
    catch(e){ setAccountMessage(InvictusAuth.errorMessage(e),true); }
    finally{ accountBusy=''; renderApp(); }
  };
  const remindersToggleBtn = document.getElementById('remindersToggleBtn');
  if (remindersToggleBtn) {
    remindersToggleBtn.onclick = () => commit(
      updatePreferenceSettings(state, {
        remindersEnabled: !state.preferences.remindersEnabled,
      }),
      state.preferences.remindersEnabled
        ? 'Reminders preference turned off.'
        : 'Reminders preference saved. Background notifications are not switched on yet.'
    );
  }

  const saveProfileBtn = document.getElementById('saveProfileBtn');
  if (saveProfileBtn) {
    saveProfileBtn.onclick = () => {
      try {
        const nextState = updateProfileSettings(state, {
          name: document.getElementById('profNameInput').value,
          studentId: document.getElementById('profStudentIdInput').value,
          rollNumber: document.getElementById('profRollInput').value,
          className: document.getElementById('profClassNameInput').value,
          division: document.getElementById('profDivisionInput').value,
          profileGoal: document.getElementById('profGoalInput').value,
          selectedSubjectIds: [...document.querySelectorAll('[data-prof-subject]:checked')]
            .map((input) => input.dataset.profSubject),
          academicYear: document.getElementById('profYearInput').value,
          institution: document.getElementById('profInstitutionInput').value,
          educationSystem: document.getElementById('profBoardSelect').value,
          gradingSystem: document.getElementById('profGradingInput').value,
          focusArea: document.getElementById('profFocusInput').value,
          bio: document.getElementById('profBioInput').value,
          targetPercentage: document.getElementById('profTargetInput').value,
        });
        commit(nextState, 'Profile saved on this device.');
      } catch (error) {
        setAppStatus(error.message, true);
        renderApp();
      }
    };
  }

  // Step 21 profile picture: validate, downscale to a tiny local
  // thumbnail that fits the existing settings limit, then save.
  const profilePhotoInput = document.getElementById('profilePhotoInput');
  if (profilePhotoInput) {
    profilePhotoInput.onchange = async (event) => {
      const [file] = event.target.files || [];
      event.target.value = '';
      if (!file) return;
      const fileError = profilePhotoFileError(file);
      if (fileError) { setAppStatus(fileError, true); renderApp(); return; }
      try {
        const bitmap = typeof createImageBitmap === 'function'
          ? await createImageBitmap(file)
          : await new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = reject;
              img.src = URL.createObjectURL(file);
            });
        const sourceW = bitmap.width; const sourceH = bitmap.height;
        if (!sourceW || !sourceH) throw new Error('That image could not be read.');
        let dataUrl = '';
        for (const size of [256, 192, 160, 128, 96, 72]) {
          const scale = Math.min(1, size / Math.max(sourceW, sourceH));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(sourceW * scale));
          canvas.height = Math.max(1, Math.round(sourceH * scale));
          canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          for (const quality of [0.82, 0.7, 0.58, 0.45]) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
            if (dataUrl.length <= PROFILE_PHOTO_MAX_DATA_URL_LENGTH) break;
          }
          if (dataUrl.length <= PROFILE_PHOTO_MAX_DATA_URL_LENGTH) break;
        }
        if (bitmap.close) bitmap.close();
        if (!profilePhotoDataUrlValid(dataUrl)) {
          throw new Error('That picture is too detailed to store safely as a thumbnail. Choose a simpler/smaller image.');
        }
        commit(updateProfileSettings(state, { photoDataUrl: dataUrl }),
          'Profile picture saved on this device.');
      } catch (error) {
        setAppStatus(`Profile picture not saved: ${error.message}`, true);
        renderApp();
      }
    };
  }
  const removeProfilePhotoBtn = document.getElementById('removeProfilePhotoBtn');
  if (removeProfilePhotoBtn) {
    removeProfilePhotoBtn.onclick = () => commit(
      updateProfileSettings(state, { photoDataUrl: '' }),
      'Profile picture removed.');
  }
  // Step 21 settings bindings.
  document.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.onclick = () => commit({ ...state, preferences: {
      ...state.preferences, accent: settingsNormalizeAccent(btn.dataset.accent),
    } }, `Accent set to ${settingsAccentById(btn.dataset.accent).label}.`);
  });
  const saveSettingsYearBtn = document.getElementById('saveSettingsYearBtn');
  if (saveSettingsYearBtn) {
    saveSettingsYearBtn.onclick = () => {
      try {
        commit(updateProfileSettings(state, {
          academicYear: document.getElementById('settingsYearInput')?.value || '',
        }), 'Academic year saved.');
      } catch (error) { setAppStatus(error.message, true); renderApp(); }
    };
  }
  const saveAiBackendBtn = document.getElementById('saveAiBackendBtn');
  if (saveAiBackendBtn) {
    saveAiBackendBtn.onclick = () => {
      const url = (document.getElementById('aiBackendUrlInput')?.value || '').trim();
      if (!aiBackendUrlValid(url)) {
        setAppStatus('Enter an HTTPS backend URL without a username/password, or leave it blank. No API key ever goes in INVICTUS.', true);
        renderApp(); return;
      }
      commit({ ...state, preferences: { ...state.preferences, aiBackendUrl: url } },
        url ? 'Backend URL saved. AI is still not connected until the backend is deployed and wired with Muse.'
            : 'Backend URL cleared. AI stays local-only.');
    };
  }
  const languageSelect = document.getElementById('languageSelect');
  if (languageSelect) {
    languageSelect.onchange = () => commit({ ...state, preferences: {
      ...state.preferences, language: settingsNormalizeLanguage(languageSelect.value),
    } }, 'Language preference saved. Screens stay in English until translations are added.');
  }
  document.querySelectorAll('[data-notif-pref]').forEach((btn) => {
    btn.onclick = () => {
      const prefs = notificationPrefsNormalize(state.preferences.notificationPrefs);
      const key = btn.dataset.notifPref;
      const label = NOTIFICATION_CATEGORIES.find((item) => item.id === key)?.label || key;
      commit({ ...state, preferences: { ...state.preferences,
        notificationPrefs: { ...prefs, [key]: !prefs[key] } } },
        `${label} reminders ${prefs[key] ? 'hidden' : 'shown'} in Notifications.`);
    };
  });
  const installAppBtn = document.getElementById('installAppBtn');
  if (installAppBtn) installAppBtn.onclick = async () => {
    if (!deferredInstallPrompt) return;
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      installOutcome = choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
      setAppStatus(installOutcome === 'accepted'
        ? 'Installing INVICTUS on this device…' : 'Install cancelled. You can install any time from Chrome menu ⋮ → Install app.',
        installOutcome !== 'accepted');
    } catch (e) { setAppStatus('Install prompt could not open. Use Chrome menu ⋮ → Install app.', true); }
    renderApp();
  };
  document.querySelectorAll('[data-scroll-to]').forEach((btn) => {
    btn.onclick = () => {
      const target = document.getElementById(btn.dataset.scrollTo);
      if (target) { target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); }
    };
  });
  document.querySelectorAll('[data-open-grading]').forEach((btn) => {
    btn.onclick = () => {
      activeTab = 'academics';
      activeSectionId = 'academics';
      pendingFocusId = 'section-grading';
      renderApp();
    };
  });
  const replayWelcomeBtn2 = document.getElementById('replayWelcomeBtn2');
  if (replayWelcomeBtn2) {
    replayWelcomeBtn2.onclick = () => { openOnboarding(0); renderApp(); };
  }
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) themeToggleBtn.onclick = () => commit(toggleDarkTheme(state));

  document.querySelectorAll('[data-export-backup]').forEach((exportJsonBtn) => {
    exportJsonBtn.onclick = async () => {
      try {
        const exported = await exportBackupJson();
        state = { ...state, preferences: { ...state.preferences,
          lastBackupAt: new Date().toISOString() } };
        commit(state, '', { skipRender: true });
        setAppStatus(`Backup export prepared. ${exported.warning}`,
          exported.tooLargeToReimport);
      } catch (error) {
        setAppStatus(`Export failed: ${error.message}`, true);
      }
      renderApp();
    };
  });

  const importJsonInput = document.getElementById('importJsonInput');
  if (importJsonInput) {
    importJsonInput.onchange = async (event) => {
      const [file] = event.target.files || [];
      event.target.value = '';
      if (file) await handleImportFile(file);
    };
  }

  const restoreRollbackBtn = document.getElementById('restoreRollbackBtn');
  if (restoreRollbackBtn) {
    restoreRollbackBtn.onclick = async () => {
      const meta = await InvictusDB.getMeta();
      if (!meta?.hasRollback) {
        setAppStatus('No rollback copy is available yet.', true);
        renderApp();
        return;
      }
      if (!window.confirm('Restore the rollback copy? Current data will first be saved as the new rollback copy.')) {
        return;
      }
      await performDbOperation(
        () => InvictusDB.restoreRollback({ confirmed: true }),
        'Rollback copy restored.'
      );
      maybeReopenOnboarding();
    };
  }

  const resetDbBtn = document.getElementById('resetDbBtn');
  if (resetDbBtn) {
    resetDbBtn.onclick = async () => {
      if (window.confirm('Export a backup before resetting?')) {
        try {
          await exportBackupJson();
        } catch (error) {
          setAppStatus(`Export failed, so reset was cancelled: ${error.message}`, true);
          renderApp();
          return;
        }
      }
      if (!window.confirm('Reset INVICTUS to a clean personal setup with no sample data? A rollback copy will be saved first.')) {
        return;
      }
      await performDbOperation(
        () => resetInvictusDb({ confirmed: true }),
        'Clean setup ready. A rollback copy is available.'
      );
      maybeReopenOnboarding();
    };
  }
}

function renderLoading() {
  return `
    <div class="card loading-state" role="status" aria-label="Loading INVICTUS">
      <h2 class="section-title">Loading INVICTUS</h2>
      <p class="muted">Opening your offline database…</p>
      <div class="skeleton skeleton-wide" aria-hidden="true"></div>
      <div class="skeleton" aria-hidden="true"></div>
      <div class="skeleton skeleton-short" aria-hidden="true"></div>
    </div>`;
}

function renderRecovery() {
  const details = startupError?.details
    ? (Array.isArray(startupError.details)
        ? startupError.details.join(' ')
        : String(startupError.details))
    : '';
  return `
    <div class="card" role="alert">
      <h2 class="section-title">Data recovery needed</h2>
      <p class="muted">${escapeHtml(startupError?.message || 'INVICTUS data could not be opened.')}</p>
      ${details ? `<p class="muted">${escapeHtml(details)}</p>` : ''}
      <p class="muted">Your existing data has not been overwritten.</p>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="retryDatabaseBtn">Retry</button>
        ${recoveryInfo?.hasRollback
          ? '<button type="button" class="btn-secondary" id="recoverRollbackBtn">Restore Rollback</button>'
          : ''}
        ${recoveryInfo?.hasLegacyData
          ? '<button type="button" class="btn-secondary" id="downloadLegacyBtn">Download Previous Data</button>'
          : ''}
        ${recoveryInfo?.hasLegacyData
          ? '<button type="button" class="btn-secondary" id="recoverLegacyBtn">Recover Previous Data</button>'
          : ''}
        <label class="btn-secondary file-label" for="recoveryImportInput" tabindex="0" role="button">Import Backup</label>
        <input class="input" id="recoveryImportInput" type="file" accept="application/json,.json" hidden />
        <button type="button" class="btn-secondary" id="startFreshBtn">Start Fresh</button>
      </div>
    </div>`;
}

function bindRecoveryEvents() {
  const retryBtn = document.getElementById('retryDatabaseBtn');
  if (retryBtn) retryBtn.onclick = () => initializeApp();

  const rollbackBtn = document.getElementById('recoverRollbackBtn');
  if (rollbackBtn) {
    rollbackBtn.onclick = async () => {
      if (!window.confirm('Restore the rollback copy?')) return;
      try {
        await InvictusDB.restoreRollback({ confirmed: true });
        await initializeApp();
      } catch (error) {
        startupError = error;
        recoveryInfo = await InvictusDB.getRecoveryInfo().catch(() => recoveryInfo);
        renderApp();
      }
    };
  }

  const downloadLegacyBtn = document.getElementById('downloadLegacyBtn');
  if (downloadLegacyBtn) {
    downloadLegacyBtn.onclick = () => {
      const raw = InvictusDB.getLegacyRaw();
      if (raw !== null) downloadLegacyRecoveryText(raw);
    };
  }

  const recoverLegacyBtn = document.getElementById('recoverLegacyBtn');
  if (recoverLegacyBtn) {
    recoverLegacyBtn.onclick = async () => {
      if (!window.confirm('Recover from the previous local data? Current database data will be preserved as rollback where possible.')) {
        return;
      }
      try {
        await InvictusDB.recoverFromLegacy({ confirmed: true });
        await initializeApp();
      } catch (error) {
        startupError = error;
        recoveryInfo = await InvictusDB.getRecoveryInfo().catch(() => recoveryInfo);
        renderApp();
      }
    };
  }

  const importInput = document.getElementById('recoveryImportInput');
  if (importInput) {
    importInput.onchange = async (event) => {
      const [file] = event.target.files || [];
      event.target.value = '';
      if (!file) return;
      try {
        const data = await readImportJsonFile(file);
        const preview = previewImportJson(data);
        if (!preview.ok) throw new Error(preview.errors.join(' '));
        if (!window.confirm(`Import this backup?\n\n${countsSummary(preview.counts)}`)) return;
        await importBackupJson(data, { confirmed: true });
        await initializeApp();
      } catch (error) {
        startupError = error;
        recoveryInfo = await InvictusDB.getRecoveryInfo().catch(() => recoveryInfo);
        renderApp();
      }
    };
  }

  const startFreshBtn = document.getElementById('startFreshBtn');
  if (startFreshBtn) {
    startFreshBtn.onclick = async () => {
      if (!window.confirm('Start with a clean personal setup? Existing database and previous local data will be preserved where possible, but will no longer be shown.')) {
        return;
      }
      try {
        if (startupError?.code === 'CORRUPT_LEGACY_DATA') {
          await loadInvictusDb({ discardCorruptLegacy: true });
        } else {
          await resetInvictusDb({ confirmed: true });
        }
        await initializeApp();
      } catch (error) {
        startupError = error;
        recoveryInfo = await InvictusDB.getRecoveryInfo().catch(() => recoveryInfo);
        renderApp();
      }
    };
  }
}

// Step 27: preserve focus (and, on error, typed values) across the
// full innerHTML re-render, so keyboard/VoiceOver users and fast
// typists do not lose their place. Password/file fields never captured.
function captureRenderFocus(container) {
  const active = document.activeElement;
  const focus = active && container.contains(active) && active.id
    ? { id: active.id, start: active.selectionStart, end: active.selectionEnd }
    : null;
  const values = {};
  if (appStatusIsError) {
    container.querySelectorAll('input[id], textarea[id], select[id]').forEach((el) => {
      if (el.type === 'password' || el.type === 'file') return;
      values[el.id] = el.type === 'checkbox' ? el.checked : el.value;
    });
  }
  return { focus, values };
}
function restoreRenderFocus(container, captured) {
  Object.entries(captured.values).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = Boolean(value);
    else el.value = value;
  });
  if (captured.focus && !pendingFocusId && !menuOpen) {
    const el = document.getElementById(captured.focus.id);
    if (el && container.contains(el)) {
      el.focus({ preventScroll: true });
      try {
        if (typeof captured.focus.start === 'number') {
          el.setSelectionRange(captured.focus.start, captured.focus.end);
        }
      } catch { /* non-text input */ }
    }
  }
}

function renderApp() {
  const container = document.getElementById('viewContainer');
  if (!container) return;
  if (!state) {
    container.innerHTML = startupError ? renderRecovery() : renderLoading();
    bindEvents();
    bindRecoveryEvents();
    return;
  }
  applyTheme();
  const capturedFocus = captureRenderFocus(container);
  if (onboardingOpen) {
    container.innerHTML = renderStatus() + renderOnboarding() + renderMenuSheet();
    bindEvents();
    restoreRenderFocus(container, capturedFocus);
    return;
  }
  let screen = '';
  if (activeTab === 'home') screen = renderHome();
  else if (activeTab === 'academics') screen = renderAcademics();
  else if (activeTab === 'planner') screen = renderPlanner();
  else if (activeTab === 'notes') screen = renderNotes();
  else if (activeTab === 'progress') screen = renderProgress();
  else if (activeTab === 'goals') screen = renderGoals();
  else if (activeTab === 'life') screen = renderLife();
  else if (activeTab === 'profile') screen = renderProfile();
  else if (activeTab === 'exams') screen = renderExams();
  else if (activeTab === 'reports') screen = renderReports();
  else if (activeTab === 'more') screen = renderMore();
  else if (activeTab === 'notifications') screen = renderNotifications();
  else if (activeTab === 'tasks-deadlines') screen = renderTasksDeadlines();
  else if (activeTab === 'backup-sync') screen = renderBackupSync();
  else if (activeTab === 'help-support') screen = renderHelpSupport();
  else if (activeTab === 'wellness') screen = renderWellness();
  else if (activeTab === 'inbox') screen = renderInbox();
  else if (activeTab === 'tools') screen = renderTools();
  else if (activeTab === 'search') screen = renderGlobalSearch();
  else if (activeTab === 'saved') screen = renderSaved();
  else if (activeTab === 'recycle-bin') screen = renderRecycleBin();
  else if (activeTab === 'master') screen = renderMaster();
  else if (activeTab === 'ai-feature') screen = renderAiFeature();
  else if (activeTab === 'ai-study') screen = renderAiStudy();
  else if (activeTab === 'global-edu') screen = renderGlobalEdu();
  else screen = renderHome(); // Step 27: never a blank screen
  if (state.preferences.appLock && !appUnlocked) {
    container.innerHTML = renderStatus() + renderLockScreen();
    bindEvents();
    document.getElementById('lockPinInput')?.focus();
    return;
  }
  container.innerHTML = renderStatus() + screen + renderMenuSheet() + renderQuickAddSheet() + (typeof renderCommandPalette === 'function' ? renderCommandPalette() : '');
  bindEvents();
  restoreRenderFocus(container, capturedFocus);
  if (pendingFocusId) {
    const target = document.getElementById(pendingFocusId);
    pendingFocusId = '';
    if (target) {
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
    }
  }
}

async function initializeApp() {
  startupError = null;
  // Step 27: ask the browser to keep local data (best effort, silent).
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* optional */ }
  renderApp();
  try {
    state = await loadInvictusDb();
    confirmedState = state;
    if (accountUser) await switchAccountSpace(accountUser);
    databaseRevision = await InvictusDB.getRevision();
    selectedSubjectId = state.subjects[0]?.id || '';
    recoveryInfo = null;
    setAppStatus('');
    // First run / clean setup only. Existing users go straight in.
    if (shouldShowOnboarding(state)) openOnboarding(0);
  } catch (error) {
    state = null;
    confirmedState = null;
    startupError = error;
    recoveryInfo = await InvictusDB.getRecoveryInfo().catch(() => null);
  }
  renderApp();
}

if (globalThis.InvictusDB?.onExternalChange) {
  InvictusDB.onExternalChange(async (revision) => {
    if (!state || revision === databaseRevision) return;
    const activeElement = document.activeElement;
    const isTyping = activeElement &&
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement.tagName);
    if (isTyping) {
      pendingExternalReload = true;
      setAppStatus('INVICTUS data changed in another tab. Reload when you finish typing.');
      return;
    }
    try {
      // Step 27: serialise with in-flight commits so a reload cannot
      // clobber an optimistic edit that is still saving.
      await queueAppOperation(async () => {
        if (revision === databaseRevision) return;
        state = await InvictusDB.loadState();
        confirmedState = state;
        databaseRevision = await InvictusDB.getRevision();
      });
      setAppStatus('Data updated from another tab.');
      renderApp();
    } catch (error) {
      pendingExternalReload = true;
      setAppStatus(`Data changed in another tab, but reload failed: ${error.message}`, true);
      renderApp();
    }
  });
}

// Step 13 session subscription. With the placeholder config this
// reports { configured: false } immediately, downloads nothing and
// accountUser stays null. With a real config it tracks the genuine
// Firebase session; local data is untouched either way.
if (globalThis.InvictusAuth?.onAuthState) {
  InvictusAuth.onAuthState((user, info) => {
    accountConfigured = info?.configured === true;
    accountUser = user;
    if (!user) accountConfirmLogout = false;
    // Step 43: load only this account's data space (guest if signed out).
    if (state) switchAccountSpace(user);
    else if (user) accountRegistryRemember(window.localStorage, user);
  });
}

initializeApp();
