let state = null;
let confirmedState = null;
let activeTab = 'home';
let selectedSubjectId = '';
let subjectSearchQuery = '';
let academicIntervalKey = 'all';
let targetCalc = { targetPct: '', currentScore: '', currentMax: '', remainingMax: '', result: null, error: '', touched: false };
let focusSeconds = 25 * 60;
let focusInterval = null;
let databaseRevision = 0;
let appStatusMessage = '';
let appStatusIsError = false;
let appCommitQueue = Promise.resolve();
let pendingExternalReload = false;
let recoveryInfo = null;
let startupError = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setAppStatus(message, isError = false) {
  appStatusMessage = message || '';
  appStatusIsError = Boolean(isError);
}

function renderStatus() {
  if (!appStatusMessage && !pendingExternalReload) return '';
  return `
    <div class="card" role="${appStatusIsError ? 'alert' : 'status'}">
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

function commit(nextState, successMessage = '') {
  state = nextState;
  renderApp();
  return queueAppOperation(async () => {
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
      renderApp();
      return result;
    } catch (error) {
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
      renderApp();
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
  document.getElementById('boardLabel').textContent = state.profile.educationSystem || 'Personal Life Management';
  document.getElementById('welcomeTitle').textContent = `Hello, ${state.profile.name}!`;
  document.getElementById('streakPill').textContent = `${state.streakDays}d streak`;

  const unread = state.notifications.filter((n) => !n.read).length;
  const badge = document.getElementById('unreadBadge');
  badge.textContent = String(unread);
  badge.classList.toggle('hidden', unread === 0);
}

function renderHome() {
  const avgPct = calcOverallPercentage(state.subjects);
  const att = calcOverallAttendance(state.subjects);
  const pendingHomework = state.homework.filter((h) => !h.done);
  const hasMarks = state.subjects.some((s) => s.marks.length);
  const absentCount = Math.max(0, att.total - att.attended);
  const ringPct = hasMarks ? Math.max(0, Math.min(100, avgPct)) : 0;

  // Bring Tomorrow is built only from HARI's real saved records:
  // pending tasks/homework first, then timetable entries, then events.
  const bringTomorrow = [
    ...pendingHomework.slice(0, 4).map((h) => ({
      label: h.title,
      meta: [h.subject, h.due].filter(Boolean).join(' · '),
    })),
    ...state.timetable.slice(0, 4).map((slot) => ({
      label: slot.title,
      meta: slot.time,
    })),
    ...state.events.slice(0, 3).map((ev) => ({
      label: ev.title,
      meta: ev.date,
    })),
  ].slice(0, 5);

  const gradeCards = state.subjects
    .filter((s) => s.marks.length)
    .map((s) => {
      const last = s.marks[s.marks.length - 1];
      return { subject: s, avg: calcSubjectAverage(s), last };
    })
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 6);

  return `
    ${state.subjects.length === 0 ? `
    <div class="card home-welcome">
      <h2 class="section-title">Welcome to your INVICTUS</h2>
      <p class="muted">This is a clean personal setup — no sample marks or fake progress. Start by adding your first real subject in Academics, then add your timetable and tasks.</p>
      <button type="button" class="btn-primary" data-home-tab="academics">Add first subject</button>
    </div>` : ''}

    <section class="home-hero" aria-label="Today summary">
      <div class="average-card">
        <p class="stat-label">Average</p>
        <div class="average-ring" style="--ring:${ringPct}" role="img" aria-label="${hasMarks ? `Average ${avgPct} percent` : 'No marks yet'}">
          <span>${hasMarks ? `${avgPct}%` : '—'}</span>
        </div>
        <p class="stat-sub">${hasMarks ? 'From your saved marks' : 'No marks yet'}</p>
      </div>
      <div class="bring-card">
        <h2 class="section-title">Bring Tomorrow</h2>
        ${bringTomorrow.length ? `
          <ul class="bring-list">
            ${bringTomorrow.map((item) => `
              <li>
                <span class="bring-check" aria-hidden="true"></span>
                <span><strong>${escapeHtml(item.label)}</strong>${item.meta ? `<small>${escapeHtml(item.meta)}</small>` : ''}</span>
              </li>`).join('')}
          </ul>` : '<p class="muted">Nothing saved for tomorrow yet. Add homework or a timetable slot and it will appear here.</p>'}
      </div>
    </section>

    <section class="counter-row" aria-label="Attendance and homework counters">
      <div class="counter-pill"><strong>${absentCount}</strong><span>absent</span></div>
      <div class="counter-pill"><strong>${att.attended}</strong><span>present</span></div>
      <div class="counter-pill"><strong>${pendingHomework.length}</strong><span>homework pending</span></div>
    </section>
    <p class="muted home-note">Late and exit are not tracked yet, so INVICTUS does not invent those numbers.</p>

    <section class="quick-actions" aria-label="Quick actions">
      <button type="button" class="quick-action" data-home-tab="academics"><strong>Academics</strong><span>Marks & subjects</span></button>
      <button type="button" class="quick-action" data-home-tab="planner"><strong>Planner</strong><span>Calendar & tasks</span></button>
      <button type="button" class="quick-action" data-home-tab="goals"><strong>Goals</strong><span>Targets</span></button>
      <button type="button" class="quick-action" data-home-tab="profile"><strong>Profile</strong><span>Settings & backup</span></button>
    </section>

    <div class="card">
      <div class="section-head">
        <h2 class="section-title">Homework</h2>
        <button type="button" class="text-link" data-home-tab="planner">See Planner</button>
      </div>
      ${pendingHomework.length ? `
        <div class="home-card-grid">
          ${pendingHomework.slice(0, 4).map((h) => `
            <article class="mini-card">
              <strong>${escapeHtml(h.subject || 'General')}</strong>
              <p>${escapeHtml(h.title)}</p>
              <small>${escapeHtml(h.due || 'No due date saved')}</small>
              <button type="button" class="chip-btn" data-toggle-hw="${escapeHtml(h.id)}">Mark Done</button>
            </article>`).join('')}
        </div>` : '<p class="muted">No pending homework. Add your first real task below.</p>'}
      <div class="form-row home-quick-add">
        <input class="input" id="quickHwInput" placeholder="Add task for tomorrow..." />
        <button class="btn-primary" id="quickHwBtn">Add</button>
      </div>
      <div class="chip-row">
        ${state.subjects
          .map(
            (s) =>
              `<button type="button" class="chip-btn" data-att-sub="${escapeHtml(s.id)}">+ Present: ${escapeHtml(s.name)}</button>
               <button type="button" class="chip-btn" data-abs-sub="${escapeHtml(s.id)}">+ Absent: ${escapeHtml(s.name)}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div class="section-head">
        <h2 class="section-title">Grades</h2>
        <button type="button" class="text-link" data-home-tab="academics">See Academics</button>
      </div>
      ${gradeCards.length ? `
        <div class="home-card-grid">
          ${gradeCards.map(({ subject, avg, last }) => `
            <article class="mini-card grade-card">
              <span class="grade-badge">${escapeHtml(avg)}%</span>
              <strong>${escapeHtml(subject.name)}</strong>
              <p>Last: ${escapeHtml(last.exam)} · ${escapeHtml(last.score)}/${escapeHtml(last.max)}</p>
            </article>`).join('')}
        </div>` : '<p class="muted">No grades yet. Add marks in Academics and your real subject cards will appear here.</p>'}
    </div>

    <div class="card">
      <h2 class="section-title">Today’s Timetable</h2>
      ${state.timetable.length ? state.timetable
        .map(
          (slot) => `
          <div class="row-item">
            <div>
              <strong>${escapeHtml(slot.title)}</strong>
              <div class="muted">${escapeHtml(slot.time)}</div>
            </div>
            <span class="chip-btn">${escapeHtml(slot.tag)}</span>
          </div>`
        )
        .join('') : '<p class="muted">No timetable yet. Add your first class or study session in Planner.</p>'}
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
      : subject.marks.map((mark) => ({ mark, pct: calcAssessmentPercentage(mark), dateKey: getAssessmentDateKey(mark) }))
          .filter((entry) => entry.pct !== null);
    const avg = entries.length
      ? Number((entries.reduce((sum, e) => sum + e.pct, 0) / entries.length).toFixed(1)) : null;
    const last = entries.length ? entries[entries.length - 1] : null;
    return { subject, avg, last, count: entries.length };
  });

  if (!targetCalc.touched && sub && sub.marks.length) {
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

  return `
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
        : '<p class="muted">No marks yet. Add your first subject and a dated assessment below — your real graph will appear here. INVICTUS does not invent grades.</p>'}
      ${selectedInterval ? `<p class="muted">${escapeHtml(selectedInterval.count)} assessment${selectedInterval.count === 1 ? '' : 's'} · average ${escapeHtml(selectedInterval.average)}%</p>` : ''}
    </section>

    <div class="card">
      <h2 class="section-title">Subjects</h2>
      <div class="form-row">
        <input class="input" id="subjectSearchInput" placeholder="Search subjects..." value="${escapeHtml(subjectSearchQuery)}" />
      </div>
      <div class="form-row">
        <input class="input" id="newSubjectInput" placeholder="New subject name..." />
        <button class="btn-primary" id="addSubjectBtn">Add</button>
      </div>
      <div class="subject-score-list">
        ${subjectRows.map(({ subject, avg, last, count }) => `
          <button type="button" class="subject-score-row ${sub && subject.id === sub.id ? 'selected' : ''}" data-select-sub="${escapeHtml(subject.id)}" aria-pressed="${sub && subject.id === sub.id}">
            <span class="score-circle" style="--score:${avg === null ? 0 : Math.max(0, Math.min(100, avg))}"><span>${avg === null ? '—' : `${escapeHtml(avg)}%`}</span></span>
            <span class="subject-score-main">
              <strong>${escapeHtml(subject.name)}</strong>
              <small>${last ? `Last: ${escapeHtml(last.mark.exam)} · ${escapeHtml(last.mark.score)}/${escapeHtml(last.mark.max)}${last.dateKey ? ` · ${escapeHtml(last.dateKey)}` : ''}`
                : (selectedInterval ? 'No marks in this interval' : 'No marks yet')}</small>
            </span>
            <span class="subject-score-meta">${count} mark${count === 1 ? '' : 's'}<small>${subject.total ? `${calcSubjectAttendancePct(subject)}% attendance` : 'No attendance yet'}</small></span>
          </button>`).join('') || (state.subjects.length ? '<p class="muted">No subjects match your search.</p>' : '<p class="muted">No subjects yet — add your first real subject above.</p>')}
      </div>
    </div>

    <section class="card" aria-label="Target marks calculator">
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

    <section class="card" aria-label="Attendance threshold">
      <h2 class="section-title">Attendance Threshold</h2>
      ${thresholdResult ? `
        <p class="muted">Your saved threshold is <strong>${escapeHtml(thresholdResult.thresholdPct)}%</strong>. Overall attendance: <strong>${thresholdResult.pct === null ? 'no classes recorded yet' : `${escapeHtml(thresholdResult.pct)}% (${escapeHtml(thresholdResult.attended)}/${escapeHtml(thresholdResult.total)})`}</strong>.</p>
        ${thresholdResult.pct === null ? '<p class="muted">Record Present/Absent from Home, then safe-to-miss guidance will appear here.</p>'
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
      <div class="card">
        <h2 class="section-title">${escapeHtml(sub.name)}</h2>
        <p class="muted">Avg: <strong>${sub.marks.length ? `${subAvg}%` : 'No marks yet'}</strong> · Syllabus: <strong>${syllPct}%</strong> · Attendance: <strong>${sub.total ? `${attPct}%` : 'No classes yet'}</strong></p>
        <div class="form-row">
          <input class="input" id="renameSubjectInput" value="${escapeHtml(sub.name)}" aria-label="Subject name" />
          <button class="btn-secondary" id="renameSubjectBtn">Rename</button>
          <button class="btn-secondary" id="deleteSubjectBtn">Delete</button>
        </div>

        <div class="form-row">
          <input class="input" id="examNameInput" placeholder="Exam (e.g. Unit Test 2)" />
          <input class="input" id="examScoreInput" type="number" min="0" step="any" placeholder="Score" aria-label="Score" />
          <input class="input" id="examMaxInput" type="number" min="1" step="any" value="100" aria-label="Maximum marks" />
        </div>
        <div class="form-row">
          <input class="input" id="examDateInput" type="date" value="${escapeHtml(todayDateString())}" aria-label="Assessment date" />
          <button class="btn-primary" id="saveMarkBtn">Save mark</button>
        </div>
        ${sub.marks.length ? [...sub.marks].reverse()
          .map((m) => `<div class="row-item"><span>${escapeHtml(m.exam)}${getAssessmentDateKey(m) ? `<small class="mark-date">${escapeHtml(getAssessmentDateKey(m))}</small>` : ''}</span><strong>${escapeHtml(m.score)}/${escapeHtml(m.max)} · ${escapeHtml(calcAssessmentPercentage(m))}%</strong></div>`)
          .join('') : '<p class="muted">No marks for this subject yet.</p>'}

        <div class="form-row">
          <input class="input" id="chapterTitleInput" placeholder="Add chapter..." />
          <button class="btn-primary" id="addChapterBtn">Add</button>
        </div>
        ${sub.chapters.length ? sub.chapters
          .map(
            (c) => `
            <div class="row-item">
              <span style="${c.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${escapeHtml(c.title)} ${c.tough ? '· Tough' : ''}</span>
              <button type="button" class="chip-btn" data-toggle-ch="${escapeHtml(c.id)}">${c.done ? 'Done' : 'Complete'}</button>
            </div>`
          )
          .join('') : '<p class="muted">No chapters yet.</p>'}

        <textarea class="textarea" id="subjectNoteArea" rows="2" placeholder="Subject notes...">${escapeHtml(sub.note || '')}</textarea>
      </div>`
        : '<div class="card"><p class="muted">After adding a subject, you can add its marks, chapters, attendance and notes here.</p></div>'
    }
  `;
}

function renderPlanner() {
  const mins = String(Math.floor(focusSeconds / 60)).padStart(2, '0');
  const secs = String(focusSeconds % 60).padStart(2, '0');

  return `
    <div class="card">
      <h2 class="section-title">Focus Timer · ${mins}:${secs}</h2>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="startTimerBtn">Start</button>
        <button type="button" class="btn-secondary" id="pauseTimerBtn">Pause</button>
        <button type="button" class="btn-secondary" id="resetTimerBtn">Reset</button>
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">Add Timetable Slot</h2>
      <div class="form-row">
        <input class="input" id="slotTitleInput" placeholder="Class or study session" />
        <input class="input" id="slotTimeInput" placeholder="14:00 – 14:50" />
        <button class="btn-primary" id="addSlotBtn">Add</button>
      </div>
      ${state.timetable.length ? state.timetable
        .map((t) => `<div class="row-item"><strong>${escapeHtml(t.title)}</strong><span class="muted">${escapeHtml(t.time)}</span></div>`)
        .join('') : '<p class="muted">No timetable slots yet.</p>'}
    </div>

    <div class="card">
      <h2 class="section-title">Upcoming Events</h2>
      ${state.events.length ? state.events
        .map((ev) => `<div class="row-item"><div><strong>${escapeHtml(ev.title)}</strong><div class="muted">${escapeHtml(ev.date)}</div></div><span class="chip-btn">${escapeHtml(ev.type)}</span></div>`)
        .join('') : '<p class="muted">No upcoming events yet.</p>'}
    </div>
  `;
}

function renderProgress() {
  const weak = findWeakestSubject(state.subjects);
  return `
    <div class="card">
      <h2 class="section-title">Performance & Streaks</h2>
      <p class="muted">Streak: <strong>${escapeHtml(state.streakDays)} days</strong> · Pomodoros: <strong>${escapeHtml(state.completedPomodoros)}</strong> · XP: <strong>${escapeHtml(state.points)}</strong></p>
      ${state.subjects.length ? state.subjects
        .map((s) => {
          const pct = calcSubjectAverage(s);
          return `
            <div style="margin-bottom:10px">
              <div class="row-item" style="margin-bottom:4px"><span>${escapeHtml(s.name)}</span><strong>${s.marks.length ? `${pct}%` : 'No marks yet'}</strong></div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join('') : '<p class="muted">No subjects yet. Your real progress will appear here after you add subjects and marks.</p>'}
      ${
        weak
          ? `<p class="muted">Focus priority: <strong>${escapeHtml(weak.name)}</strong> (${calcSubjectAverage(weak)}%)</p>`
          : ''
      }
    </div>
  `;
}

function renderGoals() {
  return `
    <div class="card">
      <h2 class="section-title">Goals & Targets</h2>
      <div class="form-row">
        <input class="input" id="goalTitleInput" placeholder="New academic goal..." />
        <input class="input" id="goalTargetInput" type="number" value="100" style="max-width:85px" />
        <button class="btn-primary" id="addGoalBtn">Add</button>
      </div>
      ${state.goals.length ? state.goals
        .map((g) => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          return `
            <div class="card" style="margin-bottom:10px">
              <div class="row-item" style="margin-bottom:4px"><strong>${escapeHtml(g.title)}</strong><span>${pct}%</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="row-item" style="margin-bottom:0">
                <span class="muted">${escapeHtml(g.current)} / ${escapeHtml(g.target)}</span>
                <button type="button" class="chip-btn" data-inc-goal="${escapeHtml(g.id)}">+1 Progress</button>
              </div>
            </div>`;
        })
        .join('') : '<p class="muted">No goals yet. Add your first real goal above.</p>'}
    </div>
  `;
}

function renderProfile() {
  return `
    <div class="card">
      <h2 class="section-title">Student Profile & Preferences</h2>
      <div class="form-row">
        <input class="input" id="profNameInput" value="${escapeHtml(state.profile.name)}" placeholder="Your name" />
        <input class="input" id="profClassInput" value="${escapeHtml(state.profile.classDivision)}" placeholder="Class / Division" />
      </div>
      <div class="form-row">
        <select class="select" id="profBoardSelect">
          <option value="" ${!state.profile.educationSystem ? 'selected' : ''}>Education system not set</option>
          <option ${state.profile.educationSystem === 'Maharashtra State Board / HSC' ? 'selected' : ''}>Maharashtra State Board / HSC</option>
          <option ${state.profile.educationSystem === 'CBSE' ? 'selected' : ''}>CBSE</option>
          <option ${state.profile.educationSystem === 'University / College' ? 'selected' : ''}>University / College</option>
        </select>
        <button type="button" class="btn-primary" id="saveProfileBtn">Save</button>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-secondary" id="themeToggleBtn">Toggle Light/Dark</button>
        <button type="button" class="btn-secondary" id="exportJsonBtn">Export JSON</button>
        <label class="btn-secondary" for="importJsonInput">Import JSON</label>
        <input class="input" id="importJsonInput" type="file" accept="application/json,.json" hidden />
        <button type="button" class="btn-secondary" id="restoreRollbackBtn">Restore Rollback</button>
        <button type="button" class="btn-secondary" id="resetDbBtn">Reset Data</button>
      </div>
      <p class="muted">Import shows a preview and asks for confirmation before replacing data. A rollback copy is saved first.</p>
    </div>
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
    const warningText = preview.warnings.length
      ? `\n\nWarnings:\n${preview.warnings.join('\n')}`
      : '';
    const confirmed = window.confirm(
      `Import this ${preview.format} backup?\n\n${countsSummary(preview.counts)}${warningText}\n\n` +
      'Current data will be replaced only after a rollback copy is saved.'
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
  } catch (error) {
    setAppStatus(`Import failed. Existing data was not changed. ${error.message}`, true);
    renderApp();
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
    btn.onclick = () => {
      if (!state) return;
      activeTab = btn.dataset.tab;
      renderApp();
    };
  });

  const reloadExternalBtn = document.getElementById('reloadExternalBtn');
  if (reloadExternalBtn) {
    reloadExternalBtn.onclick = async () => {
      pendingExternalReload = false;
      state = await InvictusDB.loadState();
      confirmedState = state;
      databaseRevision = await InvictusDB.getRevision();
      setAppStatus('Latest data loaded.');
      renderApp();
    };
  }

  if (!state) return;

  document.getElementById('alertsBtn').onclick = () => {
    const panel = document.getElementById('alertsPanel');
    panel.innerHTML = state.notifications.length
      ? state.notifications
          .map((n) => `<div class="row-item"><span>${escapeHtml(n.text)}</span></div>`)
          .join('')
      : '<div class="row-item"><span>No notifications yet.</span></div>';
    panel.classList.toggle('hidden');
  };

  document.querySelectorAll('[data-home-tab]').forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.homeTab;
      renderApp();
    };
  });

  document.querySelectorAll('[data-att-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.attSub,
        date: todayDateString(),
        status: 'present',
      }),
      'Attendance saved.'
    );
  });
  document.querySelectorAll('[data-abs-sub]').forEach((btn) => {
    btn.onclick = () => performDbOperation(
      () => InvictusDB.attendance.create({
        subjectId: btn.dataset.absSub,
        date: todayDateString(),
        status: 'absent',
      }),
      'Attendance saved.'
    );
  });

  const quickHwBtn = document.getElementById('quickHwBtn');
  if (quickHwBtn) {
    quickHwBtn.onclick = () => {
      const val = document.getElementById('quickHwInput').value;
      if (!val.trim()) return;
      performDbOperation(
        () => InvictusDB.tasks.create({
          subjectId: state.subjects[0]?.id || null,
          subject: state.subjects[0]?.name || 'General',
          title: val.trim(),
          due: 'Tomorrow',
          priority: 'Medium',
          done: false,
        }),
        'Task saved.'
      );
    };
  }

  document.querySelectorAll('[data-toggle-hw]').forEach((btn) => {
    btn.onclick = () => commit(toggleHomeworkTask(state, btn.dataset.toggleHw));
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

  const addSubBtn = document.getElementById('addSubjectBtn');
  if (addSubBtn) {
    addSubBtn.onclick = async () => {
      const val = document.getElementById('newSubjectInput').value.trim();
      if (!val) return;
      const created = await performDbOperation(
        () => InvictusDB.subjects.create({ name: val }),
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
      const assessmentCount = subject.marks.length;
      const chapterCount = subject.chapters.length;
      const attendanceCount = state.attendanceRecords
        .filter((record) => record.subjectId === subject.id).length;
      const taskCount = state.homework
        .filter((task) => task.subjectId === subject.id).length;
      const timetableCount = state.timetable
        .filter((entry) => entry.subjectId === subject.id).length;
      const confirmed = window.confirm(
        `Delete ${subject.name}?\n\n` +
        `${assessmentCount} marks, ${attendanceCount} dated attendance records and ` +
        `${chapterCount} chapters will be deleted. ${taskCount} tasks and ` +
        `${timetableCount} timetable entries will be kept but unlinked.`
      );
      if (!confirmed) return;
      performDbOperation(
        () => InvictusDB.subjects.remove(subject.id),
        'Subject deleted.'
      );
    };
  }

  document.querySelectorAll('[data-interval]').forEach((btn) => {
    btn.onclick = () => {
      academicIntervalKey = btn.dataset.interval;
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
      commit(addExamScore(state, selectedSubjectId, exam, score, max, date || null), 'Mark saved.');
    };
  }

  const addChapterBtn = document.getElementById('addChapterBtn');
  if (addChapterBtn) {
    addChapterBtn.onclick = () => {
      const title = document.getElementById('chapterTitleInput').value;
      commit(addChapterToSubject(state, selectedSubjectId, title, false));
    };
  }

  document.querySelectorAll('[data-toggle-ch]').forEach((btn) => {
    btn.onclick = () => commit(toggleChapterStatus(state, selectedSubjectId, btn.dataset.toggleCh));
  });

  const noteArea = document.getElementById('subjectNoteArea');
  if (noteArea) {
    noteArea.onchange = (e) => commit(updateSubjectNote(state, selectedSubjectId, e.target.value));
  }

  const startTimerBtn = document.getElementById('startTimerBtn');
  if (startTimerBtn) {
    startTimerBtn.onclick = () => {
      if (focusInterval) return;
      focusInterval = setInterval(() => {
        if (focusSeconds > 1) {
          focusSeconds -= 1;
          renderApp();
        } else {
          clearInterval(focusInterval);
          focusInterval = null;
          focusSeconds = 25 * 60;
          commit({ ...state, completedPomodoros: state.completedPomodoros + 1, points: state.points + 50 });
        }
      }, 1000);
    };
  }

  const pauseTimerBtn = document.getElementById('pauseTimerBtn');
  if (pauseTimerBtn) {
    pauseTimerBtn.onclick = () => {
      clearInterval(focusInterval);
      focusInterval = null;
    };
  }

  const resetTimerBtn = document.getElementById('resetTimerBtn');
  if (resetTimerBtn) {
    resetTimerBtn.onclick = () => {
      clearInterval(focusInterval);
      focusInterval = null;
      focusSeconds = 25 * 60;
      renderApp();
    };
  }

  const addSlotBtn = document.getElementById('addSlotBtn');
  if (addSlotBtn) {
    addSlotBtn.onclick = () => {
      const title = document.getElementById('slotTitleInput').value;
      const time = document.getElementById('slotTimeInput').value;
      commit(addTimetableEntry(state, time, title));
    };
  }

  const addGoalBtn = document.getElementById('addGoalBtn');
  if (addGoalBtn) {
    addGoalBtn.onclick = () => {
      const title = document.getElementById('goalTitleInput').value;
      const target = document.getElementById('goalTargetInput').value;
      commit(addStudentGoal(state, title, target));
    };
  }

  document.querySelectorAll('[data-inc-goal]').forEach((btn) => {
    btn.onclick = () => commit(incrementStudentGoal(state, btn.dataset.incGoal));
  });

  const saveProfileBtn = document.getElementById('saveProfileBtn');
  if (saveProfileBtn) {
    saveProfileBtn.onclick = () => {
      commit(
        updateProfileSettings(state, {
          name: document.getElementById('profNameInput').value || 'Student',
          classDivision: document.getElementById('profClassInput').value,
          educationSystem: document.getElementById('profBoardSelect').value,
        })
      );
    };
  }

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) themeToggleBtn.onclick = () => commit(toggleDarkTheme(state));

  const exportJsonBtn = document.getElementById('exportJsonBtn');
  if (exportJsonBtn) {
    exportJsonBtn.onclick = async () => {
      try {
        await exportBackupJson();
        setAppStatus('Backup export prepared.');
      } catch (error) {
        setAppStatus(`Export failed: ${error.message}`, true);
      }
      renderApp();
    };
  }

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
      performDbOperation(
        () => InvictusDB.restoreRollback({ confirmed: true }),
        'Rollback copy restored.'
      );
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
      performDbOperation(
        () => resetInvictusDb({ confirmed: true }),
        'Clean setup ready. A rollback copy is available.'
      );
    };
  }
}

function renderLoading() {
  return `
    <div class="card">
      <h2 class="section-title">Loading INVICTUS</h2>
      <p class="muted">Opening your offline database…</p>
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
        <label class="btn-secondary" for="recoveryImportInput">Import Backup</label>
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
  let screen = '';
  if (activeTab === 'home') screen = renderHome();
  else if (activeTab === 'academics') screen = renderAcademics();
  else if (activeTab === 'planner') screen = renderPlanner();
  else if (activeTab === 'progress') screen = renderProgress();
  else if (activeTab === 'goals') screen = renderGoals();
  else if (activeTab === 'profile') screen = renderProfile();
  container.innerHTML = renderStatus() + screen;
  bindEvents();
}

async function initializeApp() {
  startupError = null;
  renderApp();
  try {
    state = await loadInvictusDb();
    confirmedState = state;
    databaseRevision = await InvictusDB.getRevision();
    selectedSubjectId = state.subjects[0]?.id || '';
    recoveryInfo = null;
    setAppStatus('');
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
      state = await InvictusDB.loadState();
      confirmedState = state;
      databaseRevision = await InvictusDB.getRevision();
      setAppStatus('Data updated from another tab.');
      renderApp();
    } catch (error) {
      pendingExternalReload = true;
      setAppStatus(`Data changed in another tab, but reload failed: ${error.message}`, true);
      renderApp();
    }
  });
}

initializeApp();
