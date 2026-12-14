let state = loadInvictusDb();
let activeTab = 'home';
let selectedSubjectId = state.subjects[0]?.id || '';
let focusSeconds = 25 * 60;
let focusInterval = null;

function commit(nextState) {
  state = nextState;
  saveInvictusDb(state);
  renderApp();
}

function applyTheme() {
  document.body.classList.toggle('invictus-light', !state.preferences.darkMode);
  document.getElementById('boardLabel').textContent = state.profile.educationSystem;
  document.getElementById('welcomeTitle').textContent = `Hello, ${state.profile.name}!`;
  document.getElementById('streakPill').textContent = `${state.streakDays}d streak`;

  const unread = state.notifications.filter((n) => !n.read).length;
  const badge = document.getElementById('unreadBadge');
  badge.textContent = String(unread);
  badge.classList.toggle('hidden', unread === 0);
}

function renderHome() {
  const avgPct = calcOverallPercentage(state.subjects);
  const cgpa = calcCgpaFromPercentage(avgPct);
  const att = calcOverallAttendance(state.subjects);
  const pendingCount = state.homework.filter((h) => !h.done).length;

  return `
    <div class="stats-grid">
      <div class="stat-box highlight">
        <p class="stat-label">Average</p>
        <p class="stat-value">${avgPct}%</p>
        <p class="stat-sub">GPA ${cgpa}/10</p>
      </div>
      <div class="stat-box">
        <p class="stat-label">Attendance</p>
        <p class="stat-value">${att.pct}%</p>
        <p class="stat-sub">${att.attended}/${att.total}</p>
      </div>
      <div class="stat-box">
        <p class="stat-label">Homework</p>
        <p class="stat-value">${pendingCount}</p>
        <p class="stat-sub">Pending</p>
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">Quick Add Homework</h2>
      <div class="form-row">
        <input class="input" id="quickHwInput" placeholder="Add task for tomorrow..." />
        <button class="btn-primary" id="quickHwBtn">Add</button>
      </div>
      <div class="chip-row">
        ${state.subjects
          .map(
            (s) =>
              `<button type="button" class="chip-btn" data-att-sub="${s.id}">+ Present: ${s.name}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">Today’s Timetable</h2>
      ${state.timetable
        .map(
          (slot) => `
          <div class="row-item">
            <div>
              <strong>${slot.title}</strong>
              <div class="muted">${slot.time}</div>
            </div>
            <span class="chip-btn">${slot.tag}</span>
          </div>`
        )
        .join('')}
    </div>

    <div class="card">
      <h2 class="section-title">Assignments</h2>
      ${state.homework
        .map(
          (h) => `
          <div class="row-item">
            <div>
              <strong style="${h.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${h.title}</strong>
              <div class="muted">${h.subject} · ${h.due}</div>
            </div>
            <button type="button" class="chip-btn" data-toggle-hw="${h.id}">
              ${h.done ? 'Done' : 'Mark Done'}
            </button>
          </div>`
        )
        .join('')}
    </div>
  `;
}

function renderAcademics() {
  const sub = state.subjects.find((s) => s.id === selectedSubjectId) || state.subjects[0];
  const subAvg = sub ? calcSubjectAverage(sub) : 0;
  const syllPct = sub ? calcSyllabusCompletion(sub) : 0;
  const attPct = sub ? calcSubjectAttendancePct(sub) : 0;

  return `
    <div class="card">
      <h2 class="section-title">Subjects</h2>
      <div class="form-row">
        <input class="input" id="newSubjectInput" placeholder="New subject name..." />
        <button class="btn-primary" id="addSubjectBtn">Add</button>
      </div>
      <div class="chip-row">
        ${state.subjects
          .map(
            (s) =>
              `<button type="button" class="chip-btn" data-select-sub="${s.id}">${s.name}</button>`
          )
          .join('')}
      </div>
    </div>

    ${
      sub
        ? `
      <div class="card">
        <h2 class="section-title">${sub.name}</h2>
        <p class="muted">Avg: <strong>${subAvg}%</strong> · Syllabus: <strong>${syllPct}%</strong> · Attendance: <strong>${attPct}%</strong></p>

        <div class="form-row">
          <input class="input" id="examNameInput" placeholder="Exam (e.g. Unit Test 2)" />
          <input class="input" id="examScoreInput" type="number" placeholder="Marks /100" />
          <button class="btn-primary" id="saveMarkBtn">Save</button>
        </div>
        ${sub.marks
          .map((m) => `<div class="row-item"><span>${m.exam}</span><strong>${m.score}/${m.max}</strong></div>`)
          .join('')}

        <div class="form-row">
          <input class="input" id="chapterTitleInput" placeholder="Add chapter..." />
          <button class="btn-primary" id="addChapterBtn">Add</button>
        </div>
        ${sub.chapters
          .map(
            (c) => `
            <div class="row-item">
              <span style="${c.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${c.title} ${c.tough ? '· Tough' : ''}</span>
              <button type="button" class="chip-btn" data-toggle-ch="${c.id}">${c.done ? 'Done' : 'Complete'}</button>
            </div>`
          )
          .join('')}

        <textarea class="textarea" id="subjectNoteArea" rows="2" placeholder="Subject notes...">${sub.note || ''}</textarea>
      </div>`
        : ''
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
      ${state.timetable
        .map((t) => `<div class="row-item"><strong>${t.title}</strong><span class="muted">${t.time}</span></div>`)
        .join('')}
    </div>

    <div class="card">
      <h2 class="section-title">Upcoming Events</h2>
      ${state.events
        .map((ev) => `<div class="row-item"><div><strong>${ev.title}</strong><div class="muted">${ev.date}</div></div><span class="chip-btn">${ev.type}</span></div>`)
        .join('')}
    </div>
  `;
}

function renderProgress() {
  const weak = findWeakestSubject(state.subjects);
  return `
    <div class="card">
      <h2 class="section-title">Performance & Streaks</h2>
      <p class="muted">Streak: <strong>${state.streakDays} days</strong> · Pomodoros: <strong>${state.completedPomodoros}</strong> · XP: <strong>${state.points}</strong></p>
      ${state.subjects
        .map((s) => {
          const pct = calcSubjectAverage(s);
          return `
            <div style="margin-bottom:10px">
              <div class="row-item" style="margin-bottom:4px"><span>${s.name}</span><strong>${pct}%</strong></div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join('')}
      ${
        weak
          ? `<p class="muted">Focus priority: <strong>${weak.name}</strong> (${calcSubjectAverage(weak)}%)</p>`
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
      ${state.goals
        .map((g) => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          return `
            <div class="card" style="margin-bottom:10px">
              <div class="row-item" style="margin-bottom:4px"><strong>${g.title}</strong><span>${pct}%</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="row-item" style="margin-bottom:0">
                <span class="muted">${g.current} / ${g.target}</span>
                <button type="button" class="chip-btn" data-inc-goal="${g.id}">+1 Progress</button>
              </div>
            </div>`;
        })
        .join('')}
    </div>
  `;
}

function renderProfile() {
  return `
    <div class="card">
      <h2 class="section-title">Student Profile & Preferences</h2>
      <div class="form-row">
        <input class="input" id="profNameInput" value="${state.profile.name}" placeholder="Your name" />
        <input class="input" id="profClassInput" value="${state.profile.classDivision}" placeholder="Class / Division" />
      </div>
      <div class="form-row">
        <select class="select" id="profBoardSelect">
          <option ${state.profile.educationSystem === 'Maharashtra State Board / HSC' ? 'selected' : ''}>Maharashtra State Board / HSC</option>
          <option ${state.profile.educationSystem === 'CBSE' ? 'selected' : ''}>CBSE</option>
          <option ${state.profile.educationSystem === 'University / College' ? 'selected' : ''}>University / College</option>
        </select>
        <button type="button" class="btn-primary" id="saveProfileBtn">Save</button>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-secondary" id="themeToggleBtn">Toggle Light/Dark</button>
        <button type="button" class="btn-secondary" id="exportJsonBtn">Export JSON</button>
        <button type="button" class="btn-secondary" id="resetDbBtn">Reset Data</button>
      </div>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
    btn.onclick = () => {
      activeTab = btn.dataset.tab;
      renderApp();
    };
  });

  document.getElementById('alertsBtn').onclick = () => {
    const panel = document.getElementById('alertsPanel');
    panel.innerHTML = state.notifications
      .map((n) => `<div class="row-item"><span>${n.text}</span></div>`)
      .join('');
    panel.classList.toggle('hidden');
  };

  document.querySelectorAll('[data-att-sub]').forEach((btn) => {
    btn.onclick = () => commit(recordAttendance(state, btn.dataset.attSub, true));
  });

  const quickHwBtn = document.getElementById('quickHwBtn');
  if (quickHwBtn) {
    quickHwBtn.onclick = () => {
      const val = document.getElementById('quickHwInput').value;
      commit(addHomeworkTask(state, state.subjects[0]?.name, val));
    };
  }

  document.querySelectorAll('[data-toggle-hw]').forEach((btn) => {
    btn.onclick = () => commit(toggleHomeworkTask(state, btn.dataset.toggleHw));
  });

  const addSubBtn = document.getElementById('addSubjectBtn');
  if (addSubBtn) {
    addSubBtn.onclick = () => {
      const val = document.getElementById('newSubjectInput').value;
      commit(addSubjectRecord(state, val));
    };
  }

  document.querySelectorAll('[data-select-sub]').forEach((btn) => {
    btn.onclick = () => {
      selectedSubjectId = btn.dataset.selectSub;
      renderApp();
    };
  });

  const saveMarkBtn = document.getElementById('saveMarkBtn');
  if (saveMarkBtn) {
    saveMarkBtn.onclick = () => {
      const exam = document.getElementById('examNameInput').value;
      const score = document.getElementById('examScoreInput').value;
      if (score !== '') commit(addExamScore(state, selectedSubjectId, exam, score));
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
  if (exportJsonBtn) exportJsonBtn.onclick = () => exportBackupJson(state);

  const resetDbBtn = document.getElementById('resetDbBtn');
  if (resetDbBtn) resetDbBtn.onclick = () => commit(resetInvictusDb());
}

function renderApp() {
  applyTheme();
  const container = document.getElementById('viewContainer');
  if (activeTab === 'home') container.innerHTML = renderHome();
  else if (activeTab === 'academics') container.innerHTML = renderAcademics();
  else if (activeTab === 'planner') container.innerHTML = renderPlanner();
  else if (activeTab === 'progress') container.innerHTML = renderProgress();
  else if (activeTab === 'goals') container.innerHTML = renderGoals();
  else if (activeTab === 'profile') container.innerHTML = renderProfile();
  bindEvents();
}

renderApp();
