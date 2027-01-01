// Steps 37-40 — AI Study System UI. Uses app.js globals at runtime
// (state, commit, renderApp, escapeHtml, shareText, setAppStatus)
// exactly like master-ui.js. ADD ONLY: one new screen ('ai-study'),
// existing INVICTUS AI / Notes / Planner screens are untouched.
let studyUi = {
  module: 'home',
  subjectName: '', chapter: '', mode: 'normal', question: '',
  conversationId: '', backendPreview: '', backendBusy: false,
  chatSearch: '', chatTyping: false, backendAbort: null,
  libraryQuery: '', librarySubject: '', librarySort: 'new',
  materialId: '', notesTab: 'detailed', notesDraft: '', notesTitle: '',
  confirmDeleteId: '', renameId: '', message: '', messageError: false,
  // flashcards / quiz / written / solve
  cardIndex: 0, cardFlipped: false, cardFilter: 'due',
  quizId: '', quizAnswers: {}, quizChecked: {}, quizStartedAt: 0,
  quizSecondsLeft: null, quizTimer: null, quizSubmitted: false,
  writtenId: '', writtenAnswers: {}, writtenStartedAt: 0,
  writtenSecondsLeft: null, writtenTimer: null, writtenResult: null,
  solveQuestion: '', solveSubject: '', solveResult: null,
  // exam / planner / podcast / tutor / sims / analytics / context
  examPlanId: '', planWeekly: false, planDraft: null,
  podcastId: '', podcastLine: 0, podcastPlaying: false,
  podcastRate: 1, podcastTwoHost: true,
  tutorListening: false, tutorHistory: [], tutorSubject: '',
  simId: 'human-body', simUi: {}, simQuizAnswers: {},
  analyticsPeriod: 'week',
};
const STUDY_MODULES = [
  ['home', 'AI Home'], ['assistant', 'Assistant'], ['library', 'Library'],
  ['notes', 'Notes'], ['flashcards', 'Flashcards'], ['quiz', 'Quiz'],
  ['written', 'Written Test'], ['solve', 'AI Solve'],
  ['exam', 'Exam Prep'], ['planner', 'Study Planner'],
  ['podcast', 'Podcast'], ['tutor', 'Live Tutor'],
  ['sims', 'Simulations'], ['analytics', 'Analytics'],
  ['context', 'My Context'],
];
function studyEsc(value) { return escapeHtml(value ?? ''); }
function studyVal(id) {
  return document.getElementById(id)?.value ?? '';
}
function studySetMessage(text, isError = false) {
  studyUi.message = text || '';
  studyUi.messageError = Boolean(isError);
}
function studyCommit(nextState, message) {
  if (message) studySetMessage(message);
  commit(nextState, message || '');
}
function studySubjectSelect(id, selected, includeAll = false) {
  // Step 41: same searchable world-subject picker as the main forms.
  // Empty means All subjects (filters) / General (forms).
  return subjectPickerHtml(id, selected || '',
    includeAll ? 'All subjects — or search any subject…' : 'Search any subject… (BK, OC, SP)');
}
function studyMaterialSelect(id, selected) {
  const materials = studyItems(state, 'material')
    .filter((m) => (m.text || '').trim());
  return `<select class="input select" id="${id}" aria-label="Study material">
    <option value="">Choose material…</option>
    ${materials.map((m) => `<option value="${studyEsc(m.id)}"
      ${selected === m.id ? 'selected' : ''}>${studyEsc(m.title)}${m.subjectName ? ` · ${studyEsc(m.subjectName)}` : ''}</option>`).join('')}
  </select>`;
}
function studyModuleNav() {
  return `<nav class="study-module-nav" aria-label="AI Study modules">
    ${STUDY_MODULES.map(([id, label]) => `
      <button type="button" class="chip-btn ${studyUi.module === id ? 'is-current' : ''}"
        data-study-module="${id}" aria-pressed="${studyUi.module === id}">${label}</button>`).join('')}
  </nav>`;
}
function studyHeader(title, subtitle) {
  return `<section class="card study-hero" aria-label="AI Study">
    <div class="section-head more-back-head">
      <h2 class="section-title">✦ ${studyEsc(title)}</h2>
      <button type="button" class="btn-secondary" data-open-more="true">‹ More</button>
    </div>
    <p class="muted">${studyEsc(subtitle)}</p>
    ${studyModuleNav()}
    ${studyUi.message ? `<p class="${studyUi.messageError ? 'study-error' : 'study-ok'}" role="${studyUi.messageError ? 'alert' : 'status'}">${studyEsc(studyUi.message)}</p>` : ''}
  </section>`;
}
function renderAiStudy() {
  const bodies = {
    home: renderStudyHome, assistant: renderStudyAssistant,
    library: renderStudyLibrary, notes: renderStudyNotes,
    flashcards: renderStudyFlashcards, quiz: renderStudyQuiz,
    written: renderStudyWritten, solve: renderStudySolve,
    exam: renderStudyExam, planner: renderStudyPlanner,
    podcast: renderStudyPodcast, tutor: renderStudyTutor,
    sims: renderStudySims, analytics: renderStudyAnalytics,
    context: renderStudyContext,
  };
  const body = bodies[studyUi.module] || renderStudyHome;
  return body();
}
function studyStat(label, value, sub) {
  return `<div class="stat-box"><p class="stat-label">${studyEsc(label)}</p>
    <p class="stat-value">${studyEsc(value)}</p>
    <p class="stat-sub">${studyEsc(sub)}</p></div>`;
}
function renderStudyHome() {
  const conversations = [...studyItems(state, 'conversation')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 3);
  const edu = state.preferences?.educationProfile;
  const firstName = String(state.profile.name || 'there').trim().split(/\s+/)[0];
  const actions = [
    ['assistant|', 'Ask Anything', 'Any doubt, any subject'],
    ['assistant|Explain this topic simply: ', 'Explain a Topic', 'Easy words, clear steps'],
    ['notes|', 'Make Notes', 'From your chapter material'],
    ['solve|', 'Solve a Question', 'Step-by-step working'],
    ['notes|', 'Summarise a Chapter', 'Short and clear'],
    ['quiz|', 'Create a Quiz', 'Test yourself'],
    ['assistant|Help me with my homework: ', 'Help with Homework', 'Guided, not copied'],
    ['exam|', 'Prepare for Exams', 'Plan and revise'],
  ];
  return `<section class="card ai-home-hero" aria-label="AI Study">
    <h2 class="ai-home-title">Hi ${studyEsc(firstName)}! What would you like to learn today?</h2>
    ${edu ? `<p class="muted">${studyEsc(edu.boardAbbreviation || edu.boardName)} · ${studyEsc(edu.grade)}${edu.stream ? ` · ${studyEsc(edu.stream)}` : ''} · ${edu.subjects.length} subjects</p>` : ''}
    <label class="study-label">Ask anything
      <textarea class="input study-textarea ai-home-input" id="studyHomeInput" rows="3"
        maxlength="1000" placeholder="Type your question…"></textarea></label>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyHomeSendBtn">Send</button>
      <button type="button" class="btn-secondary" data-study-module="library">Attach file</button>
      <button type="button" class="btn-secondary" data-study-module="assistant">Recent chats</button>
    </div>
    <p class="muted">Answers come from your saved material on this phone, clearly labelled. Cloud AI needs your secure backend — never faked. PDF/photo reading needs that backend too; text files work now.</p>
  </section>
  <section class="ai-action-grid" aria-label="Study actions">
    ${actions.map(([action, title, sub]) => `<button type="button" class="card ai-action-card" data-study-action="${studyEsc(action)}">
      <strong>${title}</strong><span>${sub}</span></button>`).join('')}
  </section>
  <section class="card" aria-label="Recent conversations">
    <h3 class="section-title">Recent conversations</h3>
    ${conversations.length ? conversations.map((c) => `<div class="row-item">
      <div><strong>${studyEsc(c.title)}</strong>
      <div class="muted">${(c.messages || []).length} messages</div></div>
      <button type="button" class="chip-btn" data-study-open-conversation="${studyEsc(c.id)}">Open</button></div>`).join('')
      : '<p class="muted">No saved conversations yet. Ask your first question above.</p>'}
    <p class="muted">More tools: <button type="button" class="text-link" data-study-module="flashcards">Flashcards</button> ·
    <button type="button" class="text-link" data-study-module="written">Written test</button> ·
    <button type="button" class="text-link" data-study-module="planner">Planner</button> ·
    <button type="button" class="text-link" data-study-module="podcast">Podcast</button> ·
    <button type="button" class="text-link" data-study-module="tutor">Live tutor</button> ·
    <button type="button" class="text-link" data-study-module="sims">Simulations</button> ·
    <button type="button" class="text-link" data-study-module="analytics">Progress</button> ·
    <button type="button" class="text-link" data-study-module="library">Library</button></p>
  </section>`;
}


