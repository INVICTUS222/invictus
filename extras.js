// Step 32 — Reliability + missing local features (pure logic, no DOM,
// no network). Wellness, Inbox, Tools (calculator/stopwatch), global
// Search and unified Saved. Everything runs on HARI's real saved
// records only; nothing is invented and no medical diagnosis is made.

// ---------- Calculator: safe arithmetic parser (never eval) ----------
// Supports + - * / % ^ parentheses, decimals, unary minus, constants
// pi/e and functions sqrt/abs/round. Anything else is rejected.
function extrasCalcEvaluate(input) {
  const text = String(input || '').trim().toLowerCase()
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
    .replace(/,/g, '');
  if (!text) throw new Error('Type a calculation first.');
  if (text.length > 200) throw new Error('Calculation is too long.');
  let pos = 0;
  const peek = () => text[pos] || '';
  const skip = () => { while (text[pos] === ' ') pos += 1; };
  function parseExpr() {
    let value = parseTerm();
    for (;;) {
      skip();
      if (peek() === '+') { pos += 1; value += parseTerm(); }
      else if (peek() === '-') { pos += 1; value -= parseTerm(); }
      else return value;
    }
  }
  function parseTerm() {
    let value = parseFactor();
    for (;;) {
      skip();
      if (peek() === '*') { pos += 1; value *= parseFactor(); }
      else if (peek() === '/') {
        pos += 1;
        const divisor = parseFactor();
        if (divisor === 0) throw new Error('Cannot divide by zero.');
        value /= divisor;
      } else if (peek() === '%') { pos += 1; value %= parseFactor(); }
      else return value;
    }
  }
  function parseFactor() {
    let value = parseUnary();
    skip();
    if (peek() === '^') { pos += 1; value = value ** parseFactor(); }
    return value;
  }
  function parseUnary() {
    skip();
    if (peek() === '-') { pos += 1; return -parseUnary(); }
    if (peek() === '+') { pos += 1; return parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    skip();
    if (peek() === '(') {
      pos += 1;
      const value = parseExpr();
      skip();
      if (peek() !== ')') throw new Error('Missing closing bracket ).');
      pos += 1;
      return value;
    }
    const rest = text.slice(pos);
    const fn = rest.match(/^(sqrt|abs|round)\s*\(/);
    if (fn) {
      pos += fn[0].length;
      const value = parseExpr();
      skip();
      if (peek() !== ')') throw new Error('Missing closing bracket ).');
      pos += 1;
      if (fn[1] === 'sqrt') {
        if (value < 0) throw new Error('Square root of a negative number.');
        return Math.sqrt(value);
      }
      return fn[1] === 'abs' ? Math.abs(value) : Math.round(value);
    }
    if (rest.startsWith('pi')) { pos += 2; return Math.PI; }
    if (/^e(?![a-z])/.test(rest)) { pos += 1; return Math.E; }
    const num = rest.match(/^\d*\.?\d+/);
    if (!num) throw new Error(`Cannot read “${rest.slice(0, 12)}”. Use numbers and + − × ÷ ( ).`);
    pos += num[0].length;
    return Number(num[0]);
  }
  const result = parseExpr();
  skip();
  if (pos < text.length) throw new Error(`Unexpected “${text.slice(pos, pos + 12)}”.`);
  if (!Number.isFinite(result)) throw new Error('Result is too large.');
  return Math.round(result * 1e10) / 1e10;
}

function extrasFormatStopwatch(ms) {
  const total = Math.max(0, Math.floor(ms / 10));
  const cs = total % 100;
  const seconds = Math.floor(total / 100) % 60;
  const minutes = Math.floor(total / 6000) % 60;
  const hours = Math.floor(total / 360000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${hours ? `${hours}:` : ''}${pad(minutes)}:${pad(seconds)}.${pad(cs)}`;
}

// ---------- Wellness (personal logs only, no diagnosis) ----------
const EXTRAS_MOODS = ['Very low', 'Low', 'Okay', 'Good', 'Great'];
function extrasWellnessLogs(state) {
  return [...(state?.preferences?.wellnessLogs || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
function extrasWellnessSummary(state, todayKey) {
  const logs = extrasWellnessLogs(state);
  const week = logs.filter((log) => log.date <= todayKey).slice(0, 7);
  const avg = (key) => {
    const values = week.map((log) => Number(log[key]))
      .filter((value) => Number.isFinite(value) && value > 0);
    return values.length
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
      : null;
  };
  return {
    total: logs.length,
    today: logs.find((log) => log.date === todayKey) || null,
    avgSleep: avg('sleepHours'), avgWater: avg('waterGlasses'),
    avgExercise: avg('exerciseMinutes'), avgMood: avg('mood'),
  };
}

// ---------- Inbox quick-capture triage ----------
function extrasInboxItems(state) {
  return [...(state?.preferences?.inboxItems || [])]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// ---------- Global search across every module ----------
function extrasGlobalSearch(state, query) {
  const q = String(query || '').trim().toLocaleLowerCase();
  if (q.length < 2) return [];
  const hits = [];
  const add = (kind, title, detail, tab) => {
    const hay = `${title} ${detail}`.toLocaleLowerCase();
    if (hay.includes(q)) hits.push({ kind, title: String(title || ''), detail: String(detail || ''), tab });
  };
  (state?.subjects || []).forEach((s) => add('Subject', s.name, s.code || s.category || '', 'academics'));
  (state?.homework || []).forEach((t) => add(t.done ? 'Task (done)' : 'Task', t.title, t.subject || t.due || '', 'planner'));
  (state?.events || []).forEach((e) => add('Event', e.title, e.date || '', 'planner'));
  (state?.timetable || []).forEach((t) => add('Class', t.subject || t.title, t.day || '', 'planner'));
  (state?.notes || []).forEach((n) => add('Note', n.title, String(n.body || '').slice(0, 80), 'notes'));
  (state?.goals || []).forEach((g) => add('Goal', g.title, g.category || '', 'goals'));
  (state?.habits || []).forEach((h) => add('Habit', h.name || h.title, '', 'life'));
  (state?.expenses || []).forEach((x) => add('Finance', x.title || x.category, x.amount ?? '', 'life'));
  extrasInboxItems(state).forEach((i) => add('Inbox', i.text, '', 'inbox'));
  extrasWellnessLogs(state).forEach((w) => add('Wellness', `Wellness ${w.date}`, w.note || '', 'wellness'));
  return hits.slice(0, 60);
}

// ---------- Unified Saved (pinned / starred / bookmarked) ----------
function extrasSavedItems(state) {
  const items = [];
  (state?.notes || []).filter((n) => n.pinned)
    .forEach((n) => items.push({ kind: 'Pinned note', title: n.title, detail: String(n.body || '').slice(0, 80), tab: 'notes' }));
  (state?.homework || []).filter((t) => t.starred && !t.done)
    .forEach((t) => items.push({ kind: 'Starred task', title: t.title, detail: t.subject || t.due || '', tab: 'planner' }));
  (state?.goals || []).filter((g) => g.starred)
    .forEach((g) => items.push({ kind: 'Starred goal', title: g.title, detail: g.category || '', tab: 'goals' }));
  return items;
}
