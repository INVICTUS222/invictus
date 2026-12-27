// Step 34 Master Centre UI. Uses app.js globals at runtime only.
let commandOpen = false;
let commandQuery = '';
let bulkSelected = new Set();
let meditation = { minutes: 5, remaining: 300, running: false, interval: null };
let masterYear = new Date().getFullYear();

function masterRow(title, detail, actions = '') {
  return `<div class="row-item"><div><strong>${escapeHtml(title)}</strong>
    ${detail ? `<div class="muted">${escapeHtml(detail)}</div>` : ''}</div>
    ${actions ? `<div class="chip-row">${actions}</div>` : ''}</div>`;
}
function masterSection(id, title, body, note = '') {
  return `<section class="card" id="${id}" tabindex="-1" aria-label="${escapeHtml(title)}">
    <h3 class="section-title">${escapeHtml(title)}</h3>
    ${note ? `<p class="muted">${escapeHtml(note)}</p>` : ''}${body}</section>`;
}
function renderCommandPalette() {
  if (!commandOpen) return '';
  const items = masterCommandItems(NAV_ALL, state, commandQuery);
  return `<div class="menu-backdrop" role="dialog" aria-modal="true" aria-label="Command palette">
    <div class="menu-sheet command-palette">
      <div class="section-head"><h2 class="section-title">Command Palette</h2>
      <button type="button" class="btn-secondary" id="commandCloseBtn">Close</button></div>
      <input class="input" id="commandInput" placeholder="Type a section, action or saved record…"
        value="${escapeHtml(commandQuery)}" aria-label="Command search" autocomplete="off">
      <p class="muted">Keyboard: Ctrl/⌘ + K opens this. Nothing runs without your tap.</p>
      ${items.length ? items.map((item, i) => `<button type="button" class="more-row"
        data-command-index="${i}"><span class="more-row-main"><strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.kind)}${item.detail ? ` · ${escapeHtml(item.detail)}` : ''}</small></span>
        <span class="more-chevron">›</span></button>`).join('')
        : emptyStateHtml('No matches', 'Try a section name like Planner, or a saved task/note title.')}
    </div></div>`;
}
function renderMaster() {
  const todayKey = plannerTodayKey();
  const t = (key) => masterT(state, key);
  const routines = masterRoutines(state);
  const wishlist = masterWishlist(state);
  const vault = masterVaultItems(state);
  const matrix = masterPriorityMatrix(state, todayKey);
  const health = masterDataHealth(state, todayKey);
  const yearRows = masterYearCalendar(state, masterYear);
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const debts = masterDebts(state); const debtSum = masterDebtSummary(state);
  const alarms = masterAlarms(state); const nextAlarm = masterNextAlarm(state);
  const pending = (state.homework || []).filter((x) => !x.done && !x.archived);
  const order = masterDashboardOrder(state);
  const widgetLabel = (id) => DASHBOARD_WIDGETS.find((w) => w.id === id)?.label || id;
  const quad = (title, list) => `<div class="master-quad"><h4>${title} (${list.length})</h4>
    ${list.length ? list.slice(0, 8).map((task) => {
      const blocked = masterTaskBlocked(state, task);
      return masterRow(task.title,
        `${task.priority || 'Medium'}${task.dueDate ? ` · due ${task.dueDate}` : ''}${blocked.length ? ` · waiting for: ${blocked.map((b) => b.title).join(', ')}` : ''}`,
        `<button type="button" class="chip-btn" data-master-task-done="${escapeHtml(task.id)}">Done</button>`);
    }).join('') : '<p class="muted">Nothing here.</p>'}</div>`;

  return `${renderMoreBack('Master Centre')}
  <section class="card" id="section-master" tabindex="-1">
    <h2 class="section-title">INVICTUS Master Centre</h2>
    <p class="muted">${escapeHtml(t('note'))}</p>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="commandOpenBtn">⌘ Command Palette</button>
      <button type="button" class="btn-secondary" data-home-tab="search">Global Search</button>
      <button type="button" class="btn-secondary" data-home-tab="backup-sync">Backup &amp; Restore</button>
    </div>
    <p class="muted">${escapeHtml(t('today'))} · ${escapeHtml(t('academics'))} · ${escapeHtml(t('planner'))} · ${escapeHtml(t('life'))} · ${escapeHtml(t('more'))}</p>
  </section>

  ${masterSection('section-routines', t('routines'), `
    ${routines.length ? routines.map((r) => masterRow(`${r.kind === 'morning' ? '🌅' : r.kind === 'evening' ? '🌙' : '✦'} ${r.title}`,
      `${r.time || 'Any time'}${r.note ? ` · ${r.note}` : ''} · ${(r.doneDates || []).includes(todayKey) ? 'done today ✓' : 'not done today'}`,
      `<button type="button" class="chip-btn" data-routine-toggle="${escapeHtml(r.id)}">${(r.doneDates || []).includes(todayKey) ? 'Undo' : 'Done'}</button>
       <button type="button" class="chip-btn planner-delete" data-master-delete="routines:${escapeHtml(r.id)}">Delete</button>`)).join('')
      : emptyStateHtml('No routine steps yet', 'Add your real morning/evening steps below.')}
    <div class="form-grid">
      <label>Step<input class="input" id="routineTitle" placeholder="e.g. Revise yesterday's chapter"></label>
      <label>When<select class="select" id="routineKind"><option value="morning">Morning</option><option value="evening">Evening</option><option value="custom">Custom</option></select></label>
      <label>Time<input class="input" id="routineTime" type="time"></label>
      <button type="button" class="btn-primary" id="routineAddBtn">Add routine step</button>
    </div>`)}

  ${masterSection('section-wishlist', t('wishlist'), `
    <p class="muted">Still to buy total: <strong>${escapeHtml(lifeFormatMoney(masterWishlistTotal(state)))}</strong></p>
    ${wishlist.length ? wishlist.map((i) => masterRow(`${i.bought ? '✓ ' : ''}${i.title}`,
      `${lifeFormatMoney(i.cost)} · priority ${i.priority}${i.note ? ` · ${i.note}` : ''}`,
      `<button type="button" class="chip-btn" data-wishlist-toggle="${escapeHtml(i.id)}">${i.bought ? 'Not bought' : 'Bought'}</button>
       <button type="button" class="chip-btn planner-delete" data-master-delete="wishlistItems:${escapeHtml(i.id)}">Delete</button>`)).join('')
      : emptyStateHtml('Wishlist is empty', 'Add something you genuinely want, with its real cost.')}
    <div class="form-grid">
      <label>Item<input class="input" id="wishTitle" placeholder="Item name"></label>
      <label>Cost ₹<input class="input" id="wishCost" type="number" min="0" step="0.01" inputmode="decimal"></label>
      <label>Priority<select class="select" id="wishPriority"><option value="3">High</option><option value="2" selected>Medium</option><option value="1">Low</option></select></label>
      <button type="button" class="btn-primary" id="wishAddBtn">Add to wishlist</button>
    </div>`)}

  ${masterSection('section-vault', t('vault'), `
    ${vault.length ? vault.map((i) => masterRow(i.title,
      `${i.category}${i.location ? ` · kept: ${i.location}` : ''}${i.expiry ? ` · expires ${i.expiry}` : ''}${i.note ? ` · ${i.note}` : ''}`,
      `${i.url ? `<a class="chip-btn" href="${escapeHtml(i.url)}" target="_blank" rel="noopener noreferrer">Open link</a>` : ''}
       <button type="button" class="chip-btn planner-delete" data-master-delete="vaultItems:${escapeHtml(i.id)}">Delete</button>`)).join('')
      : emptyStateHtml('Vault is empty', 'Save where a document is kept, or an HTTPS link to it.')}
    <div class="form-grid">
      <label>Document name<input class="input" id="vaultTitle" placeholder="e.g. College ID card"></label>
      <label>Category<input class="input" id="vaultCategory" placeholder="ID / Certificate / Other"></label>
      <label>Where kept<input class="input" id="vaultLocation" placeholder="e.g. Blue file, drawer 2"></label>
      <label>HTTPS link (optional)<input class="input" id="vaultUrl" type="url" placeholder="https://…"></label>
      <label>Expiry (optional)<input class="input" id="vaultExpiry" type="date"></label>
      <button type="button" class="btn-primary" id="vaultAddBtn">Save document record</button>
    </div>`,
    'Metadata and links only — INVICTUS does not upload or store document files, passwords or ID numbers. Never paste a password here.')}

  ${masterSection('section-matrix', t('matrix'), `
    <div class="master-matrix">
      ${quad('Do first', matrix.do)}${quad('Schedule', matrix.schedule)}
      ${quad('Quick / delegate', matrix.delegate)}${quad('Later', matrix.later)}
    </div>
    <h4>Task dependencies &amp; bulk actions</h4>
    <p class="muted">Tick tasks, then choose one bulk action. You will confirm before anything changes. “Waiting for” tasks are blocked until their dependency is Done.</p>
    ${pending.length ? pending.slice(0, 30).map((task) => {
      const blocked = masterTaskBlocked(state, task);
      return `<div class="row-item"><label class="master-check">
        <input type="checkbox" data-bulk-task="${escapeHtml(task.id)}" ${bulkSelected.has(task.id) ? 'checked' : ''}>
        <span><strong>${escapeHtml(task.title)}</strong>
        <span class="muted"> · ${escapeHtml(task.priority || 'Medium')}${blocked.length ? ` · waiting for ${escapeHtml(blocked.map((b) => b.title).join(', '))}` : ''}</span></span></label></div>`;
    }).join('') : '<p class="muted">No pending tasks.</p>'}
    <div class="chip-row">
      <button type="button" class="btn-secondary" data-bulk-action="done">Mark selected Done</button>
      <button type="button" class="btn-secondary" data-bulk-action="star">Star selected</button>
      <button type="button" class="btn-secondary" data-bulk-action="archive">Archive selected</button>
      <button type="button" class="btn-secondary" data-bulk-action="recycle">Recycle selected</button>
    </div>
    <div class="form-grid">
      <label>Task<select class="select" id="depTask">${pending.map((x) => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.title)}</option>`).join('')}</select></label>
      <label>Waits for<select class="select" id="depOn">${(state.homework || []).filter((x) => !x.archived).map((x) => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.title)}${x.done ? ' (done)' : ''}</option>`).join('')}</select></label>
      <button type="button" class="btn-primary" id="depAddBtn">Add dependency</button>
      <button type="button" class="btn-secondary" id="depClearBtn">Clear task dependencies</button>
    </div>`)}

  ${masterSection('section-health', t('health'), `
    <div class="home-stats">
      <div class="home-stat"><strong>${health.total}</strong><span>Records</span><small>on this device</small></div>
      <div class="home-stat"><strong>${Math.max(1, Math.round(health.approxBytes / 1024))} KB</strong><span>Approx. size</span><small>local data</small></div>
      <div class="home-stat"><strong>${escapeHtml(health.backup.label.replace('Last backup ', ''))}</strong><span>Backup</span><small>${escapeHtml(health.backup.detail)}</small></div>
    </div>
    <p class="muted">${Object.entries(health.counts).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
    ${health.issues.length ? `<ul class="assistant-list">${health.issues.map((i) => `<li><span>${escapeHtml(i)}</span></li>`).join('')}</ul>`
      : '<p class="muted">No health warnings from local checks.</p>'}
    <div class="chip-row">
      <button type="button" class="btn-primary" data-export-backup="1">Export backup now</button>
      <button type="button" class="btn-secondary" data-home-tab="backup-sync">Import / rollback</button>
      <button type="button" class="btn-secondary" id="healthCheckBtn">Run integrity check</button>
    </div>`,
    'Recovery: import always previews first and keeps a rollback copy. Nothing overwrites your data without confirmation.')}

  ${masterSection('section-yearly', 'Yearly Calendar', `
    <div class="chip-row"><button type="button" class="chip-btn" data-year-step="-1">‹ ${masterYear - 1}</button>
    <strong>${masterYear}</strong><button type="button" class="chip-btn" data-year-step="1">${masterYear + 1} ›</button></div>
    <div class="master-year">${yearRows.map((m) => `<button type="button" class="mini-card" data-year-month="${m.key}">
      <strong>${monthNames[m.month - 1]}</strong>
      <p>${m.events} events · ${m.tasks} tasks · ${m.exams} exams</p></button>`).join('')}</div>`,
    'Counts come only from your dated events, tasks and exams. Tap a month to open Planner.')}

  ${masterSection('section-activity', t('activity'), `
    ${masterActivity(state).length ? masterActivity(state).slice(0, 30).map((a) =>
      masterRow(a.text, String(a.at || '').replace('T', ' ').slice(0, 16))).join('')
      : emptyStateHtml('No activity yet', 'Master Centre changes you make will be listed here.')}
    ${masterActivity(state).length ? '<button type="button" class="btn-secondary" id="activityClearBtn">Clear activity history</button>' : ''}`)}

  ${masterSection('section-archive', t('archive'), `
    ${masterArchiveItems(state).length ? masterArchiveItems(state).map((i) =>
      masterRow(i.title, i.kind,
        i.id ? `<button type="button" class="chip-btn" data-archive-restore-task="${escapeHtml(i.id)}">Restore task</button>`
             : `<button type="button" class="chip-btn" data-home-tab="${escapeHtml(i.tab)}">Open</button>`)).join('')
      : emptyStateHtml('Archive is empty', 'Archived subjects, habits, tasks and accounts will appear here. History is preserved, never deleted.')}`)}

  ${masterSection('section-debt', t('debt'), `
    <div class="home-stats">
      <div class="home-stat"><strong>${escapeHtml(lifeFormatMoney(debtSum.iOwe))}</strong><span>I owe</span><small>still open</small></div>
      <div class="home-stat"><strong>${escapeHtml(lifeFormatMoney(debtSum.owedToMe))}</strong><span>Owed to me</span><small>still open</small></div>
      <div class="home-stat"><strong>${debtSum.open}</strong><span>Open</span><small>debt records</small></div>
    </div>
    ${debts.length ? debts.map((d) => masterRow(`${d.direction === 'i-owe' ? 'I owe' : 'Owed by'} ${d.person}`,
      `${lifeFormatMoney(Math.max(0, d.amount - d.paid))} remaining of ${lifeFormatMoney(d.amount)}${d.dueDate ? ` · due ${d.dueDate}` : ''}${d.settled ? ' · settled ✓' : ''}`,
      `${d.settled ? '' : `<button type="button" class="chip-btn" data-debt-settle="${escapeHtml(d.id)}">Settle</button>`}
       <button type="button" class="chip-btn planner-delete" data-master-delete="debts:${escapeHtml(d.id)}">Delete</button>`)).join('')
      : emptyStateHtml('No debts recorded', 'Add only real money you owe or are owed.')}
    <div class="form-grid">
      <label>Person<input class="input" id="debtPerson" placeholder="Name"></label>
      <label>Direction<select class="select" id="debtDirection"><option value="i-owe">I owe them</option><option value="owed-to-me">They owe me</option></select></label>
      <label>Amount ₹<input class="input" id="debtAmount" type="number" min="0" step="0.01" inputmode="decimal"></label>
      <label>Already paid ₹<input class="input" id="debtPaid" type="number" min="0" step="0.01" inputmode="decimal" value="0"></label>
      <label>Due date<input class="input" id="debtDue" type="date"></label>
      <button type="button" class="btn-primary" id="debtAddBtn">Add debt record</button>
    </div>`)}

  ${masterSection('section-clock', t('clock'), `
    <p class="muted">Next alarm: <strong>${nextAlarm ? `${escapeHtml(nextAlarm.time)} · ${escapeHtml(nextAlarm.label)}` : 'none set'}</strong>.
    Alarms ring inside INVICTUS while it is open — background push is not connected, so keep your phone alarm as backup.</p>
    ${alarms.length ? alarms.map((a) => masterRow(`${a.time} · ${a.label}`, a.enabled === false ? 'Off' : 'On',
      `<button type="button" class="chip-btn" data-alarm-toggle="${escapeHtml(a.id)}">${a.enabled === false ? 'Turn on' : 'Turn off'}</button>
       <button type="button" class="chip-btn planner-delete" data-master-delete="alarms:${escapeHtml(a.id)}">Delete</button>`)).join('') : ''}
    <div class="form-grid">
      <label>Alarm time<input class="input" id="alarmTime" type="time"></label>
      <label>Label<input class="input" id="alarmLabel" placeholder="Wake up / Study"></label>
      <button type="button" class="btn-primary" id="alarmAddBtn">Add alarm</button>
    </div>
    <h4>World clock</h4>
    ${masterWorldClock().map((z) => masterRow(z.label, z.time)).join('')}`)}

  ${masterSection('section-meditation', t('meditation'), `
    <p class="home-focus-title" id="meditationClock">${Math.floor(meditation.remaining / 60)}:${String(meditation.remaining % 60).padStart(2, '0')}</p>
    <div class="chip-row">${[1, 3, 5, 10, 15, 20].map((m) =>
      `<button type="button" class="chip-btn" data-meditation-minutes="${m}">${m} min</button>`).join('')}</div>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="meditationToggleBtn">${meditation.running ? 'Pause' : 'Start'}</button>
      <button type="button" class="btn-secondary" id="meditationResetBtn">Reset</button>
    </div>
    <ul class="assistant-list">${masterMeditationPlan(meditation.minutes).steps.map((s) => `<li><span>${escapeHtml(s)}</span></li>`).join('')}</ul>`,
    'A calm breathing timer only — no diagnosis, no score, no pressure.')}

  ${masterSection('section-diagnostics', t('diagnostics'), `
    ${masterDiagnostics(state, { todayKey, online: onlineNow, version: INVICTUS_VERSION,
      storage: 'IndexedDB on this device' }).map((d) => masterRow(d.label, d.value)).join('')}
    <h4>Dashboard widget order</h4>
    <p class="muted">Drag a row, or use ↑ ↓. Order applies to Today widgets; hiding widgets stays in Customize dashboard.</p>
    ${order.map((id, i) => `<div class="row-item master-drag" draggable="true" data-widget-drag="${escapeHtml(id)}">
      <div><strong>⠿ ${escapeHtml(widgetLabel(id))}</strong><div class="muted">Position ${i + 1}</div></div>
      <div class="chip-row">
        <button type="button" class="chip-btn" data-widget-move="${escapeHtml(id)}:-1" aria-label="Move ${escapeHtml(widgetLabel(id))} up">↑</button>
        <button type="button" class="chip-btn" data-widget-move="${escapeHtml(id)}:1" aria-label="Move ${escapeHtml(widgetLabel(id))} down">↓</button>
      </div></div>`).join('')}`)}
  `;
}
function masterCommit(next, message) { commit(masterAddActivity(next, message), message); }
function masterVal(id) { return document.getElementById(id)?.value || ''; }
function masterFail(message) { setAppStatus(message, true); renderApp(); }