// ---------- Assistant ----------
function studyCurrentConversation() {
  return studyUi.conversationId
    ? studyById(state, studyUi.conversationId) : null;
}
function renderStudyAssistant() {
  const conversation = studyCurrentConversation();
  const messages = conversation?.messages || [];
  const recent = [...studyItems(state, 'conversation')]
    .filter((c) => !studyUi.chatSearch ||
      `${c.title} ${(c.messages || []).map((m) => m.text).join(' ')}`
        .toLocaleLowerCase().includes(studyUi.chatSearch.toLocaleLowerCase()))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 12);
  const backendUrl = state.preferences.aiBackendUrl || '';
  const edu = state.preferences?.educationProfile;
  const prompts = edu ? [
    `Explain my ${edu.subjects[0]?.name || 'subject'} chapter simply`,
    'Make a revision plan for my 6 subjects',
    'Important topics for my exam',
    'Help me organise today\'s study',
  ] : ['Explain this chapter simply', 'Make revision notes',
    'Practice questions please', 'Help me organise today\'s study'];
  return `${studyHeader('AI Study Assistant',
    `Hello ${state.profile?.name || 'Student'}${edu ? ` · ${edu.boardAbbreviation || edu.boardName} · ${edu.grade}` : ''}. Doubts answered from your saved material locally, or by your secure backend when connected. No invented answers.`)}
  <section class="card" aria-label="Suggested prompts">
    <div class="chip-row">${prompts.map((p) =>
      `<button type="button" class="chip-btn" data-study-prompt="${studyEsc(p)}">${studyEsc(p)}</button>`).join('')}</div>
    ${edu?.subjects?.length ? `<div class="chip-row" aria-label="Your subjects">${edu.subjects.map((s) =>
      `<button type="button" class="chip-btn" data-study-subject-shortcut="${studyEsc(s.name)}">${studyEsc(s.name)}</button>`).join('')}</div>` : ''}
  </section>
  <section class="card" aria-label="Ask a doubt">
    <div class="form-grid">
      <label>Subject${studySubjectSelect('studySubjectSelect', studyUi.subjectName)}</label>
      <label>Chapter<input class="input" id="studyChapterInput" maxlength="200"
        placeholder="e.g. Chapter 1 — Secretary" value="${studyEsc(studyUi.chapter)}"></label>
      <label>Answer style<select class="input select" id="studyModeSelect">
        ${[['normal', 'Normal'], ['simplify', 'Simplify'], ['eli10', 'Explain like I’m 10'], ['steps', 'Step-by-step']]
          .map(([v, l]) => `<option value="${v}" ${studyUi.mode === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>
    </div>
    <label class="study-label">Your doubt
      <textarea class="input study-textarea" id="studyQuestionInput" rows="3" maxlength="1000"
        placeholder="Ask from your chapter…">${studyEsc(studyUi.question)}</textarea></label>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyAskBtn">Ask (local material)</button>
      <button type="button" class="btn-secondary" id="studyAskBackendBtn" ${studyUi.backendBusy ? 'disabled' : ''}>
        ${studyUi.backendBusy ? 'Asking backend…' : 'Ask cloud backend'}</button>
      <button type="button" class="btn-secondary" id="studyNewChatBtn">New chat</button>
      ${messages.length ? '<button type="button" class="btn-secondary" id="studyClearChatBtn">Clear chat</button>' : ''}
    </div>
    <p class="muted">${backendUrl
      ? `Secure backend URL saved. Material is sent only after you review the preview below and confirm.`
      : 'Cloud backend not connected — local material answers only. Add your backend URL in Settings → Real AI backend.'}</p>
    ${studyUi.backendPreview ? `<div class="study-preview" role="alert">
      <strong>Before sending to your backend:</strong>
      <pre>${studyEsc(studyUi.backendPreview)}</pre>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studyBackendConfirmBtn">Confirm and send</button>
        <button type="button" class="btn-secondary" id="studyBackendCancelBtn">Cancel</button>
      </div></div>` : ''}
  </section>
  <section class="card" aria-label="Conversation">
    <h3 class="section-title">${conversation ? studyEsc(conversation.title) : 'Conversation'}</h3>
    ${messages.length ? messages.map((msg, index) => `
      <div class="study-msg ${msg.role === 'user' ? 'is-user' : ''}">
        <strong>${msg.role === 'user' ? 'You' : 'INVICTUS Study'}</strong>
        <p>${studyMarkdownHtml(msg.text, studyEsc)}</p>
        ${msg.role === 'assistant' ? `<div class="chip-row">
          <button type="button" class="chip-btn" data-study-save-answer="${index}">Save answer as note</button>
          <button type="button" class="chip-btn" data-study-speak="${index}">Listen</button>
          <button type="button" class="chip-btn" data-study-copy="${index}">Copy</button>
          ${index === messages.length - 1 ? '<button type="button" class="chip-btn" id="studyRegenerateBtn">Regenerate</button>' : ''}
        </div>` : ''}
      </div>`).join('')
      : emptyStateHtml('No messages yet', 'Ask a doubt above. Answers use your Study Library material first.')}
    ${studyUi.chatTyping ? '<p class="muted" role="status">INVICTUS is preparing your local answer…</p>' : ''}
    ${studyUi.backendBusy ? '<button type="button" class="btn-secondary" id="studyStopBtn">Stop generation</button>' : ''}
  </section>
  <section class="card" aria-label="Recent conversations">
    <h3 class="section-title">Recent conversations</h3>
    <input class="input" id="studyChatSearch" type="search" value="${studyEsc(studyUi.chatSearch)}"
      placeholder="Search conversations…" aria-label="Search conversations" />
    ${recent.length ? recent.map((c) => `<div class="row-item">
      <div><strong>${studyEsc(c.title)}</strong>
      <div class="muted">${(c.messages || []).length} messages · ${studyEsc(String(c.updatedAt || '').slice(0, 10))}</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-open-conversation="${studyEsc(c.id)}">Open</button>
        <button type="button" class="chip-btn" data-study-rename-chat="${studyEsc(c.id)}">Rename</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(c.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">No conversations match.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}
function studyConfirmDeleteHtml() {
  if (!studyUi.confirmDeleteId) return '';
  const item = studyById(state, studyUi.confirmDeleteId);
  return `<div class="study-preview" role="alert">
    <strong>Delete “${studyEsc(item?.title || 'this item')}”?</strong>
    <p class="muted">This removes it from this phone. Export a backup first if you may need it.</p>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyDeleteConfirmBtn">Yes, delete</button>
      <button type="button" class="btn-secondary" id="studyDeleteCancelBtn">Keep it</button>
    </div></div>`;
}
function studySaveConversation(messages, titleHint) {
  const existing = studyCurrentConversation();
  const conversation = {
    id: existing?.id || studyId('conversation'),
    kind: 'conversation',
    title: existing?.title || String(titleHint || 'Study chat').slice(0, 80),
    subjectName: studyUi.subjectName, chapter: studyUi.chapter,
    messages: messages.slice(-40),
    createdAt: existing?.createdAt,
  };
  studyUi.conversationId = conversation.id;
  return studyUpsert(state, conversation);
}
function studyAskLocal() {
  const question = studyVal('studyQuestionInput').trim();
  studyUi.subjectName = studyVal('studySubjectSelect');
  studyUi.chapter = studyVal('studyChapterInput').trim();
  studyUi.mode = studyVal('studyModeSelect');
  studyUi.question = '';
  if (!question) { studySetMessage('Type your doubt first.', true); renderApp(); return; }
  const answer = studyAssistantAnswer(state, question,
    { mode: studyUi.mode, subjectName: studyUi.subjectName,
      chapter: studyUi.chapter });
  const messages = [...(studyCurrentConversation()?.messages || []),
    { role: 'user', text: question },
    { role: 'assistant', text: answer.text }];
  studyCommit(studySaveConversation(messages, question),
    answer.answered ? 'Answered from your material.' :
      'Could not answer from material — see the honest next steps.');
}
async function studyAskBackendConfirmed() {
  const question = studyUi.pendingBackendQuestion || '';
  studyUi.backendPreview = '';
  studyUi.backendBusy = true;
  studyUi.backendAbort = typeof AbortController === 'function'
    ? new AbortController() : null;
  renderApp();
  const material = studyItems(state, 'material')
    .filter((m) => !studyUi.subjectName ||
      m.subjectName === studyUi.subjectName)
    .map((m) => m.text || '').join('\n').slice(0, STUDY_TEXT_MAX_CHARS);
  const result = await studyBackendRequest(state, 'study-assistant', {
    subject: studyUi.subjectName, chapter: studyUi.chapter,
    mode: studyUi.mode, question, material }, undefined,
    studyUi.backendAbort?.signal);
  studyUi.backendBusy = false;
  const messages = [...(studyCurrentConversation()?.messages || []),
    { role: 'user', text: question },
    { role: 'assistant', text: result.ok
      ? `${result.answer}\n\n(Cloud answer from your secure backend.)`
      : `Backend error: ${result.error}` }];
  studyCommit(studySaveConversation(messages, question),
    result.ok ? 'Cloud backend answered.' : result.error);
  if (!result.ok) studyUi.messageError = true;
  renderApp();
}

// ---------- Library ----------
function renderStudyLibrary() {
  const folders = studyItems(state, 'folder');
  let items = studyItems(state).filter((item) =>
    ['material', 'studynote', 'quiz', 'flashcard', 'solved', 'podcast']
      .includes(item.kind));
  if (studyUi.librarySubject) {
    items = items.filter((i) => i.subjectName === studyUi.librarySubject);
  }
  if (studyUi.libraryQuery) {
    const needle = studyUi.libraryQuery.toLocaleLowerCase();
    items = items.filter((i) => `${i.title} ${i.subjectName} ${i.chapter}`
      .toLocaleLowerCase().includes(needle));
  }
  items = [...items].sort((a, b) => studyUi.librarySort === 'title'
    ? String(a.title).localeCompare(String(b.title))
    : String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const kindLabel = { material: 'Material', studynote: 'Notes',
    quiz: 'Quiz', flashcard: 'Flashcard', solved: 'Solved',
    podcast: 'Podcast' };
  return `${studyHeader('Study Library',
    'Your materials, notes, flashcards, quizzes and solved questions — saved on this phone, searchable and exportable.')}
  <section class="card" aria-label="Add material">
    <h3 class="section-title">Add chapter material</h3>
    <div class="form-grid">
      <label>Title<input class="input" id="studyMaterialTitle" maxlength="200"
        placeholder="e.g. Secretarial Practice Ch 1"></label>
      <label>Subject${studySubjectSelect('studyMaterialSubject', studyUi.subjectName)}</label>
      <label>Chapter<input class="input" id="studyMaterialChapter" maxlength="200"
        placeholder="Chapter name"></label>
      <label>Folder<select class="input select" id="studyMaterialFolder">
        <option value="">No folder</option>
        ${folders.map((f) => `<option value="${studyEsc(f.id)}">${studyEsc(f.title)}</option>`).join('')}
      </select></label>
    </div>
    <label class="study-label">Paste chapter text
      <textarea class="input study-textarea" id="studyMaterialText" rows="6"
        placeholder="Paste textbook/chapter text here. Notes, flashcards and quizzes generate from exactly this text."></textarea></label>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studySaveMaterialBtn">Save material</button>
      <label class="btn-secondary file-label" for="studyFileInput" tabindex="0">Upload file</label>
      <input type="file" id="studyFileInput" class="hidden"
        accept=".txt,.md,.markdown,.csv,.json,.html,.htm,.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.heic,.mp3,.m4a,.wav,.ogg">
    </div>
    <p class="muted">Instant local extraction: .txt .md .csv .json .html (max 8 MB, first ${STUDY_TEXT_MAX_CHARS} characters saved).
    PDF/Word/PowerPoint/image/audio are saved as library records and need your secure backend for extraction/OCR/transcription — never faked.</p>
    <div class="form-grid">
      <label>YouTube link<input class="input" id="studyYoutubeUrl" maxlength="300"
        placeholder="https://youtube.com/watch?v=…"></label>
      <button type="button" class="btn-secondary" id="studyYoutubeBtn">Save YouTube lesson</button>
    </div>
    <p class="muted">YouTube transcripts need a legally supported backend route; the link is saved honestly until then.</p>
  </section>
  <section class="card" aria-label="Folders">
    <h3 class="section-title">Folders</h3>
    <div class="form-grid">
      <label>Folder name<input class="input" id="studyFolderTitle" maxlength="120"
        placeholder="e.g. Commerce — Semester 1"></label>
      <label>Subject${studySubjectSelect('studyFolderSubject', '')}</label>
      <button type="button" class="btn-secondary" id="studyAddFolderBtn">Create folder</button>
    </div>
    ${folders.length ? folders.map((f) => `<div class="row-item">
      <div><strong>📁 ${studyEsc(f.title)}</strong>
      <div class="muted">${studyEsc(f.subjectName || 'General')} · ${studyItems(state).filter((i) => i.folderId === f.id).length} items</div></div>
      <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(f.id)}">Delete</button></div>`).join('')
      : '<p class="muted">No folders yet. Create subject/chapter folders to organise material.</p>'}
  </section>
  <section class="card" aria-label="Library items">
    <h3 class="section-title">Saved study items (${items.length})</h3>
    <div class="form-grid">
      <label>Search<input class="input" id="studyLibrarySearch" maxlength="120"
        value="${studyEsc(studyUi.libraryQuery)}" placeholder="Search title/subject/chapter"></label>
      <label>Subject${studySubjectSelect('studyLibrarySubject', studyUi.librarySubject, true)}</label>
      <label>Sort<select class="input select" id="studyLibrarySort">
        <option value="new" ${studyUi.librarySort === 'new' ? 'selected' : ''}>Newest first</option>
        <option value="title" ${studyUi.librarySort === 'title' ? 'selected' : ''}>Title A–Z</option>
      </select></label>
    </div>
    ${items.length ? items.slice(0, 80).map((item) => `
      <div class="row-item"><div>
        <strong>${studyEsc(item.title || 'Untitled')}</strong>
        <div class="muted">${studyEsc(kindLabel[item.kind] || item.kind)}${item.subjectName ? ` · ${studyEsc(item.subjectName)}` : ''}${item.chapter ? ` · ${studyEsc(item.chapter)}` : ''}${item.needsProvider ? ` · needs backend: ${studyEsc(item.needsProvider)}` : ''}</div>
        ${studyUi.renameId === item.id ? `<div class="form-row">
          <input class="input" id="studyRenameInput" maxlength="200" value="${studyEsc(item.title)}" aria-label="New name">
          <button type="button" class="btn-primary" data-study-rename-save="${studyEsc(item.id)}">Save name</button></div>` : ''}
      </div>
      <span class="chip-row">
        ${item.kind === 'material' && item.text ? `<button type="button" class="chip-btn" data-study-open-material="${studyEsc(item.id)}">Make notes</button>` : ''}
        <button type="button" class="chip-btn" data-study-rename="${studyEsc(item.id)}">Rename</button>
        <button type="button" class="chip-btn" data-study-export="${studyEsc(item.id)}">Export</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(item.id)}">Delete</button>
      </span></div>`).join('')
      : emptyStateHtml('Nothing here yet', 'Add chapter material above, or change the search/filter.')}
    ${studyConfirmDeleteHtml()}
  </section>`;
}

// ---------- Notes generator ----------
function renderStudyNotes() {
  const material = studyUi.materialId ? studyById(state, studyUi.materialId) : null;
  const generated = material?.text ? studyGenerateNotes(material) : null;
  const savedNotes = [...studyItems(state, 'studynote')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const draft = studyUi.notesDraft ||
    (generated ? (studyUi.notesTab === 'short' ? generated.short : generated.detailed) : '');
  return `${studyHeader('AI Notes Generator',
    `Chapter summaries, detailed + short revision notes, definitions, key concepts and important questions. ${STUDY_LOCAL_LABEL}`)}
  <section class="card" aria-label="Generate notes">
    <div class="form-grid">
      <label>Material${studyMaterialSelect('studyNotesMaterial', studyUi.materialId)}</label>
      <button type="button" class="btn-secondary" data-study-module="library">Add material</button>
    </div>
    ${!material ? emptyStateHtml('Choose material first',
      'Pick saved chapter material above. No material yet? Add it in the Library — paste text or upload a .txt/.md file.')
    : generated.empty ? emptyStateHtml('Material has no text',
      'This record needs backend extraction first, or paste the chapter text in the Library.')
    : `
    <div class="chip-row" role="group" aria-label="Notes type">
      ${[['detailed', 'Detailed notes'], ['short', 'Short revision'],
         ['definitions', 'Definitions'], ['questions', 'Important questions']]
        .map(([id, label]) => `<button type="button" class="chip-btn ${studyUi.notesTab === id ? 'is-current' : ''}"
          data-study-notes-tab="${id}" aria-pressed="${studyUi.notesTab === id}">${label}</button>`).join('')}
    </div>
    ${studyUi.notesTab === 'definitions' ? `
      ${generated.definitions.length ? generated.definitions.map((d) =>
        `<div class="row-item"><div><strong>${studyEsc(d.term)}</strong>
        <div class="muted">${studyEsc(d.meaning)}</div></div></div>`).join('')
        : '<p class="muted">No definition lines found. Add lines like “Term: meaning” to the material.</p>'}
      <p class="muted">Key concepts: ${studyEsc(generated.keywords.join(', '))}</p>`
    : studyUi.notesTab === 'questions' ? `
      <ol class="study-list">${generated.questions.map((q) =>
        `<li>${studyEsc(q)}</li>`).join('')}</ol>`
    : `
      <label class="study-label">Editable notes
        <textarea class="input study-textarea" id="studyNotesDraft" rows="14">${studyEsc(draft)}</textarea></label>
      <div class="form-grid">
        <label>Save title<input class="input" id="studyNotesTitle" maxlength="200"
          value="${studyEsc(studyUi.notesTitle || `${material.title} — ${studyUi.notesTab === 'short' ? 'short revision' : 'notes'}`)}"></label>
        <label>Folder<select class="input select" id="studyNotesFolder">
          <option value="">No folder</option>
          ${studyItems(state, 'folder').map((f) =>
            `<option value="${studyEsc(f.id)}">${studyEsc(f.title)}</option>`).join('')}
        </select></label>
      </div>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studySaveNotesBtn">Save notes</button>
        <button type="button" class="btn-secondary" id="studyDownloadNotesBtn">Download / share</button>
        <button type="button" class="btn-secondary" data-study-module="flashcards">Make flashcards</button>
        <button type="button" class="btn-secondary" data-study-module="quiz">Make quiz</button>
        <button type="button" class="btn-secondary" data-study-module="podcast">Listen as podcast</button>
      </div>`}
    `}
  </section>
  <section class="card" aria-label="Saved study notes">
    <h3 class="section-title">Saved study notes</h3>
    ${savedNotes.length ? savedNotes.slice(0, 30).map((note) => `
      <div class="row-item"><div><strong>${studyEsc(note.title)}</strong>
      <div class="muted">${studyEsc(note.subjectName || 'General')}${note.chapter ? ` · ${studyEsc(note.chapter)}` : ''}</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-export="${studyEsc(note.id)}">Export</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(note.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">Generated notes you save will appear here and in the Library.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}

// ---------- Flashcards + SRS ----------
function studyCardQueue() {
  const todayKey = plannerTodayKey();
  const all = studyItems(state, 'flashcard');
  if (studyUi.cardFilter === 'due') return studyDueCards(state, todayKey);
  if (studyUi.cardFilter === 'difficult') {
    return all.filter((c) => c.status === 'difficult' || (c.lapses || 0) >= 2);
  }
  if (studyUi.cardFilter === 'known') {
    return all.filter((c) => c.status === 'known');
  }
  return all;
}
function renderStudyFlashcards() {
  const todayKey = plannerTodayKey();
  const stats = studyFlashcardStats(state, todayKey);
  const queue = studyCardQueue();
  const index = Math.min(studyUi.cardIndex, Math.max(0, queue.length - 1));
  const card = queue[index] || null;
  return `${studyHeader('Flashcards + Spaced Repetition',
    'Auto-generated from your material plus custom cards. SM-2 scheduling brings each card back before you forget it.')}
  <section class="card" aria-label="Flashcard progress">
    <div class="stats-grid profile-stats">
      ${studyStat('Due today', stats.due, `${stats.overdue} overdue`)}
      ${studyStat('Known', stats.known, `${stats.learning} learning`)}
      ${studyStat('Difficult', stats.difficult, `${stats.new} new`)}
      ${studyStat('Mastery', stats.masteryPct === null ? '—' : `${stats.masteryPct}%`, `${stats.total} cards`)}
    </div>
    <div class="chip-row" role="group" aria-label="Card queue">
      ${[['due', 'Daily queue'], ['all', 'All cards'],
         ['difficult', 'Difficult'], ['known', 'Known']]
        .map(([id, label]) => `<button type="button" class="chip-btn ${studyUi.cardFilter === id ? 'is-current' : ''}"
          data-study-card-filter="${id}" aria-pressed="${studyUi.cardFilter === id}">${label}</button>`).join('')}
    </div>
  </section>
  <section class="card" aria-label="Practice">
    ${card ? `
    <p class="muted">Card ${index + 1} of ${queue.length} · ${studyEsc(card.subjectName || 'General')}${card.chapter ? ` · ${studyEsc(card.chapter)}` : ''} · ${studyEsc(card.difficulty || 'medium')} · due ${studyEsc(card.dueDate || 'today')}</p>
    <button type="button" class="study-flashcard ${studyUi.cardFlipped ? 'is-flipped' : ''}"
      id="studyFlipBtn" aria-label="Flashcard. Tap to flip.">
      <span class="study-flashcard-label">${studyUi.cardFlipped ? 'Answer' : 'Question — tap to flip'}</span>
      <strong>${studyEsc(studyUi.cardFlipped ? card.back : card.front)}</strong>
    </button>
    ${studyUi.cardFlipped ? `<div class="chip-row study-grade-row">
      <button type="button" class="btn-secondary" data-study-grade="0">Again</button>
      <button type="button" class="btn-secondary" data-study-grade="1">Hard</button>
      <button type="button" class="btn-primary" data-study-grade="2">Good</button>
      <button type="button" class="btn-primary" data-study-grade="3">Easy</button>
      <button type="button" class="chip-btn" data-study-card-status="difficult">Mark Difficult</button>
    </div>` : '<p class="muted">Think of the answer, then tap the card.</p>'}
    <div class="chip-row">
      <button type="button" class="chip-btn" id="studyCardPrevBtn" ${index === 0 ? 'disabled' : ''}>‹ Previous</button>
      <button type="button" class="chip-btn" id="studyCardNextBtn" ${index >= queue.length - 1 ? 'disabled' : ''}>Next ›</button>
      <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(card.id)}">Delete card</button>
    </div>`
    : emptyStateHtml(stats.total ? 'Queue complete 🎉' : 'No flashcards yet',
      stats.total ? 'Nothing due in this queue. Try All cards or generate more below.'
        : 'Generate cards from chapter material below, or add a custom card.')}
    ${studyConfirmDeleteHtml()}
  </section>
  <section class="card" aria-label="Generate flashcards">
    <h3 class="section-title">Generate from material</h3>
    <div class="form-grid">
      <label>Material${studyMaterialSelect('studyCardMaterial', studyUi.materialId)}</label>
      <button type="button" class="btn-primary" id="studyGenerateCardsBtn">Generate flashcards</button>
    </div>
    <h3 class="section-title">Custom flashcard</h3>
    <div class="form-grid">
      <label>Front (question)<input class="input" id="studyCardFront" maxlength="300"></label>
      <label>Back (answer)<input class="input" id="studyCardBack" maxlength="600"></label>
      <label>Subject${studySubjectSelect('studyCardSubject', studyUi.subjectName)}</label>
      <label>Difficulty<select class="input select" id="studyCardDifficulty">
        <option value="easy">Easy</option><option value="medium" selected>Medium</option>
        <option value="hard">Hard</option></select></label>
      <button type="button" class="btn-secondary" id="studyAddCardBtn">Add card</button>
    </div>
  </section>`;
}

// ---------- Quiz ----------
function studyCurrentQuiz() {
  return studyUi.quizId ? studyById(state, studyUi.quizId) : null;
}
function renderStudyQuiz() {
  const quiz = studyCurrentQuiz();
  const results = [...studyItems(state, 'quizResult')]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const savedQuizzes = [...studyItems(state, 'quiz')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  let quizHtml = '';
  if (quiz) {
    const questions = quiz.questions || [];
    const answered = Object.keys(studyUi.quizAnswers).length;
    quizHtml = `<section class="card" aria-label="Quiz">
      <div class="section-head"><h3 class="section-title">${studyEsc(quiz.title)}</h3>
      <span class="muted">${studyUi.quizSecondsLeft !== null
        ? `⏱ ${Math.floor(studyUi.quizSecondsLeft / 60)}:${String(studyUi.quizSecondsLeft % 60).padStart(2, '0')}`
        : `${answered}/${questions.length} answered`}</span></div>
      ${questions.map((q, qi) => {
        const checked = studyUi.quizChecked[qi];
        const correct = checked !== undefined
          ? studyCheckQuizAnswer(q, studyUi.quizAnswers[qi]) : null;
        return `<div class="study-question">
          <strong>${qi + 1}. ${studyEsc(q.question)}</strong>
          <div class="muted">${studyEsc(q.qtype)} · ${studyEsc(q.difficulty || 'medium')}</div>
          ${q.qtype === 'fill' ? `
            <input class="input" data-study-quiz-fill="${qi}" maxlength="200"
              value="${studyEsc(studyUi.quizAnswers[qi] || '')}"
              placeholder="Type your answer" aria-label="Answer ${qi + 1}">`
          : q.qtype === 'match' ? q.pairs.map((pair, pi) => `
            <label class="study-label">${studyEsc(pair.left)}
              <select class="input select" data-study-quiz-match="${qi}:${pi}">
                <option value="">Choose meaning…</option>
                ${q.options.map((opt) => `<option value="${studyEsc(opt)}"
                  ${(studyUi.quizAnswers[qi] || [])[pi] === opt ? 'selected' : ''}>${studyEsc(opt)}</option>`).join('')}
              </select></label>`).join('')
          : q.options.map((opt, oi) => `
            <button type="button" class="study-option ${Number(studyUi.quizAnswers[qi]) === oi ? 'is-chosen' : ''}"
              data-study-quiz-answer="${qi}:${oi}" aria-pressed="${Number(studyUi.quizAnswers[qi]) === oi}">
              ${String.fromCharCode(65 + oi)}. ${studyEsc(opt)}</button>`).join('')}
          <div class="chip-row">
            <button type="button" class="chip-btn" data-study-quiz-check="${qi}">Check answer</button>
          </div>
          ${checked !== undefined ? `<p class="${correct ? 'study-ok' : 'study-error'}">
            ${correct ? '✓ Correct.' : '✗ Not correct.'} ${studyEsc(q.explanation || '')}</p>` : ''}
        </div>`;
      }).join('')}
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studyQuizSubmitBtn" ${studyUi.quizSubmitted ? 'disabled' : ''}>
          ${studyUi.quizSubmitted ? 'Submitted' : 'Submit quiz'}</button>
        <button type="button" class="btn-secondary" id="studyQuizRetakeBtn">Retake</button>
      </div>
      ${studyUi.quizSubmitted && results.length ? `<p class="study-ok">
        Score: ${results[0].score}/${results[0].total} (${results[0].pct}%).
        ${results[0].weakTopics?.length ? `Weak topics: ${studyEsc(results[0].weakTopics.join(', '))}.` : 'No weak topics in this attempt.'}</p>` : ''}
    </section>`;
  }
  return `${studyHeader('Quiz Generator',
    'MCQ, true/false, fill-in-the-blanks and match-the-following from your material, with instant checking and explanations from the source.')}
  <section class="card" aria-label="Create quiz">
    <div class="form-grid">
      <label>Material${studyMaterialSelect('studyQuizMaterial', studyUi.materialId)}</label>
      <label>Questions<select class="input select" id="studyQuizCount">
        <option>5</option><option selected>10</option><option>15</option><option>20</option></select></label>
      <label>Difficulty<select class="input select" id="studyQuizDifficulty">
        <option value="mixed" selected>Mixed</option><option value="easy">Easy</option>
        <option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label>Timer (minutes, 0 = none)<input class="input" id="studyQuizMinutes"
        type="number" min="0" max="180" value="10"></label>
      <button type="button" class="btn-primary" id="studyGenerateQuizBtn">Generate quiz</button>
    </div>
    <h3 class="section-title">Custom question</h3>
    <div class="form-grid">
      <label>Question<input class="input" id="studyCustomQ" maxlength="400"></label>
      <label>Correct answer<input class="input" id="studyCustomCorrect" maxlength="300"></label>
      <label>Wrong option 1<input class="input" id="studyCustomWrong1" maxlength="300"></label>
      <label>Wrong option 2<input class="input" id="studyCustomWrong2" maxlength="300"></label>
      <label>Wrong option 3<input class="input" id="studyCustomWrong3" maxlength="300"></label>
      <button type="button" class="btn-secondary" id="studyCustomQuizBtn">Start custom quiz</button>
    </div>
  </section>
  ${quizHtml}
  <section class="card" aria-label="Quiz history">
    <h3 class="section-title">Saved quizzes</h3>
    ${savedQuizzes.length ? savedQuizzes.slice(0, 15).map((q) => `
      <div class="row-item"><div><strong>${studyEsc(q.title)}</strong>
      <div class="muted">${(q.questions || []).length} questions · ${studyEsc(q.subjectName || 'General')}</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-open-quiz="${studyEsc(q.id)}">Start</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(q.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">Generated quizzes are saved here for retakes.</p>'}
    <h3 class="section-title">Performance history</h3>
    ${results.length ? results.slice(0, 15).map((r) => `
      <div class="row-item"><div><strong>${studyEsc(r.title)}</strong>
      <div class="muted">${studyEsc(String(r.createdAt || '').slice(0, 10))}${r.weakTopics?.length ? ` · weak: ${studyEsc(r.weakTopics.join(', '))}` : ''}</div></div>
      <strong>${r.score}/${r.total} · ${r.pct}%</strong></div>`).join('')
      : '<p class="muted">No quiz attempts yet.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}
function studyStartQuiz(quiz, minutes) {
  studyUi.quizId = quiz.id;
  studyUi.quizAnswers = {};
  studyUi.quizChecked = {};
  studyUi.quizSubmitted = false;
  studyUi.quizStartedAt = Date.now();
  if (studyUi.quizTimer) clearInterval(studyUi.quizTimer);
  studyUi.quizTimer = null;
  studyUi.quizSecondsLeft = minutes > 0 ? minutes * 60 : null;
  if (studyUi.quizSecondsLeft !== null) {
    studyUi.quizTimer = setInterval(() => {
      studyUi.quizSecondsLeft -= 1;
      if (studyUi.quizSecondsLeft <= 0) {
        clearInterval(studyUi.quizTimer);
        studyUi.quizTimer = null;
        studyUi.quizSecondsLeft = 0;
        studySubmitQuiz(true);
      } else if (studyUi.module === 'quiz' && activeTab === 'ai-study') {
        renderApp();
      }
    }, 1000);
  }
}
function studySubmitQuiz(auto = false) {
  const quiz = studyCurrentQuiz();
  if (!quiz || studyUi.quizSubmitted) return;
  // Capture fill/match inputs before scoring.
  document.querySelectorAll('[data-study-quiz-fill]').forEach((input) => {
    studyUi.quizAnswers[input.dataset.studyQuizFill] = input.value;
  });
  document.querySelectorAll('[data-study-quiz-match]').forEach((select) => {
    const [qi, pi] = select.dataset.studyQuizMatch.split(':').map(Number);
    if (!Array.isArray(studyUi.quizAnswers[qi])) studyUi.quizAnswers[qi] = [];
    studyUi.quizAnswers[qi][pi] = select.value;
  });
  const questions = quiz.questions || [];
  let score = 0;
  const weakTopics = [];
  questions.forEach((q, qi) => {
    studyUi.quizChecked[qi] = true;
    if (studyCheckQuizAnswer(q, studyUi.quizAnswers[qi])) score += 1;
    else if (q.topic) weakTopics.push(q.topic);
    else weakTopics.push(quiz.chapter || quiz.subjectName || q.qtype);
  });
  studyUi.quizSubmitted = true;
  if (studyUi.quizTimer) { clearInterval(studyUi.quizTimer); studyUi.quizTimer = null; }
  const result = { id: studyId('quizResult'), kind: 'quizResult',
    title: quiz.title, subjectName: quiz.subjectName || '',
    chapter: quiz.chapter || '', quizId: quiz.id,
    score, total: questions.length,
    pct: questions.length ? Math.round(score / questions.length * 100) : 0,
    weakTopics: [...new Set(weakTopics)].slice(0, 6),
    secondsTaken: Math.round((Date.now() - studyUi.quizStartedAt) / 1000) };
  studyCommit(studyUpsert(state, result),
    `${auto ? 'Time up. ' : ''}Quiz submitted: ${score}/${questions.length} (${result.pct}%).`);
}

// ---------- Written tests ----------
function studyCurrentWritten() {
  return studyUi.writtenId ? studyById(state, studyUi.writtenId) : null;
}
function renderStudyWritten() {
  const test = studyCurrentWritten();
  const results = [...studyItems(state, 'writtenResult')]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const saved = [...studyItems(state, 'writtenTest')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return `${studyHeader('Written Test Generator',
    `Short/long/definition/explain/difference/case questions with model answers from your material. ${STUDY_GRADING_LABEL}`)}
  <section class="card" aria-label="Create written test">
    <div class="form-grid">
      <label>Material${studyMaterialSelect('studyWrittenMaterial', studyUi.materialId)}</label>
      <label>Questions<select class="input select" id="studyWrittenCount">
        <option>5</option><option selected>8</option><option>10</option><option>15</option></select></label>
      <label>Duration (minutes)<input class="input" id="studyWrittenMinutes"
        type="number" min="5" max="300" value="45"></label>
      <button type="button" class="btn-primary" id="studyGenerateWrittenBtn">Generate written test</button>
    </div>
  </section>
  ${test ? `<section class="card" aria-label="Written test">
    <div class="section-head"><h3 class="section-title">${studyEsc(test.title)}</h3>
    <span class="muted">${studyUi.writtenSecondsLeft !== null
      ? `⏱ ${Math.floor(studyUi.writtenSecondsLeft / 60)}:${String(studyUi.writtenSecondsLeft % 60).padStart(2, '0')}`
      : `${test.totalMarks} marks`}</span></div>
    ${(test.questions || []).map((q, qi) => `
      <div class="study-question">
        <strong>${qi + 1}. ${studyEsc(q.question)}</strong>
        <div class="muted">${studyEsc(q.qkind)} · ${q.marks} marks</div>
        <textarea class="input study-textarea" rows="4" maxlength="4000"
          data-study-written-answer="${qi}" aria-label="Your answer ${qi + 1}"
          placeholder="Write your answer…">${studyEsc(studyUi.writtenAnswers[qi] || '')}</textarea>
        ${studyUi.writtenResult?.perQuestion?.[qi] ? `
          <p class="study-ok">Estimate: ${studyUi.writtenResult.perQuestion[qi].marks}/${q.marks} marks (${studyUi.writtenResult.perQuestion[qi].pct}%)</p>
          <ul class="study-list">${studyUi.writtenResult.perQuestion[qi].feedback
            .map((f) => `<li>${studyEsc(f)}</li>`).join('')}</ul>
          <p class="muted"><strong>Model answer:</strong> ${studyEsc(q.modelAnswer || 'See chapter material.')}</p>` : ''}
      </div>`).join('')}
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyWrittenSubmitBtn">Submit for estimate</button>
      <button type="button" class="btn-secondary" id="studyWrittenBackendBtn">Ask backend evaluation</button>
    </div>
    <p class="muted">${studyEsc(STUDY_GRADING_LABEL)} Backend evaluation sends your answers only after preview + confirmation.</p>
    ${studyUi.writtenResult ? `<p class="study-ok">Total estimate: ${studyUi.writtenResult.marks}/${test.totalMarks} marks (${studyUi.writtenResult.pct}%). Improvement: revise missing keywords, then retake.</p>` : ''}
    ${studyUi.backendPreview ? `<div class="study-preview" role="alert">
      <strong>Before sending to your backend:</strong><pre>${studyEsc(studyUi.backendPreview)}</pre>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studyBackendConfirmBtn">Confirm and send</button>
        <button type="button" class="btn-secondary" id="studyBackendCancelBtn">Cancel</button>
      </div></div>` : ''}
  </section>` : ''}
  <section class="card" aria-label="Written test history">
    <h3 class="section-title">Saved tests</h3>
    ${saved.length ? saved.slice(0, 15).map((t) => `
      <div class="row-item"><div><strong>${studyEsc(t.title)}</strong>
      <div class="muted">${(t.questions || []).length} questions · ${t.totalMarks} marks</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-open-written="${studyEsc(t.id)}">Start</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(t.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">Generated written tests are saved here.</p>'}
    <h3 class="section-title">Marks history</h3>
    ${results.length ? results.slice(0, 15).map((r) => `
      <div class="row-item"><div><strong>${studyEsc(r.title)}</strong>
      <div class="muted">${studyEsc(String(r.createdAt || '').slice(0, 10))} · estimate</div></div>
      <strong>${r.marks}/${r.totalMarks} · ${r.pct}%</strong></div>`).join('')
      : '<p class="muted">No written attempts yet.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}
function studyStartWritten(test, minutes) {
  studyUi.writtenId = test.id;
  studyUi.writtenAnswers = {};
  studyUi.writtenResult = null;
  studyUi.writtenStartedAt = Date.now();
  if (studyUi.writtenTimer) clearInterval(studyUi.writtenTimer);
  studyUi.writtenTimer = null;
  studyUi.writtenSecondsLeft = minutes > 0 ? minutes * 60 : null;
  if (studyUi.writtenSecondsLeft !== null) {
    studyUi.writtenTimer = setInterval(() => {
      studyUi.writtenSecondsLeft -= 1;
      if (studyUi.writtenSecondsLeft <= 0) {
        clearInterval(studyUi.writtenTimer);
        studyUi.writtenTimer = null;
        studyUi.writtenSecondsLeft = 0;
        studySubmitWritten(true);
      } else if (studyUi.module === 'written' && activeTab === 'ai-study' &&
          !appIsTyping()) {
        renderApp();
      }
    }, 1000);
  }
}
function studySubmitWritten(auto = false) {
  const test = studyCurrentWritten();
  if (!test) return;
  document.querySelectorAll('[data-study-written-answer]').forEach((input) => {
    studyUi.writtenAnswers[input.dataset.studyWrittenAnswer] = input.value;
  });
  const perQuestion = (test.questions || []).map((q, qi) =>
    studyEvaluateWritten(q, studyUi.writtenAnswers[qi] || ''));
  const marks = Math.round(perQuestion.reduce((s, r) => s + r.marks, 0) * 2) / 2;
  const pct = test.totalMarks ? Math.round(marks / test.totalMarks * 100) : 0;
  studyUi.writtenResult = { perQuestion, marks, pct };
  if (studyUi.writtenTimer) { clearInterval(studyUi.writtenTimer); studyUi.writtenTimer = null; }
  const result = { id: studyId('writtenResult'), kind: 'writtenResult',
    title: test.title, subjectName: test.subjectName || '',
    chapter: test.chapter || '', testId: test.id, marks,
    totalMarks: test.totalMarks, pct,
    answers: (test.questions || []).map((q, qi) =>
      String(studyUi.writtenAnswers[qi] || '').slice(0, 2000)) };
  studyCommit(studyUpsert(state, result),
    `${auto ? 'Time up. ' : ''}Written estimate: ${marks}/${test.totalMarks} (${pct}%). Not an official result.`);
}

// ---------- AI Solve ----------
function renderStudySolve() {
  const solved = [...studyItems(state, 'solved')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const result = studyUi.solveResult;
  return `${studyHeader('AI Solve',
    'Step-by-step solving from your material, arithmetic/percentage and accountancy method locally; image/PDF OCR needs your secure backend.')}
  <section class="card" aria-label="Solve a question">
    <div class="form-grid">
      <label>Subject${studySubjectSelect('studySolveSubject', studyUi.solveSubject)}</label>
      <label>Question photo / PDF
        <input type="file" class="input" id="studySolveFile"
          accept=".png,.jpg,.jpeg,.webp,.heic,.pdf"></label>
    </div>
    <p class="muted">Commerce supported: ${studyEsc(STUDY_COMMERCE_SUBJECTS.join(', '))}, plus your saved subjects.
    Camera: use the file picker and choose Take Photo on iPhone. OCR runs only through your backend — the image is never faked as read.</p>
    <label class="study-label">Question
      <textarea class="input study-textarea" id="studySolveQuestion" rows="3" maxlength="1000"
        placeholder="Type the question, e.g. 15% of 240, or a journal entry doubt…">${studyEsc(studyUi.solveQuestion)}</textarea></label>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studySolveBtn">Solve step-by-step</button>
      <button type="button" class="btn-secondary" id="studySolveBackendBtn">Ask cloud backend</button>
      ${result ? '<button type="button" class="btn-secondary" id="studySaveSolvedBtn">Save solved question</button>' : ''}
    </div>
    ${studyUi.backendPreview ? `<div class="study-preview" role="alert">
      <strong>Before sending to your backend:</strong><pre>${studyEsc(studyUi.backendPreview)}</pre>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studyBackendConfirmBtn">Confirm and send</button>
        <button type="button" class="btn-secondary" id="studyBackendCancelBtn">Cancel</button>
      </div></div>` : ''}
    ${result ? `<div class="study-msg"><strong>${result.solved ? 'Solution' : 'Honest status'}</strong>
      ${result.steps.map((step) => `<p>${studyEsc(step)}</p>`).join('')}
      ${result.concept ? `<p><strong>Concept:</strong> ${studyEsc(result.concept)}</p>` : ''}
      ${result.alternatives?.length ? `<p><strong>Alternative approach:</strong> ${studyEsc(result.alternatives.join(' '))}</p>` : ''}
      <div class="chip-row">
        <button type="button" class="chip-btn" data-study-module="assistant">Ask follow-up in Assistant</button>
        <button type="button" class="chip-btn" data-study-module="flashcards">Make flashcards</button>
      </div></div>` : ''}
  </section>
  <section class="card" aria-label="Solved history">
    <h3 class="section-title">Saved solved questions</h3>
    ${solved.length ? solved.slice(0, 20).map((item) => `
      <div class="row-item"><div><strong>${studyEsc(item.title)}</strong>
      <div class="muted">${studyEsc(item.subjectName || 'General')} · ${studyEsc(String(item.updatedAt || '').slice(0, 10))}</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-export="${studyEsc(item.id)}">Export</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(item.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">Saved solutions will appear here.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}

// ---------- Exam preparation ----------
function renderStudyExam() {
  const todayKey = plannerTodayKey();
  const plans = studyItems(state, 'examPlan');
  const plan = studyUi.examPlanId ? studyById(state, studyUi.examPlanId)
    : plans[0] || null;
  const readiness = plan ? studyExamReadiness(state, plan, todayKey) : null;
  const schedule = plan ? studyRevisionSchedule(state, plan, todayKey,
    studyContext(state).dailyMinutes) : [];
  const exams = menuUpcomingExams(state, todayKey);
  return `${studyHeader('Exam Preparation',
    'Countdown, syllabus/topic tracking, editable revision schedule, mock tests, weak topics and readiness from real data.')}
  <section class="card" aria-label="Create exam plan">
    <div class="form-grid">
      <label>Exam name<input class="input" id="studyExamTitle" maxlength="160"
        placeholder="e.g. Unit Test 2"></label>
      <label>Subject${studySubjectSelect('studyExamSubject', studyUi.subjectName)}</label>
      <label>Exam date<input class="input" id="studyExamDate" type="date"></label>
      <label>Syllabus topics (one per line)
        <textarea class="input study-textarea" id="studyExamTopics" rows="4"
          placeholder="Chapter 1 topics…&#10;Chapter 2 topics…"></textarea></label>
      <button type="button" class="btn-primary" id="studyCreateExamBtn">Create exam plan</button>
    </div>
    <p class="muted">Upload syllabus as material in the Library, then paste its topic lines here. Existing exams: ${exams.length
      ? studyEsc(exams.slice(0, 3).map((e) => `${e.title}${e.dateKey ? ` (${e.dateKey})` : ''}`).join(', '))
      : 'none saved yet'}.</p>
    ${plans.length ? `<div class="chip-row">${plans.map((p) =>
      `<button type="button" class="chip-btn ${plan?.id === p.id ? 'is-current' : ''}"
        data-study-exam-plan="${studyEsc(p.id)}">${studyEsc(p.title)}</button>`).join('')}</div>` : ''}
  </section>
  ${plan ? `<section class="card" aria-label="Exam readiness">
    <div class="section-head"><h3 class="section-title">${studyEsc(plan.title)}</h3>
    <span class="muted">${readiness.daysLeft === null ? 'No date'
      : readiness.daysLeft < 0 ? 'Date passed'
      : `${readiness.daysLeft} day${readiness.daysLeft === 1 ? '' : 's'} left`}</span></div>
    <div class="stats-grid profile-stats">
      ${studyStat('Readiness', readiness.readinessPct === null ? '—' : `${readiness.readinessPct}%`, 'real data only')}
      ${studyStat('Syllabus', readiness.syllabusPct === null ? '—' : `${readiness.syllabusPct}%`, `${readiness.topicsDone}/${readiness.topicsTotal} topics`)}
      ${studyStat('Quiz average', readiness.quizAvg === null ? '—' : `${readiness.quizAvg}%`, plan.subjectName || 'all subjects')}
      ${studyStat('Flashcard mastery', readiness.masteryPct === null ? '—' : `${readiness.masteryPct}%`, 'spaced repetition')}
    </div>
    <h3 class="section-title">Syllabus topics</h3>
    ${(plan.topics || []).length ? plan.topics.map((topic, index) => `
      <div class="row-item"><div><strong>${topic.done ? '✓' : '○'} ${studyEsc(topic.title)}</strong></div>
      <button type="button" class="chip-btn" data-study-topic-toggle="${index}">
        ${topic.done ? 'Undo' : 'Done'}</button></div>`).join('')
      : '<p class="muted">No topics yet — recreate the plan with topic lines, or add material first.</p>'}
    <div class="form-grid">
      <label>Add topic<input class="input" id="studyExamAddTopic" maxlength="200"></label>
      <button type="button" class="btn-secondary" id="studyExamAddTopicBtn">Add topic</button>
    </div>
    <h3 class="section-title">Revision schedule</h3>
    ${schedule.map((day) => `<div class="row-item"><div>
      <strong>${studyEsc(plannerFormatDate(day.dateKey))}</strong>
      <div class="muted">${day.sessions.map((s) =>
        `${studyEsc(s.title)} (${s.minutes}m${s.kind === 'last-minute' ? ', last-minute' : ''})`).join(' · ')}</div>
      </div></div>`).join('')}
    <div class="chip-row">
      <button type="button" class="btn-primary" data-study-module="quiz">Practice quiz</button>
      <button type="button" class="btn-secondary" data-study-module="written">Mock written test</button>
      <button type="button" class="btn-secondary" data-study-module="flashcards">Last-minute flashcards</button>
      <button type="button" class="btn-secondary" id="studyExamReminderBtn">Add planner reminder</button>
      <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(plan.id)}">Delete plan</button>
    </div>
    <p class="muted">Important topics = unfinished syllabus topics first, then weak quiz topics. Schedule is editable: tick topics done and it rebuilds; nothing overwrites your Planner without the reminder button.</p>
    ${studyConfirmDeleteHtml()}
  </section>` : emptyStateHtml('No exam plan yet',
    'Create one above with exam date, subject and syllabus topics.')}
  `;
}

// ---------- Personal study planner ----------
function renderStudyPlanner() {
  const todayKey = plannerTodayKey();
  const context = studyContext(state);
  const plan = studyUi.planDraft || studyGeneratePlan(state,
    { todayKey, weekly: studyUi.planWeekly,
      minutesPerDay: context.dailyMinutes });
  const savedPlans = [...studyItems(state, 'studyPlan')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return `${studyHeader('AI Personal Study Planner',
    'Daily/weekly plans from exams, weak subjects, incomplete chapters and due flashcards. Sessions enter your Planner only when you confirm.')}
  <section class="card" aria-label="Generate study plan">
    <div class="form-grid">
      <label>Available minutes per day<input class="input" id="studyPlanMinutes"
        type="number" min="30" max="600" value="${context.dailyMinutes}"></label>
      <label>Range<select class="input select" id="studyPlanRange">
        <option value="day" ${!studyUi.planWeekly ? 'selected' : ''}>Today</option>
        <option value="week" ${studyUi.planWeekly ? 'selected' : ''}>7 days</option>
      </select></label>
      <button type="button" class="btn-primary" id="studyGeneratePlanBtn">Generate plan</button>
    </div>
    ${plan.map((day, dayIndex) => `
      <h3 class="section-title">${studyEsc(plannerFormatDate(day.dateKey))} · ${day.totalMinutes} min</h3>
      ${day.sessions.map((session, sessionIndex) => `
        <div class="row-item"><div><strong>${session.done ? '✓' : '○'} ${studyEsc(session.title)}</strong>
        <div class="muted">${session.minutes} min · ${studyEsc(session.kind)}${session.subjectName ? ` · ${studyEsc(session.subjectName)}` : ''}</div></div>
        <span class="chip-row">
          <button type="button" class="chip-btn" data-study-plan-done="${dayIndex}:${sessionIndex}">${session.done ? 'Undo' : 'Done'}</button>
          <button type="button" class="chip-btn" data-study-plan-reschedule="${dayIndex}:${sessionIndex}">Move +1 day</button>
        </span></div>`).join('')}`).join('')}
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studySavePlanBtn">Save plan</button>
      <button type="button" class="btn-secondary" id="studyPlanToPlannerBtn">Add sessions to Planner (confirm)</button>
    </div>
    ${studyUi.backendPreview ? `<div class="study-preview" role="alert">
      <strong>Add to Planner?</strong><pre>${studyEsc(studyUi.backendPreview)}</pre>
      <div class="chip-row">
        <button type="button" class="btn-primary" id="studyPlanPlannerConfirmBtn">Yes, add sessions</button>
        <button type="button" class="btn-secondary" id="studyBackendCancelBtn">Cancel</button>
      </div></div>` : ''}
    <p class="muted">Missed sessions: use Move +1 day. Completion tracking updates future plans because weak/incomplete data changes. Existing Planner items are never overwritten.</p>
  </section>
  <section class="card" aria-label="Saved study plans">
    <h3 class="section-title">Saved plans</h3>
    ${savedPlans.length ? savedPlans.slice(0, 10).map((p) => `
      <div class="row-item"><div><strong>${studyEsc(p.title)}</strong>
      <div class="muted">${(p.days || []).length} day(s)</div></div>
      <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(p.id)}">Delete</button></div>`).join('')
      : '<p class="muted">Saved study plans will appear here.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}

// ---------- Podcast / audio lessons (browser TTS) ----------
function studyTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance === 'function';
}
function renderStudyPodcast() {
  const podcasts = [...studyItems(state, 'podcast')]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const current = studyUi.podcastId ? studyById(state, studyUi.podcastId)
    : podcasts[0] || null;
  const lines = current?.lines || [];
  const position = current ? Math.min(
    Number(current.position) || 0, Math.max(0, lines.length - 1)) : 0;
  return `${studyHeader('AI Podcast / Audio Lessons',
    'Notes and chapters become spoken lessons with genuine browser text-to-speech. Downloadable generated audio needs your backend — never faked.')}
  <section class="card" aria-label="Create audio lesson">
    <div class="form-grid">
      <label>Material${studyMaterialSelect('studyPodcastMaterial', studyUi.materialId)}</label>
      <label>Style<select class="input select" id="studyPodcastStyle">
        <option value="two" ${studyUi.podcastTwoHost ? 'selected' : ''}>Two-host conversation</option>
        <option value="one" ${!studyUi.podcastTwoHost ? 'selected' : ''}>Single narrator</option>
      </select></label>
      <button type="button" class="btn-primary" id="studyCreatePodcastBtn">Create audio lesson</button>
    </div>
    ${studyTtsSupported() ? '<p class="muted">Text-to-speech is supported in this browser. Two-host mode alternates voices where your phone offers more than one.</p>'
      : '<p class="study-error">Text-to-speech is not supported in this browser, so playback is unavailable here. Scripts still save and can be read/exported.</p>'}
  </section>
  ${current ? `<section class="card" aria-label="Audio lesson player">
    <h3 class="section-title">${studyEsc(current.title)}</h3>
    <p class="muted">Line ${Math.min(position + 1, lines.length)} of ${lines.length} · ${studyEsc(current.subjectName || 'General')}</p>
    <div class="study-progress" aria-hidden="true"><span style="width:${lines.length ? Math.round(position / lines.length * 100) : 0}%"></span></div>
    ${lines.map((line, index) => `<p class="${index === position ? 'study-ok' : 'muted'}">
      <strong>Host ${studyEsc(line.host)}:</strong> ${studyEsc(line.text)}</p>`).join('')}
    <div class="form-grid">
      <label>Speed<select class="input select" id="studyPodcastRate">
        ${[0.75, 1, 1.25, 1.5, 2].map((rate) =>
          `<option value="${rate}" ${studyUi.podcastRate === rate ? 'selected' : ''}>${rate}×</option>`).join('')}
      </select></label>
    </div>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyPodcastPlayBtn" ${studyTtsSupported() ? '' : 'disabled'}>
        ${studyUi.podcastPlaying ? 'Pause' : position > 0 ? 'Continue listening' : 'Play'}</button>
      <button type="button" class="btn-secondary" id="studyPodcastRestartBtn">Restart</button>
      <button type="button" class="btn-secondary" data-study-export="${studyEsc(current.id)}">Export script</button>
    </div>
  </section>` : emptyStateHtml('No audio lesson yet',
    'Choose chapter material above and create your first lesson.')}
  <section class="card" aria-label="Saved audio lessons">
    <h3 class="section-title">Saved lessons</h3>
    ${podcasts.length ? podcasts.slice(0, 20).map((p) => `
      <div class="row-item"><div><strong>${studyEsc(p.title)}</strong>
      <div class="muted">${(p.lines || []).length} lines · position ${Number(p.position) || 0}</div></div>
      <span class="chip-row">
        <button type="button" class="chip-btn" data-study-open-podcast="${studyEsc(p.id)}">Open</button>
        <button type="button" class="chip-btn planner-delete" data-study-delete="${studyEsc(p.id)}">Delete</button>
      </span></div>`).join('')
      : '<p class="muted">Saved audio lessons will appear here.</p>'}
    ${studyConfirmDeleteHtml()}
  </section>`;
}
function studyPodcastSpeakFrom(podcast, startLine) {
  if (!studyTtsSupported() || !podcast) return;
  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices?.() || [];
  const lines = podcast.lines || [];
  studyUi.podcastPlaying = true;
  let index = startLine;
  const speakNext = () => {
    if (!studyUi.podcastPlaying || index >= lines.length) {
      studyUi.podcastPlaying = false;
      const done = { ...podcast, position: Math.min(index, lines.length) };
      commit(studyUpsert(state, done), index >= lines.length
        ? 'Audio lesson finished.' : '');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(lines[index].text);
    utterance.rate = studyUi.podcastRate;
    if (voices.length > 1) {
      utterance.voice = voices[lines[index].host === 'B' ? 1 : 0];
    }
    utterance.onend = () => { index += 1; speakNext(); };
    utterance.onerror = () => {
      studyUi.podcastPlaying = false;
      studySetMessage('Speech playback stopped with an error. Your position is saved.', true);
      commit(studyUpsert(state, { ...podcast, position: index }), '');
    };
    window.speechSynthesis.speak(utterance);
    if (studyUi.module === 'podcast') {
      commit(studyUpsert(state, { ...podcast, position: index }), '',
        { skipRender: false });
    }
  };
  speakNext();
}

// ---------- Live Tutor ----------
function studySpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function renderStudyTutor() {
  const recognition = studySpeechRecognitionCtor();
  return `${studyHeader('AI Live Tutor',
    'Voice questions + spoken answers where your browser supports them, with typing fallback. Live voice is different from text chat and is labelled honestly.')}
  <section class="card" aria-label="Live tutor">
    <div class="form-grid">
      <label>Subject${studySubjectSelect('studyTutorSubject', studyUi.tutorSubject)}</label>
    </div>
    <div class="study-voice-orb ${studyUi.tutorListening ? 'is-listening' : ''}" aria-hidden="true">🎙</div>
    <p class="muted">${recognition
      ? (studyUi.tutorListening ? 'Listening… speak your doubt now.'
        : 'Tap Start voice question, speak, and INVICTUS answers from your material and speaks it back.')
      : 'Speech recognition is not supported in this browser (common on iPhone Safari). Type below — answers can still be spoken with Listen.'}</p>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyTutorVoiceBtn" ${recognition ? '' : 'disabled'}>
        ${studyUi.tutorListening ? 'Stop listening' : 'Start voice question'}</button>
      <button type="button" class="btn-secondary" id="studyTutorStopSpeakBtn" ${studyTtsSupported() ? '' : 'disabled'}>Stop speaking</button>
    </div>
    <label class="study-label">Or type your question
      <textarea class="input study-textarea" id="studyTutorQuestion" rows="3" maxlength="1000"
        placeholder="Ask your tutor…"></textarea></label>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studyTutorAskBtn">Ask tutor</button>
    </div>
  </section>
  <section class="card" aria-label="Tutor conversation">
    <h3 class="section-title">Tutor conversation</h3>
    ${studyUi.tutorHistory.length ? studyUi.tutorHistory.map((msg) => `
      <div class="study-msg ${msg.role === 'user' ? 'is-user' : ''}">
        <strong>${msg.role === 'user' ? 'You' : 'Tutor'}</strong>
        <p>${studyEsc(msg.text).replace(/\n/g, '<br>')}</p></div>`).join('')
      : emptyStateHtml('No tutor conversation yet',
        'Ask by voice or typing. Follow-ups keep the subject context.')}
    ${studyUi.tutorHistory.length ? `<div class="chip-row">
      <button type="button" class="btn-secondary" id="studyTutorSaveBtn">Save conversation</button>
      <button type="button" class="btn-secondary" id="studyTutorClearBtn">Clear</button>
    </div>` : ''}
  </section>`;
}
function studyTutorAnswer(question) {
  const answer = studyAssistantAnswer(state, question,
    { subjectName: studyUi.tutorSubject, mode: 'steps' });
  studyUi.tutorHistory = [...studyUi.tutorHistory,
    { role: 'user', text: question },
    { role: 'assistant', text: answer.text }].slice(-30);
  renderApp();
  if (studyTtsSupported() && answer.answered) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      answer.text.replace(/\(From your saved material[\s\S]*$/, '').slice(0, 600));
    window.speechSynthesis.speak(utterance);
  }
}

// ---------- Simulations ----------
function renderStudySims() {
  if (typeof STUDY_SIMS === 'undefined' ||
      typeof renderStudySim !== 'function') {
    return `${studyHeader('Learning Simulations',
      'Interactive science models.')}
    <section class="card">${emptyStateHtml('Simulations loading',
      'The simulation module is not in this build yet.')}</section>`;
  }
  const sim = STUDY_SIMS.find((s) => s.id === studyUi.simId) || STUDY_SIMS[0];
  const quiz = typeof studySimQuiz === 'function' ? studySimQuiz(sim.id) : [];
  const facts = typeof studySimFacts === 'function' ? studySimFacts(sim.id) : [];
  return `${studyHeader('Learning Simulations',
    'Genuinely interactive models — tap parts, move sliders, rotate molecules, run orbits. No static pictures pretending to be 3D.')}
  <section class="card" aria-label="Simulation picker">
    <div class="chip-row" role="group" aria-label="Choose simulation">
      ${STUDY_SIMS.map((s) => `<button type="button" class="chip-btn ${sim.id === s.id ? 'is-current' : ''}"
        data-study-sim="${studyEsc(s.id)}" aria-pressed="${sim.id === s.id}">${studyEsc(s.label)}</button>`).join('')}
    </div>
    <p class="muted">${studyEsc(sim.caption || '')}</p>
    <div id="studySimRoot">${renderStudySim(sim.id, studyUi.simUi)}</div>
  </section>
  <section class="card" aria-label="Simulation concepts">
    <h3 class="section-title">Concept explanations</h3>
    ${facts.map((fact) => `<div class="row-item"><div>
      <strong>${studyEsc(fact.title)}</strong>
      <div class="muted">${studyEsc(fact.text)}</div></div></div>`).join('')}
  </section>
  <section class="card" aria-label="Simulation quiz">
    <h3 class="section-title">Simulation quiz</h3>
    ${quiz.map((q, qi) => {
      const chosen = studyUi.simQuizAnswers[`${sim.id}:${qi}`];
      return `<div class="study-question"><strong>${qi + 1}. ${studyEsc(q.question)}</strong>
      ${q.options.map((opt, oi) => `<button type="button"
        class="study-option ${chosen === oi ? 'is-chosen' : ''}"
        data-study-sim-answer="${qi}:${oi}" aria-pressed="${chosen === oi}">
        ${String.fromCharCode(65 + oi)}. ${studyEsc(opt)}</button>`).join('')}
      ${chosen !== undefined ? `<p class="${chosen === q.answerIndex ? 'study-ok' : 'study-error'}">
        ${chosen === q.answerIndex ? '✓ Correct.' : '✗ Not correct.'} ${studyEsc(q.explanation)}</p>` : ''}
      </div>`;
    }).join('')}
  </section>`;
}

// ---------- Analytics ----------
function renderStudyAnalytics() {
  const todayKey = plannerTodayKey();
  const a = studyAnalytics(state, todayKey);
  const period = studyUi.analyticsPeriod === 'month' ? a.month : a.week;
  return `${studyHeader('Learning Analytics',
    'Built only from your actual saved study data — sessions, quizzes, written tests, flashcards and chapters.')}
  <section class="card" aria-label="Learning overview">
    <div class="stats-grid profile-stats">
      ${studyStat('Study sessions', a.sessions, `${a.studyMinutes} minutes`)}
      ${studyStat('Completed sets', a.completedSets, 'quiz + written')}
      ${studyStat('Quiz average', a.quizAvg === null ? '—' : `${a.quizAvg}%`, `${a.quizCount} attempts`)}
      ${studyStat('Written average', a.writtenAvg === null ? '—' : `${a.writtenAvg}%`, `${a.writtenCount} estimates`)}
      ${studyStat('Flashcard mastery', a.cards.masteryPct === null ? '—' : `${a.cards.masteryPct}%`, `${a.cards.due} due`)}
      ${studyStat('Revision due', a.cards.due, `${a.cards.overdue} overdue`)}
    </div>
    <div class="chip-row" role="group" aria-label="Analytics period">
      ${[['week', 'This week'], ['month', 'This month']].map(([id, label]) =>
        `<button type="button" class="chip-btn ${studyUi.analyticsPeriod === id ? 'is-current' : ''}"
          data-study-analytics-period="${id}" aria-pressed="${studyUi.analyticsPeriod === id}">${label}</button>`).join('')}
    </div>
    <p class="muted">${studyUi.analyticsPeriod === 'month' ? 'Last 30 days' : 'Last 7 days'}:
      ${period.sessions} sessions · ${period.quizzes} quizzes
      ${period.quizAvg === null ? '' : `· quiz average ${period.quizAvg}%`}
      · ${period.written} written tests.</p>
    ${a.strongest ? `<p class="study-ok">Strongest by quiz: ${studyEsc(a.strongest.name)} (${a.strongest.quizAvg}%).</p>` : ''}
    ${a.weakest && a.weakest !== a.strongest
      ? `<p class="study-error">Needs revision: ${studyEsc(a.weakest.name)} (${a.weakest.quizAvg}%).</p>` : ''}
  </section>
  <section class="card" aria-label="Subject progress">
    <h3 class="section-title">Subject-wise progress</h3>
    ${a.subjectRows.length ? a.subjectRows.map((row) => `
      <div class="row-item"><div><strong>${studyEsc(row.name)}</strong>
      <div class="muted">${row.quizzes} quizzes · ${row.materials} materials · chapters ${row.chaptersDone}/${row.chaptersTotal}</div></div>
      <strong>${row.quizAvg === null ? '—' : `${row.quizAvg}%`}</strong></div>`).join('')
      : emptyStateHtml('No study data yet',
        'Add material, take a quiz or finish a chapter and analytics build themselves.')}
    <h3 class="section-title">Improvement suggestions</h3>
    ${a.suggestions.length ? `<ul class="study-list">${a.suggestions
      .map((s) => `<li>${studyEsc(s)}</li>`).join('')}</ul>`
      : '<p class="muted">Keep going — no warnings from your real data.</p>'}
    <div class="chip-row">
      <button type="button" class="btn-secondary" data-home-tab="progress">Open Progress analytics</button>
      <button type="button" class="btn-secondary" id="studyLogSessionBtn">Log 25-min study session</button>
    </div>
  </section>`;
}

// ---------- Personalisation context ----------
function renderStudyContext() {
  const context = studyContext(state);
  const analytics = studyAnalytics(state, plannerTodayKey());
  const exams = menuUpcomingExams(state, plannerTodayKey());
  return `${studyHeader('My AI Learning Context',
    'What INVICTUS Study knows about your learning — stored on this phone only, editable and clearable. Never shared with other users.')}
  <section class="card" aria-label="Learning context">
    <p class="muted">Subjects: ${studyEsc(context.subjects.join(', ') || 'none saved yet')} ·
      Completed chapters: ${context.completedChapters} ·
      Upcoming exams: ${exams.length} ·
      Quiz average: ${analytics.quizAvg === null ? '—' : `${analytics.quizAvg}%`}</p>
    <div class="form-grid">
      <label>Academic level<input class="input" id="studyContextLevel" maxlength="120"
        value="${studyEsc(context.level)}" placeholder="e.g. Standard XI Commerce"></label>
      <label>Syllabus / board<input class="input" id="studyContextSyllabus" maxlength="160"
        value="${studyEsc(context.syllabus)}" placeholder="e.g. Maharashtra State Board"></label>
      <label>Weak topics<input class="input" id="studyContextWeak" maxlength="300"
        value="${studyEsc(context.weakTopics)}" placeholder="Topics to focus on"></label>
      <label>Study preferences<input class="input" id="studyContextPrefs" maxlength="300"
        value="${studyEsc(context.preferences)}" placeholder="e.g. Morning study, short sessions"></label>
      <label>Daily study minutes<input class="input" id="studyContextMinutes"
        type="number" min="15" max="600" value="${context.dailyMinutes}"></label>
      <label>Flashcards per day<input class="input" id="studyContextRevision"
        type="number" min="1" max="200" value="${context.revisionPerDay}"></label>
    </div>
    <div class="chip-row">
      <button type="button" class="btn-primary" id="studySaveContextBtn">Save context</button>
      <button type="button" class="btn-secondary" id="studyClearContextBtn">Clear context</button>
    </div>
    <p class="muted">Recommendations, plans and readiness use this context plus your real records.
    Material is sent to a cloud backend only after a permission preview and your confirmation.</p>
  </section>`;
}

// ---------- event binding ----------
function studyExportItem(item) {
  if (!item) return;
  const text = item.body || item.text ||
    (item.lines ? item.lines.map((l) => `Host ${l.host}: ${l.text}`).join('\n') : '') ||
    (item.steps ? item.steps.join('\n') : '') ||
    JSON.stringify(item, null, 2);
  shareText(item.title || 'INVICTUS study item',
    `${item.title || 'Study item'}\n\n${text}`,
    `${String(item.title || 'study-item').replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}.txt`)
    .then((message) => { if (message) { studySetMessage(message); renderApp(); } });
}
function bindStudyEvents() {
  if (activeTab !== 'ai-study') {
    if (typeof stopStudySimAnimations === 'function') {
      stopStudySimAnimations(studyUi.simUi);
    }
    return;
  }
  document.querySelectorAll('[data-study-module]').forEach((btn) => {
    btn.onclick = () => {
      if (typeof stopStudySimAnimations === 'function' &&
          studyUi.module === 'sims' && btn.dataset.studyModule !== 'sims') {
        stopStudySimAnimations(studyUi.simUi);
      }
      studyUi.module = btn.dataset.studyModule;
      studySetMessage('');
      renderApp();
      window.scrollTo?.(0, 0);
    };
  });
  document.querySelectorAll('[data-study-open-material]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.materialId = btn.dataset.studyOpenMaterial;
      studyUi.notesDraft = '';
      studyUi.module = 'notes';
      renderApp();
    };
  });
  document.querySelectorAll('[data-study-open-conversation]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.conversationId = btn.dataset.studyOpenConversation;
      studyUi.module = 'assistant';
      renderApp();
    };
  });
  document.querySelectorAll('[data-study-delete]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.confirmDeleteId = btn.dataset.studyDelete;
      renderApp();
    };
  });
  const deleteConfirm = document.getElementById('studyDeleteConfirmBtn');
  if (deleteConfirm) deleteConfirm.onclick = () => {
    const id = studyUi.confirmDeleteId;
    studyUi.confirmDeleteId = '';
    if (studyUi.conversationId === id) studyUi.conversationId = '';
    if (studyUi.materialId === id) studyUi.materialId = '';
    if (studyUi.quizId === id) studyUi.quizId = '';
    if (studyUi.writtenId === id) studyUi.writtenId = '';
    if (studyUi.podcastId === id) studyUi.podcastId = '';
    if (studyUi.examPlanId === id) studyUi.examPlanId = '';
    studyCommit(studyRemove(state, id), 'Deleted.');
  };
  const deleteCancel = document.getElementById('studyDeleteCancelBtn');
  if (deleteCancel) deleteCancel.onclick = () => {
    studyUi.confirmDeleteId = '';
    renderApp();
  };
  document.querySelectorAll('[data-study-export]').forEach((btn) => {
    btn.onclick = () => studyExportItem(studyById(state, btn.dataset.studyExport));
  });
  document.querySelectorAll('[data-study-rename]').forEach((btn) => {
    btn.onclick = () => { studyUi.renameId = btn.dataset.studyRename; renderApp(); };
  });
  document.querySelectorAll('[data-study-rename-save]').forEach((btn) => {
    btn.onclick = () => {
      const item = studyById(state, btn.dataset.studyRenameSave);
      const title = studyVal('studyRenameInput').trim().slice(0, 200);
      studyUi.renameId = '';
      if (!item || !title) { renderApp(); return; }
      studyCommit(studyUpsert(state, { ...item, title }), 'Renamed.');
    };
  });

  // Assistant
  const askBtn = document.getElementById('studyAskBtn');
  if (askBtn) askBtn.onclick = () => {
    studyUi.chatTyping = true; renderApp();
    setTimeout(() => { studyUi.chatTyping = false; studyAskLocal(); }, 250);
  };
  document.querySelectorAll('[data-study-prompt]').forEach((btn) => {
    btn.onclick = () => {
      const input = document.getElementById('studyQuestionInput');
      if (input) { input.value = btn.dataset.studyPrompt; input.focus(); }
    };
  });
  document.querySelectorAll('[data-study-subject-shortcut]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.subjectName = btn.dataset.studySubjectShortcut; renderApp();
    };
  });
  const chatSearch = document.getElementById('studyChatSearch');
  if (chatSearch) chatSearch.oninput = () => {
    studyUi.chatSearch = chatSearch.value;
    const pos = chatSearch.selectionStart; renderApp();
    const again = document.getElementById('studyChatSearch');
    again?.focus(); again?.setSelectionRange(pos, pos);
  };
  document.querySelectorAll('[data-study-rename-chat]').forEach((btn) => {
    btn.onclick = () => {
      const item = studyById(state, btn.dataset.studyRenameChat);
      const title = window.prompt('Rename conversation', item?.title || '');
      if (item && title?.trim()) {
        studyCommit(studyUpsert(state,
          { ...item, title: title.trim().slice(0, 80) }), 'Renamed.');
      }
    };
  });
  document.querySelectorAll('[data-study-copy]').forEach((btn) => {
    btn.onclick = async () => {
      const msg = studyCurrentConversation()?.messages
        ?.[Number(btn.dataset.studyCopy)];
      if (!msg) return;
      try {
        await navigator.clipboard.writeText(msg.text);
        studySetMessage('Answer copied.');
      } catch { studySetMessage('Copy is not available in this browser.', true); }
      renderApp();
    };
  });
  const regenerateBtn = document.getElementById('studyRegenerateBtn');
  if (regenerateBtn) regenerateBtn.onclick = () => {
    const messages = studyCurrentConversation()?.messages || [];
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const input = document.getElementById('studyQuestionInput');
    if (input) input.value = lastUser.text;
    studyAskLocal();
  };
  const stopBtn = document.getElementById('studyStopBtn');
  if (stopBtn) stopBtn.onclick = () => studyUi.backendAbort?.abort();
  document.querySelectorAll('[data-study-action]').forEach((btn) => {
    btn.onclick = () => {
      const [module, prompt] = btn.dataset.studyAction.split('|');
      studyUi.module = module;
      if (prompt) studyUi.question = prompt;
      renderApp();
      document.getElementById('studyQuestionInput')?.focus();
    };
  });
  const homeSend = document.getElementById('studyHomeSendBtn');
  if (homeSend) homeSend.onclick = () => {
    const question = studyVal('studyHomeInput').trim();
    if (!question) {
      studySetMessage('Type what you want to learn first.', true);
      renderApp(); return;
    }
    const edu = state.preferences?.educationProfile;
    if (!studyUi.subjectName && edu?.subjects?.[0]) {
      studyUi.subjectName = edu.subjects[0].name;
    }
    studyUi.question = question;
    studyUi.module = 'assistant';
    renderApp();
    studyAskLocal();
  };
  const askBackendBtn = document.getElementById('studyAskBackendBtn');
  if (askBackendBtn) askBackendBtn.onclick = () => {
    const question = studyVal('studyQuestionInput').trim();
    studyUi.subjectName = studyVal('studySubjectSelect');
    studyUi.chapter = studyVal('studyChapterInput').trim();
    studyUi.mode = studyVal('studyModeSelect');
    if (!question) {
      studySetMessage('Type your doubt first.', true); renderApp(); return;
    }
    if (!state.preferences.aiBackendUrl) {
      studySetMessage('No secure AI backend URL saved. Add it in Settings → Real AI backend. Local answers still work.', true);
      renderApp(); return;
    }
    studyUi.pendingBackendTask = 'study-assistant';
    studyUi.pendingBackendQuestion = question;
    const materialChars = studyItems(state, 'material')
      .filter((m) => !studyUi.subjectName || m.subjectName === studyUi.subjectName)
      .reduce((sum, m) => sum + (m.text || '').length, 0);
    studyUi.backendPreview = studyBackendPreview('study-assistant', {
      subject: studyUi.subjectName, chapter: studyUi.chapter, question,
      material: 'x'.repeat(Math.min(materialChars, STUDY_TEXT_MAX_CHARS)) });
    renderApp();
  };
  const backendConfirm = document.getElementById('studyBackendConfirmBtn');
  if (backendConfirm) backendConfirm.onclick = () => {
    if (studyUi.pendingBackendTask === 'written-evaluation') {
      studyWrittenBackendConfirmed();
    } else if (studyUi.pendingBackendTask === 'solve') {
      studySolveBackendConfirmed();
    } else {
      studyAskBackendConfirmed();
    }
  };
  const backendCancel = document.getElementById('studyBackendCancelBtn');
  if (backendCancel) backendCancel.onclick = () => {
    studyUi.backendPreview = '';
    studyUi.pendingBackendTask = '';
    renderApp();
  };
  const newChatBtn = document.getElementById('studyNewChatBtn');
  if (newChatBtn) newChatBtn.onclick = () => {
    studyUi.conversationId = '';
    studyUi.question = '';
    renderApp();
  };
  const clearChatBtn = document.getElementById('studyClearChatBtn');
  if (clearChatBtn) clearChatBtn.onclick = () => {
    const conversation = studyCurrentConversation();
    if (conversation) {
      studyCommit(studyUpsert(state, { ...conversation, messages: [] }),
        'Chat cleared.');
    }
  };
  document.querySelectorAll('[data-study-save-answer]').forEach((btn) => {
    btn.onclick = () => {
      const msg = studyCurrentConversation()?.messages
        ?.[Number(btn.dataset.studySaveAnswer)];
      if (!msg) return;
      const note = { id: studyId('studynote'), kind: 'studynote',
        title: `Saved answer — ${new Date().toISOString().slice(0, 10)}`,
        subjectName: studyUi.subjectName, chapter: studyUi.chapter,
        body: msg.text.slice(0, STUDY_TEXT_MAX_CHARS) };
      studyCommit(studyUpsert(state, note), 'Answer saved as study note.');
    };
  });
  document.querySelectorAll('[data-study-speak]').forEach((btn) => {
    btn.onclick = () => {
      const msg = studyCurrentConversation()?.messages
        ?.[Number(btn.dataset.studySpeak)];
      if (!msg || !studyTtsSupported()) {
        studySetMessage('Speech is not supported in this browser.', true);
        renderApp(); return;
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(
        new SpeechSynthesisUtterance(msg.text.slice(0, 800)));
    };
  });

  // Library
  const saveMaterialBtn = document.getElementById('studySaveMaterialBtn');
  if (saveMaterialBtn) saveMaterialBtn.onclick = () => {
    const title = studyVal('studyMaterialTitle').trim().slice(0, 200);
    const rawText = studyVal('studyMaterialText');
    if (!title || !rawText.trim()) {
      studySetMessage('Add a title and paste chapter text first.', true);
      renderApp(); return;
    }
    const extracted = studyExtractText('material.txt', rawText);
    const material = { id: studyId('material'), kind: 'material', title,
      subjectName: studyVal('studyMaterialSubject'),
      chapter: studyVal('studyMaterialChapter').trim().slice(0, 200),
      folderId: studyVal('studyMaterialFolder'),
      text: extracted.text, source: 'paste' };
    studyUi.materialId = material.id;
    studyCommit(studyUpsert(state, material),
      extracted.truncated
        ? `Material saved (first ${STUDY_TEXT_MAX_CHARS} characters kept — split long chapters into parts).`
        : 'Material saved. Generate notes, flashcards or a quiz from it.');
  };
  const fileInput = document.getElementById('studyFileInput');
  if (fileInput) fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const classified = studyClassifyFile(file.name, file.size);
    if (classified.route === 'reject') {
      studySetMessage(classified.reason, true);
      renderApp(); return;
    }
    const base = { id: studyId('material'), kind: 'material',
      title: (studyVal('studyMaterialTitle').trim() ||
        file.name.replace(/\.[^.]+$/, '')).slice(0, 200),
      subjectName: studyVal('studyMaterialSubject'),
      chapter: studyVal('studyMaterialChapter').trim().slice(0, 200),
      folderId: studyVal('studyMaterialFolder'),
      fileName: file.name.slice(0, 200), fileSize: file.size,
      source: 'upload' };
    if (classified.route === 'provider') {
      studyCommit(studyUpsert(state, { ...base, text: '',
        needsProvider: classified.needs }),
        `${classified.reason} Saved in Library.`);
      return;
    }
    try {
      const raw = await file.text();
      const extracted = studyExtractText(file.name, raw);
      if (!extracted.text) {
        studySetMessage('No readable text found in that file.', true);
        renderApp(); return;
      }
      studyUi.materialId = base.id;
      studyCommit(studyUpsert(state, { ...base, text: extracted.text }),
        extracted.truncated
          ? `File saved (first ${STUDY_TEXT_MAX_CHARS} characters kept).`
          : 'File text extracted and saved on this phone.');
    } catch (error) {
      studySetMessage(`Could not read that file: ${error.message}`, true);
      renderApp();
    }
  };
  const youtubeBtn = document.getElementById('studyYoutubeBtn');
  if (youtubeBtn) youtubeBtn.onclick = () => {
    const url = studyVal('studyYoutubeUrl').trim();
    const videoId = studyYoutubeId(url);
    if (!videoId) {
      studySetMessage('Paste a valid YouTube link first.', true);
      renderApp(); return;
    }
    const material = { id: studyId('material'), kind: 'material',
      title: `YouTube lesson ${videoId}`.slice(0, 200),
      subjectName: studyVal('studyMaterialSubject'), chapter: '',
      text: '', source: 'youtube', youtubeId: videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      needsProvider: 'YouTube transcript processing' };
    studyCommit(studyUpsert(state, material),
      'YouTube lesson saved. Transcript processing needs your secure backend — not faked.');
  };
  const addFolderBtn = document.getElementById('studyAddFolderBtn');
  if (addFolderBtn) addFolderBtn.onclick = () => {
    const title = studyVal('studyFolderTitle').trim().slice(0, 120);
    if (!title) {
      studySetMessage('Type a folder name first.', true); renderApp(); return;
    }
    studyCommit(studyUpsert(state, { id: studyId('folder'), kind: 'folder',
      title, subjectName: studyVal('studyFolderSubject') }), 'Folder created.');
  };
  const librarySearch = document.getElementById('studyLibrarySearch');
  if (librarySearch) librarySearch.oninput = () => {
    studyUi.libraryQuery = librarySearch.value;
    renderApp();
    const el = document.getElementById('studyLibrarySearch');
    el?.focus();
    try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* noop */ }
  };
  const librarySubject = document.getElementById('studyLibrarySubject');
  if (librarySubject) librarySubject.onchange = () => {
    studyUi.librarySubject = librarySubject.value; renderApp();
  };
  const librarySort = document.getElementById('studyLibrarySort');
  if (librarySort) librarySort.onchange = () => {
    studyUi.librarySort = librarySort.value; renderApp();
  };

  // Notes
  const notesMaterial = document.getElementById('studyNotesMaterial');
  if (notesMaterial) notesMaterial.onchange = () => {
    studyUi.materialId = notesMaterial.value;
    studyUi.notesDraft = '';
    studyUi.notesTitle = '';
    renderApp();
  };
  document.querySelectorAll('[data-study-notes-tab]').forEach((btn) => {
    btn.onclick = () => {
      const draftEl = document.getElementById('studyNotesDraft');
      if (draftEl && studyUi.notesTab !== btn.dataset.studyNotesTab) {
        studyUi.notesDraft = '';
      }
      studyUi.notesTab = btn.dataset.studyNotesTab;
      renderApp();
    };
  });
  const saveNotesBtn = document.getElementById('studySaveNotesBtn');
  if (saveNotesBtn) saveNotesBtn.onclick = () => {
    const material = studyById(state, studyUi.materialId);
    const body = studyVal('studyNotesDraft').slice(0, STUDY_TEXT_MAX_CHARS);
    if (!body.trim()) {
      studySetMessage('Notes are empty — generate or type something first.', true);
      renderApp(); return;
    }
    const note = { id: studyId('studynote'), kind: 'studynote',
      title: (studyVal('studyNotesTitle').trim() ||
        `${material?.title || 'Study'} notes`).slice(0, 200),
      subjectName: material?.subjectName || '',
      chapter: material?.chapter || '',
      folderId: studyVal('studyNotesFolder'),
      materialId: studyUi.materialId, body };
    studyCommit(studyUpsert(state, note), 'Study notes saved.');
  };
  const downloadNotesBtn = document.getElementById('studyDownloadNotesBtn');
  if (downloadNotesBtn) downloadNotesBtn.onclick = () => {
    const body = studyVal('studyNotesDraft');
    const title = studyVal('studyNotesTitle').trim() || 'INVICTUS study notes';
    shareText(title, body,
      `${title.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}.txt`)
      .then((message) => { if (message) { studySetMessage(message); renderApp(); } });
  };

  bindStudyPracticeEvents();
  bindStudyPlanEvents();
}
function bindStudyPracticeEvents() {
  // Flashcards
  document.querySelectorAll('[data-study-card-filter]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.cardFilter = btn.dataset.studyCardFilter;
      studyUi.cardIndex = 0;
      studyUi.cardFlipped = false;
      renderApp();
    };
  });
  const flipBtn = document.getElementById('studyFlipBtn');
  if (flipBtn) flipBtn.onclick = () => {
    studyUi.cardFlipped = !studyUi.cardFlipped;
    renderApp();
  };
  const cardPrev = document.getElementById('studyCardPrevBtn');
  if (cardPrev) cardPrev.onclick = () => {
    studyUi.cardIndex = Math.max(0, studyUi.cardIndex - 1);
    studyUi.cardFlipped = false; renderApp();
  };
  const cardNext = document.getElementById('studyCardNextBtn');
  if (cardNext) cardNext.onclick = () => {
    studyUi.cardIndex += 1;
    studyUi.cardFlipped = false; renderApp();
  };
  document.querySelectorAll('[data-study-grade]').forEach((btn) => {
    btn.onclick = () => {
      const queue = studyCardQueue();
      const card = queue[Math.min(studyUi.cardIndex,
        Math.max(0, queue.length - 1))];
      if (!card) return;
      const next = studySrsNext(card, Number(btn.dataset.studyGrade),
        plannerTodayKey());
      studyUi.cardFlipped = false;
      studyCommit(studyUpsert(state, { ...card, ...next,
        lastReviewedAt: new Date().toISOString() }),
        `Next review in ${next.intervalDays} day${next.intervalDays === 1 ? '' : 's'}.`);
    };
  });
  document.querySelectorAll('[data-study-card-status]').forEach((btn) => {
    btn.onclick = () => {
      const queue = studyCardQueue();
      const card = queue[Math.min(studyUi.cardIndex,
        Math.max(0, queue.length - 1))];
      if (!card) return;
      studyCommit(studyUpsert(state,
        { ...card, status: btn.dataset.studyCardStatus }),
        `Marked ${btn.dataset.studyCardStatus}.`);
    };
  });
  const generateCardsBtn = document.getElementById('studyGenerateCardsBtn');
  if (generateCardsBtn) generateCardsBtn.onclick = () => {
    const material = studyById(state, studyVal('studyCardMaterial'));
    if (!material?.text) {
      studySetMessage('Choose material with text first (Library).', true);
      renderApp(); return;
    }
    studyUi.materialId = material.id;
    const generated = studyGenerateFlashcards(material);
    if (!generated.length) {
      studySetMessage('No flashcards could be extracted. Add definition lines like “Term: meaning”.', true);
      renderApp(); return;
    }
    let nextState = state;
    generated.forEach((card) => {
      nextState = studyUpsert(nextState, { id: studyId('flashcard'),
        kind: 'flashcard', title: card.front.slice(0, 120),
        front: card.front, back: card.back, cardKind: card.cardKind,
        difficulty: card.difficulty, subjectName: material.subjectName || '',
        chapter: material.chapter || '', materialId: material.id,
        status: 'new', reps: 0, lapses: 0, ease: 2.5, intervalDays: 0,
        mastery: 0, dueDate: plannerTodayKey() });
    });
    studyUi.cardFilter = 'due';
    studyUi.cardIndex = 0;
    studyCommit(nextState, `${generated.length} flashcards generated from “${material.title}”.`);
  };
  const addCardBtn = document.getElementById('studyAddCardBtn');
  if (addCardBtn) addCardBtn.onclick = () => {
    const front = studyVal('studyCardFront').trim().slice(0, 300);
    const back = studyVal('studyCardBack').trim().slice(0, 600);
    if (!front || !back) {
      studySetMessage('Custom card needs both front and back.', true);
      renderApp(); return;
    }
    studyCommit(studyUpsert(state, { id: studyId('flashcard'),
      kind: 'flashcard', title: front.slice(0, 120), front, back,
      cardKind: 'custom', difficulty: studyVal('studyCardDifficulty'),
      subjectName: studyVal('studyCardSubject'), chapter: '',
      status: 'new', reps: 0, lapses: 0, ease: 2.5, intervalDays: 0,
      mastery: 0, dueDate: plannerTodayKey() }), 'Flashcard added.');
  };

  // Quiz
  const generateQuizBtn = document.getElementById('studyGenerateQuizBtn');
  if (generateQuizBtn) generateQuizBtn.onclick = () => {
    const material = studyById(state, studyVal('studyQuizMaterial'));
    if (!material?.text) {
      studySetMessage('Choose material with text first (Library).', true);
      renderApp(); return;
    }
    studyUi.materialId = material.id;
    const questions = studyGenerateQuiz(material, {
      limit: Number(studyVal('studyQuizCount')) || 10,
      difficulty: studyVal('studyQuizDifficulty') });
    if (questions.length < 3) {
      studySetMessage('Not enough definitions in this material for a quiz. Add “Term: meaning” lines.', true);
      renderApp(); return;
    }
    const quiz = { id: studyId('quiz'), kind: 'quiz',
      title: `${material.title} quiz`.slice(0, 200),
      subjectName: material.subjectName || '',
      chapter: material.chapter || '', materialId: material.id,
      questions: questions.map((q) => ({ ...q,
        topic: material.chapter || material.subjectName || '' })) };
    const minutes = Math.max(0, Number(studyVal('studyQuizMinutes')) || 0);
    const nextState = studyUpsert(state, quiz);
    studyStartQuiz(quiz, minutes);
    studyCommit(nextState, `Quiz ready: ${questions.length} questions.`);
  };
  const customQuizBtn = document.getElementById('studyCustomQuizBtn');
  if (customQuizBtn) customQuizBtn.onclick = () => {
    const question = studyVal('studyCustomQ').trim();
    const correct = studyVal('studyCustomCorrect').trim();
    const wrong = ['studyCustomWrong1', 'studyCustomWrong2', 'studyCustomWrong3']
      .map((id) => studyVal(id).trim()).filter(Boolean);
    if (!question || !correct || wrong.length < 2) {
      studySetMessage('Custom quiz needs a question, correct answer and at least 2 wrong options.', true);
      renderApp(); return;
    }
    const options = studyShuffleDeterministic([correct, ...wrong], question);
    const quiz = { id: studyId('quiz'), kind: 'quiz',
      title: 'Custom quiz', subjectName: studyUi.subjectName, chapter: '',
      questions: [{ qtype: 'mcq', difficulty: 'medium', question,
        options, answerIndex: options.indexOf(correct),
        explanation: `Correct answer: ${correct}` }] };
    studyStartQuiz(quiz, 0);
    studyCommit(studyUpsert(state, quiz), 'Custom quiz started.');
  };
  document.querySelectorAll('[data-study-open-quiz]').forEach((btn) => {
    btn.onclick = () => {
      const quiz = studyById(state, btn.dataset.studyOpenQuiz);
      if (quiz) { studyStartQuiz(quiz, 10); renderApp(); }
    };
  });
  document.querySelectorAll('[data-study-quiz-answer]').forEach((btn) => {
    btn.onclick = () => {
      const [qi, oi] = btn.dataset.studyQuizAnswer.split(':').map(Number);
      studyUi.quizAnswers[qi] = oi;
      renderApp();
    };
  });
  document.querySelectorAll('[data-study-quiz-check]').forEach((btn) => {
    btn.onclick = () => {
      const qi = Number(btn.dataset.studyQuizCheck);
      const fill = document.querySelector(`[data-study-quiz-fill="${qi}"]`);
      if (fill) studyUi.quizAnswers[qi] = fill.value;
      document.querySelectorAll('[data-study-quiz-match]').forEach((select) => {
        const [matchQi, pi] = select.dataset.studyQuizMatch.split(':').map(Number);
        if (matchQi !== qi) return;
        if (!Array.isArray(studyUi.quizAnswers[qi])) studyUi.quizAnswers[qi] = [];
        studyUi.quizAnswers[qi][pi] = select.value;
      });
      studyUi.quizChecked[qi] = true;
      renderApp();
    };
  });
  const quizSubmit = document.getElementById('studyQuizSubmitBtn');
  if (quizSubmit) quizSubmit.onclick = () => studySubmitQuiz(false);
  const quizRetake = document.getElementById('studyQuizRetakeBtn');
  if (quizRetake) quizRetake.onclick = () => {
    const quiz = studyCurrentQuiz();
    if (quiz) { studyStartQuiz(quiz, 10); renderApp(); }
  };

  // Written
  const generateWrittenBtn = document.getElementById('studyGenerateWrittenBtn');
  if (generateWrittenBtn) generateWrittenBtn.onclick = () => {
    const material = studyById(state, studyVal('studyWrittenMaterial'));
    if (!material?.text) {
      studySetMessage('Choose material with text first (Library).', true);
      renderApp(); return;
    }
    studyUi.materialId = material.id;
    const generated = studyGenerateWrittenTest(material,
      { count: Number(studyVal('studyWrittenCount')) || 8 });
    if (generated.questions.length < 3) {
      studySetMessage('Not enough material for a written test. Add definitions/headings.', true);
      renderApp(); return;
    }
    const test = { id: studyId('writtenTest'), kind: 'writtenTest',
      title: `${material.title} written test`.slice(0, 200),
      subjectName: material.subjectName || '',
      chapter: material.chapter || '', materialId: material.id,
      questions: generated.questions, totalMarks: generated.totalMarks };
    studyStartWritten(test,
      Math.max(0, Number(studyVal('studyWrittenMinutes')) || 0));
    studyCommit(studyUpsert(state, test),
      `Written test ready: ${generated.questions.length} questions, ${generated.totalMarks} marks.`);
  };
  document.querySelectorAll('[data-study-open-written]').forEach((btn) => {
    btn.onclick = () => {
      const test = studyById(state, btn.dataset.studyOpenWritten);
      if (test) { studyStartWritten(test, 45); renderApp(); }
    };
  });
  const writtenSubmit = document.getElementById('studyWrittenSubmitBtn');
  if (writtenSubmit) writtenSubmit.onclick = () => studySubmitWritten(false);
  const writtenBackend = document.getElementById('studyWrittenBackendBtn');
  if (writtenBackend) writtenBackend.onclick = () => {
    if (!state.preferences.aiBackendUrl) {
      studySetMessage('No secure AI backend URL saved. Local estimate still works.', true);
      renderApp(); return;
    }
    document.querySelectorAll('[data-study-written-answer]').forEach((input) => {
      studyUi.writtenAnswers[input.dataset.studyWrittenAnswer] = input.value;
    });
    studyUi.pendingBackendTask = 'written-evaluation';
    studyUi.backendPreview = studyBackendPreview('written-evaluation', {
      subject: studyCurrentWritten()?.subjectName || '',
      question: 'Evaluate my written answers against the model answers.',
      material: Object.values(studyUi.writtenAnswers).join('\n') });
    renderApp();
  };

  // Solve
  const solveBtn = document.getElementById('studySolveBtn');
  if (solveBtn) solveBtn.onclick = () => {
    studyUi.solveQuestion = studyVal('studySolveQuestion').trim();
    studyUi.solveSubject = studyVal('studySolveSubject');
    if (!studyUi.solveQuestion) {
      studySetMessage('Type the question first.', true); renderApp(); return;
    }
    studyUi.solveResult = studySolveLocal(state, studyUi.solveQuestion,
      studyUi.solveSubject);
    studySetMessage(studyUi.solveResult.solved
      ? 'Solved locally — see steps below.'
      : 'Could not solve from material — honest next steps below.',
      !studyUi.solveResult.solved);
    renderApp();
  };
  const solveFile = document.getElementById('studySolveFile');
  if (solveFile) solveFile.onchange = () => {
    const file = solveFile.files?.[0];
    if (!file) return;
    const classified = studyClassifyFile(file.name, file.size);
    studySetMessage(classified.route === 'reject' ? classified.reason
      : `${file.name} selected. OCR needs your secure backend — tap “Ask cloud backend” after typing what the question is about, or type the question manually for local solving.`,
      classified.route === 'reject');
    renderApp();
  };
  const solveBackend = document.getElementById('studySolveBackendBtn');
  if (solveBackend) solveBackend.onclick = () => {
    studyUi.solveQuestion = studyVal('studySolveQuestion').trim();
    studyUi.solveSubject = studyVal('studySolveSubject');
    if (!studyUi.solveQuestion) {
      studySetMessage('Type the question first.', true); renderApp(); return;
    }
    if (!state.preferences.aiBackendUrl) {
      studySetMessage('No secure AI backend URL saved. Local solving still works.', true);
      renderApp(); return;
    }
    studyUi.pendingBackendTask = 'solve';
    studyUi.pendingBackendQuestion = studyUi.solveQuestion;
    studyUi.backendPreview = studyBackendPreview('solve', {
      subject: studyUi.solveSubject, question: studyUi.solveQuestion,
      material: '' });
    renderApp();
  };
  const saveSolved = document.getElementById('studySaveSolvedBtn');
  if (saveSolved) saveSolved.onclick = () => {
    if (!studyUi.solveResult) return;
    const item = { id: studyId('solved'), kind: 'solved',
      title: studyUi.solveQuestion.slice(0, 160),
      subjectName: studyUi.solveSubject, chapter: '',
      question: studyUi.solveQuestion,
      steps: studyUi.solveResult.steps,
      body: studyUi.solveResult.steps.join('\n') };
    studyCommit(studyUpsert(state, item), 'Solved question saved.');
  };
}
async function studyWrittenBackendConfirmed() {
  const test = studyCurrentWritten();
  studyUi.backendPreview = '';
  studyUi.backendBusy = true;
  renderApp();
  const material = (test?.questions || []).map((q, qi) =>
    `Q${qi + 1}: ${q.question}\nModel: ${q.modelAnswer}\nMy answer: ${studyUi.writtenAnswers[qi] || ''}`)
    .join('\n\n');
  const result = await studyBackendRequest(state, 'written-evaluation', {
    subject: test?.subjectName || '',
    question: 'Evaluate each answer, give marks and feedback. State it is an estimate.',
    material });
  studyUi.backendBusy = false;
  studySetMessage(result.ok
    ? `Backend evaluation: ${result.answer.slice(0, 600)}`
    : result.error, !result.ok);
  renderApp();
}
async function studySolveBackendConfirmed() {
  studyUi.backendPreview = '';
  studyUi.backendBusy = true;
  renderApp();
  const result = await studyBackendRequest(state, 'solve', {
    subject: studyUi.solveSubject,
    question: studyUi.pendingBackendQuestion || studyUi.solveQuestion,
    material: '' });
  studyUi.backendBusy = false;
  studyUi.solveResult = result.ok
    ? { solved: true, kind: 'backend', steps: [result.answer],
        concept: 'Cloud answer from your secure backend.', alternatives: [] }
    : { solved: false, kind: 'none', steps: [`Backend error: ${result.error}`],
        concept: '', alternatives: [] };
  studySetMessage(result.ok ? 'Cloud backend solved it.' : result.error,
    !result.ok);
  renderApp();
}
function bindStudyPlanEvents() {
  // Exam
  const createExamBtn = document.getElementById('studyCreateExamBtn');
  if (createExamBtn) createExamBtn.onclick = () => {
    const title = studyVal('studyExamTitle').trim().slice(0, 160);
    const examDate = studyVal('studyExamDate');
    if (!title || !examDate) {
      studySetMessage('Exam plan needs a name and date.', true);
      renderApp(); return;
    }
    const topics = studyVal('studyExamTopics').split('\n')
      .map((line) => line.trim()).filter(Boolean).slice(0, 100)
      .map((topicTitle) => ({ title: topicTitle.slice(0, 200), done: false }));
    const plan = { id: studyId('examPlan'), kind: 'examPlan', title,
      subjectName: studyVal('studyExamSubject'), chapter: '',
      examDate, topics };
    studyUi.examPlanId = plan.id;
    studyCommit(studyUpsert(state, plan),
      'Exam plan created. Tick topics as you finish them.');
  };
  document.querySelectorAll('[data-study-exam-plan]').forEach((btn) => {
    btn.onclick = () => { studyUi.examPlanId = btn.dataset.studyExamPlan; renderApp(); };
  });
  document.querySelectorAll('[data-study-topic-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const plan = studyById(state, studyUi.examPlanId) ||
        studyItems(state, 'examPlan')[0];
      if (!plan) return;
      const index = Number(btn.dataset.studyTopicToggle);
      const topics = (plan.topics || []).map((topic, i) =>
        i === index ? { ...topic, done: !topic.done } : topic);
      studyUi.examPlanId = plan.id;
      studyCommit(studyUpsert(state, { ...plan, topics }), 'Topic updated.');
    };
  });
  const addTopicBtn = document.getElementById('studyExamAddTopicBtn');
  if (addTopicBtn) addTopicBtn.onclick = () => {
    const plan = studyById(state, studyUi.examPlanId) ||
      studyItems(state, 'examPlan')[0];
    const title = studyVal('studyExamAddTopic').trim().slice(0, 200);
    if (!plan || !title) {
      studySetMessage('Type a topic first.', true); renderApp(); return;
    }
    studyUi.examPlanId = plan.id;
    studyCommit(studyUpsert(state, { ...plan,
      topics: [...(plan.topics || []), { title, done: false }] }),
      'Topic added.');
  };
  const examReminderBtn = document.getElementById('studyExamReminderBtn');
  if (examReminderBtn) examReminderBtn.onclick = () => {
    const plan = studyById(state, studyUi.examPlanId) ||
      studyItems(state, 'examPlan')[0];
    if (!plan) return;
    const event = { id: plannerMakeId('event'), title: plan.title,
      type: 'exam', date: plan.examDate, startTime: '', endTime: '',
      subject: plan.subjectName || '', subjectId: null };
    studyCommit({ ...state, events: [...(state.events || []), event] },
      'Exam added to Planner/Calendar.');
  };

  // Study planner
  const generatePlanBtn = document.getElementById('studyGeneratePlanBtn');
  if (generatePlanBtn) generatePlanBtn.onclick = () => {
    studyUi.planWeekly = studyVal('studyPlanRange') === 'week';
    studyUi.planDraft = studyGeneratePlan(state, {
      todayKey: plannerTodayKey(), weekly: studyUi.planWeekly,
      minutesPerDay: Number(studyVal('studyPlanMinutes')) || 120 });
    studySetMessage('Plan generated from exams, weak subjects, incomplete chapters and due cards.');
    renderApp();
  };
  const currentPlan = () => studyUi.planDraft || studyGeneratePlan(state, {
    todayKey: plannerTodayKey(), weekly: studyUi.planWeekly,
    minutesPerDay: studyContext(state).dailyMinutes });
  document.querySelectorAll('[data-study-plan-done]').forEach((btn) => {
    btn.onclick = () => {
      const [dayIndex, sessionIndex] =
        btn.dataset.studyPlanDone.split(':').map(Number);
      const plan = currentPlan().map((day, di) => di !== dayIndex ? day
        : { ...day, sessions: day.sessions.map((session, si) =>
            si === sessionIndex ? { ...session, done: !session.done } : session) });
      studyUi.planDraft = plan;
      renderApp();
    };
  });
  document.querySelectorAll('[data-study-plan-reschedule]').forEach((btn) => {
    btn.onclick = () => {
      const [dayIndex, sessionIndex] =
        btn.dataset.studyPlanReschedule.split(':').map(Number);
      const plan = currentPlan().map((day) => ({ ...day,
        sessions: [...day.sessions] }));
      const [moved] = plan[dayIndex].sessions.splice(sessionIndex, 1);
      if (!moved) return;
      const nextDate = plannerAddDays(plan[dayIndex].dateKey, 1);
      let target = plan.find((day) => day.dateKey === nextDate);
      if (!target) {
        target = { dateKey: nextDate, sessions: [], totalMinutes: 0 };
        plan.push(target);
        plan.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
      }
      target.sessions.push(moved);
      plan.forEach((day) => {
        day.totalMinutes = day.sessions.reduce((s, x) => s + x.minutes, 0);
      });
      studyUi.planDraft = plan;
      studySetMessage(`Moved “${moved.title}” to ${nextDate}.`);
      renderApp();
    };
  });
  const savePlanBtn = document.getElementById('studySavePlanBtn');
  if (savePlanBtn) savePlanBtn.onclick = () => {
    const plan = currentPlan();
    const item = { id: studyId('studyPlan'), kind: 'studyPlan',
      title: `Study plan ${plannerTodayKey()}${studyUi.planWeekly ? ' (week)' : ''}`,
      subjectName: '', chapter: '', days: plan };
    studyCommit(studyUpsert(state, item), 'Study plan saved.');
  };
  const planToPlannerBtn = document.getElementById('studyPlanToPlannerBtn');
  if (planToPlannerBtn) planToPlannerBtn.onclick = () => {
    const plan = currentPlan();
    const count = plan.reduce((sum, day) => sum + day.sessions.length, 0);
    studyUi.pendingBackendTask = 'planner-confirm';
    studyUi.backendPreview =
      `${count} study session(s) will be added as Planner tasks with due dates.\nExisting Planner items are not changed or deleted.`;
    renderApp();
  };
  const planPlannerConfirm = document.getElementById('studyPlanPlannerConfirmBtn');
  if (planPlannerConfirm) planPlannerConfirm.onclick = () => {
    const plan = currentPlan();
    const tasks = [];
    plan.forEach((day) => day.sessions.forEach((session) => {
      tasks.push({ id: plannerMakeId('task'), title: session.title,
        kind: 'task', subject: session.subjectName || 'General',
        subjectId: null, due: day.dateKey, dueDate: day.dateKey,
        dueTime: '', priority: 'Medium', done: Boolean(session.done),
        starred: false, subtasks: [], reminderAt: null,
        completedAt: null, xpAwarded: false });
    }));
    studyUi.backendPreview = '';
    studyCommit({ ...state, homework: [...(state.homework || []), ...tasks] },
      `${tasks.length} study session(s) added to Planner.`);
  };

  // Podcast
  const createPodcastBtn = document.getElementById('studyCreatePodcastBtn');
  if (createPodcastBtn) createPodcastBtn.onclick = () => {
    const material = studyById(state, studyVal('studyPodcastMaterial'));
    if (!material?.text) {
      studySetMessage('Choose material with text first (Library).', true);
      renderApp(); return;
    }
    studyUi.materialId = material.id;
    studyUi.podcastTwoHost = studyVal('studyPodcastStyle') === 'two';
    const lines = studyPodcastScript(material, studyUi.podcastTwoHost);
    if (!lines.length) {
      studySetMessage('Not enough text for an audio lesson.', true);
      renderApp(); return;
    }
    const podcast = { id: studyId('podcast'), kind: 'podcast',
      title: `${material.title} — audio lesson`.slice(0, 200),
      subjectName: material.subjectName || '',
      chapter: material.chapter || '', materialId: material.id,
      lines, position: 0, twoHost: studyUi.podcastTwoHost };
    studyUi.podcastId = podcast.id;
    studyCommit(studyUpsert(state, podcast),
      `Audio lesson created with ${lines.length} lines. Tap Play.`);
  };
  document.querySelectorAll('[data-study-open-podcast]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.podcastId = btn.dataset.studyOpenPodcast;
      renderApp();
    };
  });
  const podcastRate = document.getElementById('studyPodcastRate');
  if (podcastRate) podcastRate.onchange = () => {
    studyUi.podcastRate = Number(podcastRate.value) || 1;
  };
  const podcastPlay = document.getElementById('studyPodcastPlayBtn');
  if (podcastPlay) podcastPlay.onclick = () => {
    const podcast = studyById(state, studyUi.podcastId) ||
      studyItems(state, 'podcast')[0];
    if (!podcast) return;
    studyUi.podcastId = podcast.id;
    if (studyUi.podcastPlaying) {
      window.speechSynthesis.pause();
      studyUi.podcastPlaying = false;
      renderApp();
      return;
    }
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      studyUi.podcastPlaying = true;
      renderApp();
      return;
    }
    studyPodcastSpeakFrom(podcast, Number(podcast.position) || 0);
    renderApp();
  };
  const podcastRestart = document.getElementById('studyPodcastRestartBtn');
  if (podcastRestart) podcastRestart.onclick = () => {
    const podcast = studyById(state, studyUi.podcastId) ||
      studyItems(state, 'podcast')[0];
    if (!podcast) return;
    studyUi.podcastPlaying = false;
    if (studyTtsSupported()) window.speechSynthesis.cancel();
    studyCommit(studyUpsert(state, { ...podcast, position: 0 }),
      'Lesson restarted.');
  };

  // Live tutor
  const tutorVoiceBtn = document.getElementById('studyTutorVoiceBtn');
  if (tutorVoiceBtn) tutorVoiceBtn.onclick = () => {
    const Ctor = studySpeechRecognitionCtor();
    if (!Ctor) return;
    studyUi.tutorSubject = studyVal('studyTutorSubject');
    if (studyUi.tutorListening) {
      studyUi.tutorRecognition?.stop();
      studyUi.tutorListening = false;
      renderApp();
      return;
    }
    const recognition = new Ctor();
    studyUi.tutorRecognition = recognition;
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      studyUi.tutorListening = false;
      if (transcript.trim()) studyTutorAnswer(transcript.trim());
      else renderApp();
    };
    recognition.onerror = (event) => {
      studyUi.tutorListening = false;
      studySetMessage(`Voice input error: ${event.error || 'not allowed'}. Type your question instead.`, true);
      renderApp();
    };
    recognition.onend = () => {
      if (studyUi.tutorListening) {
        studyUi.tutorListening = false;
        renderApp();
      }
    };
    try {
      recognition.start();
      studyUi.tutorListening = true;
      renderApp();
    } catch (error) {
      studySetMessage(`Could not start voice input: ${error.message}`, true);
      renderApp();
    }
  };
  const tutorStopSpeak = document.getElementById('studyTutorStopSpeakBtn');
  if (tutorStopSpeak) tutorStopSpeak.onclick = () => {
    if (studyTtsSupported()) window.speechSynthesis.cancel();
  };
  const tutorAskBtn = document.getElementById('studyTutorAskBtn');
  if (tutorAskBtn) tutorAskBtn.onclick = () => {
    studyUi.tutorSubject = studyVal('studyTutorSubject');
    const question = studyVal('studyTutorQuestion').trim();
    if (!question) {
      studySetMessage('Type your question first.', true); renderApp(); return;
    }
    studyTutorAnswer(question);
  };
  const tutorSaveBtn = document.getElementById('studyTutorSaveBtn');
  if (tutorSaveBtn) tutorSaveBtn.onclick = () => {
    const conversation = { id: studyId('conversation'),
      kind: 'conversation',
      title: `Live Tutor — ${new Date().toISOString().slice(0, 10)}`,
      subjectName: studyUi.tutorSubject, chapter: '',
      messages: studyUi.tutorHistory.slice(-40) };
    studyCommit(studyUpsert(state, conversation),
      'Tutor conversation saved.');
  };
  const tutorClearBtn = document.getElementById('studyTutorClearBtn');
  if (tutorClearBtn) tutorClearBtn.onclick = () => {
    studyUi.tutorHistory = [];
    renderApp();
  };

  // Simulations
  document.querySelectorAll('[data-study-sim]').forEach((btn) => {
    btn.onclick = () => {
      if (typeof stopStudySimAnimations === 'function') {
        stopStudySimAnimations(studyUi.simUi);
      }
      studyUi.simId = btn.dataset.studySim;
      renderApp();
    };
  });
  document.querySelectorAll('[data-study-sim-answer]').forEach((btn) => {
    btn.onclick = () => {
      const [qi, oi] = btn.dataset.studySimAnswer.split(':').map(Number);
      studyUi.simQuizAnswers[`${studyUi.simId}:${qi}`] = oi;
      renderApp();
    };
  });
  const simRoot = document.getElementById('studySimRoot');
  if (simRoot && typeof bindStudySims === 'function') {
    bindStudySims(simRoot, studyUi.simUi, () => renderApp());
  }

  // Analytics
  document.querySelectorAll('[data-study-analytics-period]').forEach((btn) => {
    btn.onclick = () => {
      studyUi.analyticsPeriod = btn.dataset.studyAnalyticsPeriod;
      renderApp();
    };
  });
  const logSessionBtn = document.getElementById('studyLogSessionBtn');
  if (logSessionBtn) logSessionBtn.onclick = () => {
    const session = { id: studyId('studySession'), kind: 'studySession',
      title: 'Study session', subjectName: studyUi.subjectName,
      chapter: '', minutes: 25, dateKey: plannerTodayKey() };
    studyCommit(studyUpsert(state, session),
      '25-minute study session logged.');
  };

  // Context
  const saveContextBtn = document.getElementById('studySaveContextBtn');
  if (saveContextBtn) saveContextBtn.onclick = () => {
    const existing = studyItems(state, 'context')[0];
    const context = { id: existing?.id || 'study-context',
      kind: 'context', title: 'AI learning context',
      subjectName: '', chapter: '',
      level: studyVal('studyContextLevel').trim().slice(0, 120),
      syllabus: studyVal('studyContextSyllabus').trim().slice(0, 160),
      weakTopics: studyVal('studyContextWeak').trim().slice(0, 300),
      preferences: studyVal('studyContextPrefs').trim().slice(0, 300),
      dailyMinutes: Math.min(600, Math.max(15,
        Number(studyVal('studyContextMinutes')) || 120)),
      revisionPerDay: Math.min(200, Math.max(1,
        Number(studyVal('studyContextRevision')) || 20)) };
    studyCommit(studyUpsert(state, context), 'Learning context saved.');
  };
  const clearContextBtn = document.getElementById('studyClearContextBtn');
  if (clearContextBtn) clearContextBtn.onclick = () => {
    const existing = studyItems(state, 'context')[0];
    if (!existing) {
      studySetMessage('Context is already clear.');
      renderApp(); return;
    }
    studyCommit(studyRemove(state, existing.id), 'Learning context cleared.');
  };
}
