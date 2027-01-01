// Step 42 — Global Education UI: onboarding wizard, 6-subject
// selection, confirmation, personal curriculum dashboard, textbook
// library, global search, coverage tracker. Premium purple/black,
// mobile-first. All data from global-edu.js (honest statuses).
let eduDraft = null;
let eduStep = 1;
let eduMessage = '';
let eduSubjectQuery = '';
let eduSubjectGroup = 'Core';
let eduSearchQuery = '';
let eduBoardQuery = '';

function eduNewDraft() {
  const saved = eduProfile(state);
  return saved ? {
    countryCode: saved.countryCode, region: saved.region,
    city: saved.city, boardId: saved.boardId,
    boardName: saved.boardName, boardRequested: saved.boardRequested,
    level: saved.level, grade: saved.grade,
    academicYear: saved.academicYear, stream: saved.stream,
    curriculum: saved.curriculum, medium: saved.medium,
    qualification: saved.qualification,
    subjects: (saved.subjects || []).map((s) => ({
      name: s.name, group: s.group || 'Core' })),
  } : {
    countryCode: 'IN', region: '', city: '', boardId: '',
    boardName: '', boardRequested: false, level: '', grade: '',
    academicYear: '', stream: '', curriculum: '', medium: 'English',
    qualification: '', subjects: [],
  };
}
function eduOptions(values, selected, placeholder) {
  return `<option value="">${escapeHtml(placeholder)}</option>` +
    values.map((v) => {
      const value = typeof v === 'string' ? v : v.value;
      const label = typeof v === 'string' ? v : v.label;
      return `<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');
}
function eduStatusChip(status) {
  return `<span class="type-chip edu-status-${escapeHtml(status)}">${escapeHtml(EDU_STATUS_LABELS[status] || status)}</span>`;
}
function renderGlobalEdu() {
  if (!eduDraft) eduDraft = eduNewDraft();
  const profile = eduProfile(state);
  const steps = ['Location', 'Board', 'Academic', '6 Subjects', 'Confirm'];
  let body = '';
  if (eduStep === 1) body = eduStepLocation();
  else if (eduStep === 2) body = eduStepBoard();
  else if (eduStep === 3) body = eduStepAcademic();
  else if (eduStep === 4) body = eduStepSubjects();
  else body = eduStepConfirm();
  return `
  <section class="card edu-hero" aria-label="Global education">
    ${renderMoreBack('Global Education')}
    <p class="muted">Your country, board, class and maximum 6 subjects.
    Board data shows its verification status honestly — nothing is
    called verified without an official source.</p>
    ${profile ? `<p class="edu-current"><strong>Current:</strong>
      ${escapeHtml(profile.countryName)}${profile.region ? ` · ${escapeHtml(profile.region)}` : ''}
      · ${escapeHtml(profile.boardAbbreviation || profile.boardName)}
      · ${escapeHtml(profile.grade)} · ${profile.subjects.length}/6 subjects</p>` : ''}
    <ol class="edu-progress" aria-label="Setup progress">
      ${steps.map((label, i) => `<li class="${eduStep === i + 1 ? 'active' : ''}${eduStep > i + 1 ? ' done' : ''}">
        <button type="button" data-edu-goto="${i + 1}">${i + 1}. ${label}</button></li>`).join('')}
    </ol>
    ${eduMessage ? `<p class="edu-message" role="status">${escapeHtml(eduMessage)}</p>` : ''}
    ${body}
  </section>
  ${eduDashboardHtml(profile)}
  ${eduTextbooksHtml(profile)}
  ${eduSearchHtml()}
  ${eduCoverageHtml()}`;
}
function eduNavButtons(backLabel, nextLabel) {
  return `<div class="chip-row edu-nav">
    ${eduStep > 1 ? `<button type="button" class="btn-secondary" data-edu-back="1">‹ ${backLabel}</button>` : ''}
    <button type="button" class="btn-primary" data-edu-next="1">${nextLabel} ›</button>
  </div>`;
}
function eduStepLocation() {
  const regions = eduRegionsFor(eduDraft.countryCode);
  return `<h3>Where do you study?</h3>
  <label class="field-label" for="eduCountry">Country</label>
  <input class="input" id="eduCountrySearch" type="search"
    placeholder="Search countries…" aria-label="Search countries" />
  <select class="input" id="eduCountry" aria-label="Country">
    ${eduOptions(EDU_COUNTRIES.map((c) => ({ value: c.code, label: c.name })), eduDraft.countryCode, 'Select country')}
  </select>
  <label class="field-label" for="eduRegion">State / Province / Region</label>
  ${regions.length
    ? `<select class="input" id="eduRegion" aria-label="State or region">${eduOptions(regions, eduDraft.region, 'Select state / region')}</select>`
    : `<input class="input" id="eduRegion" value="${escapeHtml(eduDraft.region)}" placeholder="Type your state / region (unverified list for this country)" aria-label="State or region" />`}
  <label class="field-label" for="eduCity">City (optional)</label>
  <input class="input" id="eduCity" value="${escapeHtml(eduDraft.city)}" placeholder="Your city" />
  ${eduNavButtons('', 'Choose board')}`;
}
function eduStepBoard() {
  const boards = eduSearchBoards(eduBoardQuery, eduDraft.countryCode,
    eduDraft.region, 60);
  const requests = state.preferences?.boardRequests || [];
  return `<h3>Your education board</h3>
  <p class="muted">${escapeHtml(eduCountry(eduDraft.countryCode)?.name || '')}${eduDraft.region ? ` · ${escapeHtml(eduDraft.region)}` : ''} — national, state and international boards.</p>
  <input class="input" id="eduBoardSearch" type="search" value="${escapeHtml(eduBoardQuery)}"
    placeholder="Search boards (CBSE, MSBSHSE, IB…)" aria-label="Search boards" />
  <div class="edu-board-list" role="listbox" aria-label="Education boards">
    ${boards.map((b) => `<button type="button" role="option"
      aria-selected="${eduDraft.boardId === b.id}"
      class="edu-board-row${eduDraft.boardId === b.id ? ' selected' : ''}"
      data-edu-board="${escapeHtml(b.id)}">
      <span><strong>${escapeHtml(b.abbreviation)}</strong> — ${escapeHtml(b.name)}
      <small>${escapeHtml(b.region || (b.scope === 'international' ? 'International' : eduCountry(b.countryCode)?.name || ''))}${b.classes ? ` · ${escapeHtml(b.classes)}` : ''}</small></span>
      ${eduStatusChip(b.status)}</button>`).join('') ||
      '<p class="muted">No seeded board matches. Request your board below — it stays unverified until checked against an official source.</p>'}
  </div>
  <details class="edu-request">
    <summary>My board is missing — request it</summary>
    <input class="input" id="eduRequestBoardName" placeholder="Board name" aria-label="Requested board name" />
    <button type="button" class="btn-secondary" id="eduRequestBoardBtn">Save board request (unverified)</button>
    ${requests.length ? `<p class="muted">Saved requests: ${requests.map((r) => escapeHtml(r.boardName)).join(', ')} — awaiting verification, never shown as verified.</p>` : ''}
  </details>
  ${eduNavButtons('Location', 'Academic details')}`;
}
function eduStepAcademic() {
  return `<h3>Academic details</h3>
  <label class="field-label" for="eduLevel">Academic level</label>
  <select class="input" id="eduLevel">${eduOptions(EDU_LEVELS.map((l) => l.name), eduDraft.level, 'Select level')}</select>
  <label class="field-label" for="eduGrade">Class / Grade</label>
  <select class="input" id="eduGrade">${eduOptions(EDU_GRADES.map((g) => g.name), eduDraft.grade, 'Select class / grade')}</select>
  <label class="field-label" for="eduYear">Academic year</label>
  <input class="input" id="eduYear" value="${escapeHtml(eduDraft.academicYear)}" placeholder="e.g. 2026-27" />
  <label class="field-label" for="eduStream">Stream</label>
  <select class="input" id="eduStream">${eduOptions(EDU_STREAMS, eduDraft.stream, 'Select stream')}</select>
  <label class="field-label" for="eduCurriculum">Curriculum / version</label>
  <input class="input" id="eduCurriculum" value="${escapeHtml(eduDraft.curriculum)}" placeholder="e.g. State curriculum 2026" />
  <label class="field-label" for="eduMedium">Medium of instruction</label>
  <select class="input" id="eduMedium">${eduOptions(EDU_MEDIUMS, eduDraft.medium, 'Select medium')}</select>
  <label class="field-label" for="eduQualification">Examination qualification</label>
  <input class="input" id="eduQualification" value="${escapeHtml(eduDraft.qualification)}" placeholder="e.g. HSC, CBSE Class 12, IGCSE" />
  ${eduNavButtons('Board', 'Choose 6 subjects')}`;
}
function eduStepSubjects() {
  const picks = eduDraft.subjects;
  const full = picks.length >= EDU_MAX_SUBJECTS;
  const results = typeof subjectSearchCatalogue === 'function'
    ? subjectSearchCatalogue(eduSubjectQuery,
        { stream: eduDraft.stream === 'General / Other' ? '' : eduDraft.stream, limit: 40 })
    : [];
  const example = EDU_EXAMPLE_COMBOS[eduDraft.stream];
  return `<h3>Choose your subjects</h3>
  <p class="edu-counter" aria-live="polite"><strong>${picks.length}/6</strong> subjects selected</p>
  ${full ? '<p class="edu-message">You have selected the maximum of 6 subjects.</p>' : ''}
  <p class="muted">Maximum 6 subjects. Board-prescribed combinations are
  shown only where verified; catalogue subjects below are unverified for
  board rules — your official qualification may require a different
  combination, and INVICTUS will never call an unverified combination
  board-approved.</p>
  ${example ? `<button type="button" class="btn-secondary" id="eduExampleBtn">Use ${escapeHtml(eduDraft.stream)} example (6 subjects, example only)</button>` : ''}
  <div class="chip-row" aria-label="Selected subjects">
    ${picks.map((p) => `<button type="button" class="chip-btn edu-pick"
      data-edu-remove="${escapeHtml(p.name)}"
      aria-label="Remove ${escapeHtml(p.name)}">${escapeHtml(p.name)} · ${escapeHtml(p.group)} ✕</button>`).join('') ||
      '<span class="muted">No subjects yet — select at least 1.</span>'}
  </div>
  <label class="field-label" for="eduSubjectGroup">Group for next subject</label>
  <select class="input" id="eduSubjectGroup">${eduOptions(EDU_SUBJECT_GROUPS, eduSubjectGroup, 'Group')}</select>
  <input class="input" id="eduSubjectSearch" type="search" value="${escapeHtml(eduSubjectQuery)}"
    placeholder="Search 1,296 subjects (BK, OC, SP…)" aria-label="Search subjects" />
  <div class="edu-subject-list">
    ${results.map((s) => {
      const selected = picks.some((p) => eduNorm(p.name) === eduNorm(s.name));
      return `<button type="button" class="edu-subject-row${selected ? ' selected' : ''}"
        data-edu-subject="${escapeHtml(s.name)}" ${!selected && full ? 'disabled' : ''}
        aria-pressed="${selected}">
        <span>${escapeHtml(s.name)}<small>${escapeHtml(s.category)}</small></span>
        <span>${selected ? '✓ Selected' : full ? '6/6 full' : '+ Add'}</span></button>`;
    }).join('')}
  </div>
  ${eduNavButtons('Academic', 'Review & confirm')}`;
}
function eduStepConfirm() {
  const board = eduBoardById(eduDraft.boardId);
  const rows = [
    ['Country', eduCountry(eduDraft.countryCode)?.name || '', 1],
    ['State / Region', eduDraft.region || '—', 1],
    ['City', eduDraft.city || '—', 1],
    ['Education Board', board ? `${board.name} (${board.abbreviation}) · ${EDU_STATUS_LABELS[board.status]}` : (eduDraft.boardName || '—'), 2],
    ['Class / Grade', eduDraft.grade || '—', 3],
    ['Academic Year', eduDraft.academicYear || '—', 3],
    ['Stream', eduDraft.stream || '—', 3],
    ['Medium', eduDraft.medium || '—', 3],
    ['Subjects', eduDraft.subjects.map((s) => `${s.name} (${s.group})`).join(', ') || '—', 4],
    ['Total selected subjects', `${eduDraft.subjects.length}/6`, 4],
  ];
  return `<h3>Confirm your education profile</h3>
  ${rows.map(([label, value, step]) => `<div class="edu-confirm-row">
    <span><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong></span>
    <button type="button" class="btn-secondary" data-edu-goto="${step}">Edit</button></div>`).join('')}
  <p class="muted">Saving updates your dashboard, My Subjects and AI Study
  context. Changing board/class never deletes your marks, notes or history.</p>
  <div class="chip-row edu-nav">
    <button type="button" class="btn-secondary" data-edu-back="1">‹ Subjects</button>
    <button type="button" class="btn-primary" id="eduConfirmBtn">Confirm and Save</button>
  </div>`;
}
function eduDashboardHtml(profile) {
  if (!profile) {
    return `<section class="card" aria-label="Personal curriculum">
      <h3 class="menu-more-title">Personal curriculum dashboard</h3>
      <p class="muted">Complete the setup above and your dashboard, subjects and AI Study will follow your exact board and class.</p></section>`;
  }
  return `<section class="card" aria-label="Personal curriculum">
    <h3 class="menu-more-title">My curriculum</h3>
    <p>${escapeHtml(profile.countryName)}${profile.region ? ` · ${escapeHtml(profile.region)}` : ''}
    · ${escapeHtml(profile.boardAbbreviation || profile.boardName)}
    · ${escapeHtml(profile.grade)}${profile.stream ? ` · ${escapeHtml(profile.stream)}` : ''}</p>
    <div class="chip-row">${profile.subjects.map((s) =>
      `<span class="chip-btn">${escapeHtml(s.name)}</span>`).join('')}</div>
    <p class="muted">Syllabus/chapters for this board: ${profile.boardStatus === 'verified'
      ? 'verified data shown in AI Study.'
      : 'awaiting verification — AI Study will say so instead of guessing.'}</p>
    <div class="chip-row">
      <button type="button" class="btn-secondary" data-home-tab="ai-study">Open AI Study</button>
      <button type="button" class="btn-secondary" data-home-tab="academics">My Subjects & marks</button>
    </div></section>`;
}
function eduTextbooksHtml(profile) {
  const mine = eduTextbooksFor(profile);
  const list = mine.length ? mine : EDU_TEXTBOOKS;
  return `<section class="card" aria-label="Textbook library">
    <h3 class="menu-more-title">Textbook library</h3>
    <p class="muted">${mine.length ? 'Matched to your curriculum.' :
      'Verified seed only — the library grows by official verification, never invented books or dummy download links.'}</p>
    ${list.map((t) => `<article class="edu-book">
      <strong>${escapeHtml(t.title)}</strong> ${eduStatusChip(t.status)}
      <p class="muted">${escapeHtml(t.subject)} · ${escapeHtml(t.grade)} ·
      ${escapeHtml(t.boardName)} · ${escapeHtml(t.publisher || 'Publisher awaiting verification')}
      ${t.isbn ? ` · ISBN ${escapeHtml(t.isbn)}` : ' · ISBN awaiting verification'}</p>
      ${t.chapters?.length ? `<p class="muted">Chapters: ${t.chapters.map(escapeHtml).join(' · ')}</p>` : ''}
      ${t.officialUrl ? `<a href="${escapeHtml(t.officialUrl)}" target="_blank" rel="noopener noreferrer">Official source</a>` : '<p class="muted">Official link awaiting verification.</p>'}
    </article>`).join('')}
  </section>`;
}
function eduSearchHtml() {
  const results = eduGlobalSearch(eduSearchQuery, 40);
  return `<section class="card" aria-label="Global education search">
    <h3 class="menu-more-title">Global search</h3>
    <input class="input" id="eduGlobalSearch" type="search" value="${escapeHtml(eduSearchQuery)}"
      placeholder="Country, state, board, subject, textbook, publisher…" aria-label="Global education search" />
    ${eduSearchQuery ? (results.length
      ? results.map((r) => `<div class="edu-confirm-row"><span>
          <small>${escapeHtml(r.kind)}</small><strong>${escapeHtml(r.label)}</strong></span>
          <span class="muted">${escapeHtml(r.detail)}</span></div>`).join('')
      : '<p class="muted">No matches in the current directory.</p>') : ''}
  </section>`;
}
function eduCoverageHtml() {
  const c = eduCoverageSummary();
  return `<section class="card" aria-label="Coverage tracker">
    <h3 class="menu-more-title">Coverage & verification tracker</h3>
    <p class="muted">${c.countries} countries · ${c.regions} states/regions
    across ${c.regionCountries} countries · ${c.boards} boards ·
    India ${c.indiaStatesCovered}/28 states + ${c.indiaUtsCovered}/8 UTs ·
    ${c.subjects} catalogue subjects · ${c.textbooks} textbook seed record(s).</p>
    <div class="chip-row">${EDU_STATUSES.map((s) =>
      `<span class="type-chip">${escapeHtml(EDU_STATUS_LABELS[s])}: ${c.byStatus[s]}</span>`).join('')}</div>
    <p class="muted">Architecture supports every country/board; a board is
    only marked Verified after an official-source check. Subject, syllabus
    and textbook verification per board is tracked separately and is
    mostly awaiting verification — shown honestly, never faked.</p>
  </section>`;
}
function eduReadStep() {
  const val = (id) => document.getElementById(id)?.value ?? '';
  if (eduStep === 1) {
    eduDraft.countryCode = val('eduCountry') || eduDraft.countryCode;
    eduDraft.region = val('eduRegion').trim();
    eduDraft.city = val('eduCity').trim();
  } else if (eduStep === 3) {
    eduDraft.level = val('eduLevel'); eduDraft.grade = val('eduGrade');
    eduDraft.academicYear = val('eduYear').trim();
    eduDraft.stream = val('eduStream');
    eduDraft.curriculum = val('eduCurriculum').trim();
    eduDraft.medium = val('eduMedium');
    eduDraft.qualification = val('eduQualification').trim();
  }
}
function bindGlobalEduEvents() {
  if (!document.querySelector('[data-edu-goto]') &&
      !document.getElementById('eduCountry')) return;
  document.querySelectorAll('[data-edu-goto]').forEach((btn) => {
    btn.onclick = () => { eduReadStep(); eduStep = Number(btn.dataset.eduGoto); eduMessage = ''; renderApp(); };
  });
  document.querySelectorAll('[data-edu-back]').forEach((btn) => {
    btn.onclick = () => { eduReadStep(); eduStep = Math.max(1, eduStep - 1); eduMessage = ''; renderApp(); };
  });
  document.querySelectorAll('[data-edu-next]').forEach((btn) => {
    btn.onclick = () => {
      eduReadStep();
      if (eduStep === 1 && !eduDraft.countryCode) {
        eduMessage = 'Select your country first.'; renderApp(); return;
      }
      if (eduStep === 2 && !eduDraft.boardId && !eduDraft.boardName) {
        eduMessage = 'Select your board, or request it below.'; renderApp(); return;
      }
      if (eduStep === 3 && !eduDraft.grade) {
        eduMessage = 'Select your class / grade.'; renderApp(); return;
      }
      if (eduStep === 4 && eduDraft.subjects.length < 1) {
        eduMessage = 'Select at least 1 subject (maximum 6).'; renderApp(); return;
      }
      eduStep = Math.min(5, eduStep + 1); eduMessage = ''; renderApp();
    };
  });
  const countrySearch = document.getElementById('eduCountrySearch');
  if (countrySearch) countrySearch.oninput = () => {
    const select = document.getElementById('eduCountry');
    const matches = eduSearchCountries(countrySearch.value, 60);
    select.innerHTML = eduOptions(matches.map((c) =>
      ({ value: c.code, label: c.name })), eduDraft.countryCode, 'Select country');
  };
  const country = document.getElementById('eduCountry');
  if (country) country.onchange = () => {
    eduDraft.countryCode = country.value; eduDraft.region = '';
    eduDraft.boardId = ''; eduDraft.boardName = ''; renderApp();
  };
  const boardSearch = document.getElementById('eduBoardSearch');
  if (boardSearch) boardSearch.oninput = () => {
    eduBoardQuery = boardSearch.value;
    const pos = boardSearch.selectionStart; renderApp();
    const again = document.getElementById('eduBoardSearch');
    again?.focus(); again?.setSelectionRange(pos, pos);
  };
  document.querySelectorAll('[data-edu-board]').forEach((btn) => {
    btn.onclick = () => {
      const board = eduBoardById(btn.dataset.eduBoard);
      eduDraft.boardId = board.id; eduDraft.boardName = board.name;
      eduDraft.boardRequested = false; eduMessage = ''; renderApp();
    };
  });
  const requestBtn = document.getElementById('eduRequestBoardBtn');
  if (requestBtn) requestBtn.onclick = () => {
    const name = document.getElementById('eduRequestBoardName')?.value || '';
    const result = eduRequestBoard(state, { boardName: name,
      countryCode: eduDraft.countryCode, region: eduDraft.region });
    if (result.errors.length) { eduMessage = result.errors[0]; renderApp(); return; }
    eduDraft.boardId = ''; eduDraft.boardName = name.trim();
    eduDraft.boardRequested = true;
    eduMessage = 'Board request saved as unverified. You can continue; it will not be shown as verified.';
    commit(result.state, 'Board request saved');
  };
  const group = document.getElementById('eduSubjectGroup');
  if (group) group.onchange = () => { eduSubjectGroup = group.value; };
  const subjectSearch = document.getElementById('eduSubjectSearch');
  if (subjectSearch) subjectSearch.oninput = () => {
    eduSubjectQuery = subjectSearch.value;
    const pos = subjectSearch.selectionStart; renderApp();
    const again = document.getElementById('eduSubjectSearch');
    again?.focus(); again?.setSelectionRange(pos, pos);
  };
  document.querySelectorAll('[data-edu-subject]').forEach((btn) => {
    btn.onclick = () => {
      const result = eduToggleSubject(eduDraft.subjects,
        btn.dataset.eduSubject, eduSubjectGroup);
      eduDraft.subjects = result.picks;
      eduMessage = result.message; renderApp();
    };
  });
  document.querySelectorAll('[data-edu-remove]').forEach((btn) => {
    btn.onclick = () => {
      eduDraft.subjects = eduToggleSubject(eduDraft.subjects,
        btn.dataset.eduRemove).picks;
      eduMessage = ''; renderApp();
    };
  });
  const exampleBtn = document.getElementById('eduExampleBtn');
  if (exampleBtn) exampleBtn.onclick = () => {
    eduDraft.subjects = (EDU_EXAMPLE_COMBOS[eduDraft.stream] || [])
      .slice(0, EDU_MAX_SUBJECTS)
      .map((name) => ({ name, group: 'Core' }));
    eduMessage = 'Example combination loaded — check it against your official board rules.';
    renderApp();
  };
  const confirmBtn = document.getElementById('eduConfirmBtn');
  if (confirmBtn) confirmBtn.onclick = () => {
    const previous = eduProfile(state);
    if (previous && (previous.boardId !== eduDraft.boardId ||
        previous.grade !== eduDraft.grade) &&
        !window.confirm('Change your board/class curriculum? Your marks, notes and history stay saved.')) {
      return;
    }
    const result = eduApplyEducationProfile(state, eduDraft,
      () => InvictusDB.makeId('subject'));
    if (result.errors.length) {
      eduMessage = result.errors.join(' '); renderApp(); return;
    }
    eduMessage = 'Education profile saved. Dashboard and AI Study now follow your curriculum.';
    eduDraft = null; eduStep = 1;
    commit(result.state, 'Education profile saved');
  };
  const globalSearch = document.getElementById('eduGlobalSearch');
  if (globalSearch) globalSearch.oninput = () => {
    eduSearchQuery = globalSearch.value;
    const pos = globalSearch.selectionStart; renderApp();
    const again = document.getElementById('eduGlobalSearch');
    again?.focus(); again?.setSelectionRange(pos, pos);
  };
}