function bindMasterEvents() {
  const openBtn = document.getElementById('commandOpenBtn');
  if (openBtn) openBtn.onclick = () => { commandOpen = true; renderApp();
    document.getElementById('commandInput')?.focus(); };
  const closeBtn = document.getElementById('commandCloseBtn');
  if (closeBtn) closeBtn.onclick = () => { commandOpen = false; commandQuery = ''; renderApp(); };
  const commandInput = document.getElementById('commandInput');
  if (commandInput) commandInput.oninput = () => { commandQuery = commandInput.value; renderApp();
    const el = document.getElementById('commandInput'); el?.focus();
    try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* noop */ } };
  document.querySelectorAll('[data-command-index]').forEach((btn) => {
    btn.onclick = () => {
      const item = masterCommandItems(NAV_ALL, state, commandQuery)[Number(btn.dataset.commandIndex)];
      commandOpen = false; commandQuery = '';
      if (!item) { renderApp(); return; }
      if (item.action === 'quick-add') { quickAddOpen = true; renderApp(); return; }
      if (item.action === 'export') { renderApp();
        document.querySelector('[data-export-backup]')?.click(); return; }
      const section = item.sectionId ? menuSectionById(item.sectionId) : null;
      if (section) openMenuSection(section);
      else { activeTab = item.tab || 'home'; pendingFocusId = item.focusId || ''; renderApp(); }
    };
  });
  const routineAdd = document.getElementById('routineAddBtn');
  if (routineAdd) routineAdd.onclick = () => {
    const title = masterVal('routineTitle').trim();
    if (!title) return masterFail('Type a routine step first.');
    masterCommit(masterWithList(state, 'routines', [...masterList(state, 'routines'),
      { id: plannerMakeId('routine'), kind: masterVal('routineKind'), title: title.slice(0, 120),
        time: masterVal('routineTime'), note: '', doneDates: [] }], 100), `Routine step added: ${title}`);
  };
  document.querySelectorAll('[data-routine-toggle]').forEach((btn) => {
    btn.onclick = () => masterCommit(masterRoutineToggle(state, btn.dataset.routineToggle, plannerTodayKey()),
      'Routine updated for today.');
  });
  const wishAdd = document.getElementById('wishAddBtn');
  if (wishAdd) wishAdd.onclick = () => {
    const title = masterVal('wishTitle').trim(); const cost = Number(masterVal('wishCost') || 0);
    if (!title || !(cost >= 0)) return masterFail('Wishlist needs an item name and a cost of zero or more.');
    masterCommit(masterWithList(state, 'wishlistItems', [...masterList(state, 'wishlistItems'),
      { id: plannerMakeId('wish'), title: title.slice(0, 160), cost: Math.round(cost * 100) / 100,
        priority: Number(masterVal('wishPriority')) || 2, note: '', bought: false }], 100),
      `Wishlist added: ${title}`);
  };
  document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
    btn.onclick = () => masterCommit(masterWithList(state, 'wishlistItems',
      masterList(state, 'wishlistItems').map((i) => i.id === btn.dataset.wishlistToggle
        ? { ...i, bought: !i.bought } : i), 100), 'Wishlist updated.');
  });
  const vaultAdd = document.getElementById('vaultAddBtn');
  if (vaultAdd) vaultAdd.onclick = () => {
    const title = masterVal('vaultTitle').trim(); const url = masterVal('vaultUrl').trim();
    if (!title) return masterFail('Type the document name first.');
    if (!masterVaultUrlValid(url)) return masterFail('Link must be a safe https:// link, or leave it empty.');
    masterCommit(masterWithList(state, 'vaultItems', [...masterList(state, 'vaultItems'),
      { id: plannerMakeId('vault'), title: title.slice(0, 160),
        category: masterVal('vaultCategory').trim().slice(0, 60) || 'Document',
        location: masterVal('vaultLocation').trim().slice(0, 200), url,
        note: '', expiry: masterVal('vaultExpiry') || null }], 100), `Vault record saved: ${title}`);
  };
  document.querySelectorAll('[data-master-delete]').forEach((btn) => {
    btn.onclick = () => {
      const [field, id] = btn.dataset.masterDelete.split(/:(.+)/).filter(Boolean);
      if (!window.confirm('Delete this record? Other data is not changed.')) return;
      masterCommit(masterWithList(state, field,
        masterList(state, field).filter((i) => i.id !== id), 200), 'Record deleted.');
    };
  });
  document.querySelectorAll('[data-master-task-done]').forEach((btn) => {
    btn.onclick = () => masterCommit(toggleHomeworkTask(state, btn.dataset.masterTaskDone), 'Task marked Done.');
  });
  document.querySelectorAll('[data-bulk-task]').forEach((box) => {
    box.onchange = () => { if (box.checked) bulkSelected.add(box.dataset.bulkTask);
      else bulkSelected.delete(box.dataset.bulkTask); };
  });
  document.querySelectorAll('[data-bulk-action]').forEach((btn) => {
    btn.onclick = () => {
      const ids = [...bulkSelected].filter((id) => (state.homework || []).some((t) => t.id === id));
      if (!ids.length) return masterFail('Tick at least one task first.');
      const action = btn.dataset.bulkAction;
      if (!window.confirm(`${action === 'recycle' ? 'Move to Recycle Bin' : action} ${ids.length} selected task(s)?`)) return;
      bulkSelected = new Set();
      masterCommit(masterBulkTasks(state, ids, action), `Bulk action done: ${action} ${ids.length} task(s).`);
    };
  });
  const depAdd = document.getElementById('depAddBtn');
  if (depAdd) depAdd.onclick = () => {
    const taskId = masterVal('depTask'); const onId = masterVal('depOn');
    if (!taskId || !onId) return masterFail('Choose both tasks first.');
    if (masterDependencyWouldCycle(state, taskId, onId))
      return masterFail('That dependency would create a circle, so it was not added.');
    masterCommit({ ...state, homework: (state.homework || []).map((t) => t.id === taskId
      ? { ...t, dependsOn: [...new Set([...(t.dependsOn || []), onId])].slice(0, 20) } : t) },
      'Task dependency added.');
  };
  const depClear = document.getElementById('depClearBtn');
  if (depClear) depClear.onclick = () => {
    const taskId = masterVal('depTask');
    if (!taskId || !window.confirm('Clear dependencies for the selected task?')) return;
    masterCommit({ ...state, homework: (state.homework || []).map((t) =>
      t.id === taskId ? { ...t, dependsOn: [] } : t) }, 'Task dependencies cleared.');
  };
  const healthBtn = document.getElementById('healthCheckBtn');
  if (healthBtn) healthBtn.onclick = () => {
    const health = masterDataHealth(state, plannerTodayKey());
    setAppStatus(`Integrity check: ${health.total} records readable locally. ${health.issues.length ? health.issues.join(' ') : 'No warnings.'}`);
    renderApp();
  };
  document.querySelectorAll('[data-year-step]').forEach((btn) => {
    btn.onclick = () => { masterYear += Number(btn.dataset.yearStep); renderApp(); };
  });
  document.querySelectorAll('[data-year-month]').forEach((btn) => {
    btn.onclick = () => { plannerMonth = btn.dataset.yearMonth;
      plannerSelectedDate = `${btn.dataset.yearMonth}-01`; plannerView = 'month';
      activeTab = 'planner'; pendingFocusId = 'section-calendar'; renderApp(); };
  });
  const activityClear = document.getElementById('activityClearBtn');
  if (activityClear) activityClear.onclick = () => {
    if (!window.confirm('Clear activity history? Your records stay.')) return;
    commit(masterWithList(state, 'activityHistory', [], 200), 'Activity history cleared.');
  };
  document.querySelectorAll('[data-archive-restore-task]').forEach((btn) => {
    btn.onclick = () => masterCommit({ ...state, homework: (state.homework || []).map((t) =>
      t.id === btn.dataset.archiveRestoreTask ? { ...t, archived: false } : t) }, 'Task restored from Archive.');
  });
  const debtAdd = document.getElementById('debtAddBtn');
  if (debtAdd) debtAdd.onclick = () => {
    const person = masterVal('debtPerson').trim();
    const amount = Number(masterVal('debtAmount')); const paid = Number(masterVal('debtPaid') || 0);
    if (!person || !(amount > 0) || !(paid >= 0)) return masterFail('Debt needs a person and an amount above zero.');
    masterCommit(masterWithList(state, 'debts', [...masterList(state, 'debts'),
      { id: plannerMakeId('debt'), person: person.slice(0, 120), direction: masterVal('debtDirection'),
        amount: Math.round(amount * 100) / 100, paid: Math.round(paid * 100) / 100,
        dueDate: masterVal('debtDue') || null, note: '', settled: paid >= amount }], 100),
      `Debt record added: ${person}`);
  };
  document.querySelectorAll('[data-debt-settle]').forEach((btn) => {
    btn.onclick = () => masterCommit(masterWithList(state, 'debts',
      masterList(state, 'debts').map((d) => d.id === btn.dataset.debtSettle
        ? { ...d, paid: d.amount, settled: true } : d), 100), 'Debt settled.');
  });
  const alarmAdd = document.getElementById('alarmAddBtn');
  if (alarmAdd) alarmAdd.onclick = () => {
    const time = masterVal('alarmTime');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return masterFail('Choose an alarm time first.');
    masterCommit(masterWithList(state, 'alarms', [...masterList(state, 'alarms'),
      { id: plannerMakeId('alarm'), time, label: masterVal('alarmLabel').trim().slice(0, 120) || 'Alarm',
        enabled: true }], 50), `Alarm set for ${time}.`);
  };
  document.querySelectorAll('[data-alarm-toggle]').forEach((btn) => {
    btn.onclick = () => masterCommit(masterWithList(state, 'alarms',
      masterList(state, 'alarms').map((a) => a.id === btn.dataset.alarmToggle
        ? { ...a, enabled: a.enabled === false } : a), 50), 'Alarm updated.');
  });
  document.querySelectorAll('[data-meditation-minutes]').forEach((btn) => {
    btn.onclick = () => { meditation.minutes = Number(btn.dataset.meditationMinutes);
      meditation.remaining = meditation.minutes * 60; meditation.running = false;
      clearInterval(meditation.interval); renderApp(); };
  });
  const medToggle = document.getElementById('meditationToggleBtn');
  if (medToggle) medToggle.onclick = () => {
    meditation.running = !meditation.running;
    clearInterval(meditation.interval);
    if (meditation.running) {
      meditation.interval = setInterval(() => {
        meditation.remaining -= 1;
        const el = document.getElementById('meditationClock');
        if (el) el.textContent = `${Math.floor(Math.max(0, meditation.remaining) / 60)}:${String(Math.max(0, meditation.remaining) % 60).padStart(2, '0')}`;
        if (meditation.remaining <= 0) { clearInterval(meditation.interval);
          meditation.running = false; meditation.remaining = meditation.minutes * 60;
          setAppStatus('Meditation complete. Well done — no score, just calm.'); renderApp(); }
      }, 1000);
    }
    renderApp();
  };
  const medReset = document.getElementById('meditationResetBtn');
  if (medReset) medReset.onclick = () => { meditation.running = false;
    clearInterval(meditation.interval); meditation.remaining = meditation.minutes * 60; renderApp(); };
  document.querySelectorAll('[data-widget-move]').forEach((btn) => {
    btn.onclick = () => { const [id, dir] = btn.dataset.widgetMove.split(':');
      masterCommit(masterMoveWidget(state, id, Number(dir)), 'Dashboard order updated.'); };
  });
  let dragId = '';
  document.querySelectorAll('[data-widget-drag]').forEach((row) => {
    row.ondragstart = () => { dragId = row.dataset.widgetDrag; };
    row.ondragover = (event) => event.preventDefault();
    row.ondrop = (event) => { event.preventDefault();
      const targetId = row.dataset.widgetDrag;
      if (!dragId || dragId === targetId) return;
      const order = masterDashboardOrder(state).filter((id) => id !== dragId);
      order.splice(order.indexOf(targetId), 0, dragId);
      masterCommit({ ...state, preferences: { ...state.preferences, dashboardOrder: order } },
        'Dashboard order updated.'); };
  });
}

// In-app alarm check while INVICTUS is open (not background push).
let masterAlarmFiredFor = '';
if (typeof setInterval === 'function') setInterval(() => {
  try {
    if (!state || (state.preferences.appLock && !appUnlocked)) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const alarm = masterAlarms(state).find((a) => a.enabled !== false && a.time === hhmm);
    const key = alarm ? `${plannerTodayKey()}:${alarm.id}:${hhmm}` : '';
    if (alarm && masterAlarmFiredFor !== key) {
      masterAlarmFiredFor = key;
      setAppStatus(`⏰ Alarm: ${alarm.label} (${alarm.time})`);
      renderApp();
    }
  } catch { /* alarm check must never break the app */ }
}, 20000);
