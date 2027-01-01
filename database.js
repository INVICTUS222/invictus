const INVICTUS_STORAGE_KEY = 'invictus_vanilla_db_v1';

const DEFAULT_INVICTUS_DB = {
  // Step 3: a clean personal setup. First run and confirmed reset contain
  // no invented subjects, marks, attendance, tasks, events, goals or XP.
  // Existing IndexedDB/localStorage data is never replaced by these defaults.
  profile: {
    name: 'HARI',
    classDivision: '',
    institution: '',
    academicYear: '',
    educationSystem: '',
    gradingSystem: '',
    // Step 11 profile fields. Empty on a clean setup; never invented.
    focusArea: '',
    bio: '',
    // Step 21 extended profile (optional, migration-safe).
    studentId: '',
    className: '',
    division: '',
    rollNumber: '',
    profileGoal: '',
    selectedSubjectIds: [],
    photoDataUrl: '',
    targetPercentage: 0,
  },
  preferences: {
    darkMode: true,
    remindersEnabled: false,
    // Step 11: false only on a clean setup/reset. Existing users with
    // real data are never forced into onboarding (see profile.js).
    onboardingCompleted: false,
    onboardingCompletedAt: null,
    // Step 21 settings/AI/notification preferences (optional fields
    // in the existing preferences record; no new store/version).
    accent: 'violet',
    language: 'en',
    aiShare: { subjects: false, marks: false, attendance: false, tasks: false, notes: false, habits: false, goals: false, focus: false },
    aiShareConsentVersion: 1,
    aiHistory: [],
    aiMemory: [],
    wellnessLogs: [],
    inboxItems: [],
    financeAccounts: [],
    financeRecurring: [],
    financeSavings: [],
    recycleBin: [],
    recentSections: [],
    favouriteSections: [],
    appLock: null,
    journalLockEnabled: false,
    lastBackupAt: null,
    routines: [], wishlistItems: [], vaultItems: [], debts: [], alarms: [],
    activityHistory: [], dashboardOrder: [],
    notificationPrefs: {
      exams: true, homework: true, deadlines: true, timetable: true,
      study: true, attendance: true, ai: true, habits: true, life: true,
    },
    dashboardWidgets: {},
    // Step 42 global education profile + board requests (additive).
    educationProfile: null,
    boardRequests: [],
  },
  streakDays: 0,
  completedPomodoros: 0,
  points: 0,
  subjects: [],
  timetable: [],
  homework: [],
  events: [],
  goals: [],
  notes: [],
  notifications: [],
  focusSessions: [],
  habits: [],
  expenses: [],
  // Step 37: AI Study System records (materials, generated notes,
  // flashcards, quizzes, tests, solved questions, exam plans,
  // podcasts, conversations, study sessions). Additive only.
  studyItems: [],
};


/*
 * Step 2: local-first IndexedDB storage.
 *
 * Existing screens receive one familiar state object, while durable records
 * live in separate IndexedDB object stores. Writes are validated, serialised,
 * revision-checked inside the write transaction, and committed atomically.
 * Legacy localStorage data is migrated once and then left untouched as an
 * additional recovery source.
 */
const INVICTUS_DB_NAME = 'invictus-db';
// Step 7: version 3 only adds the notes store. The upgrade never clears
// or rewrites existing stores, so all Step 1-6 data is preserved as-is.
// Step 9 adds no store and no version bump: goal targetDate and the
// once-only xpAwarded flags are optional fields inside existing
// records, normalised on load/import so older data/exports keep working.
// Step 10: version 4 only adds focusSessions, habits and expenses
// stores. The upgrade never clears or rewrites existing stores, so
// all Step 1-9 data (including the undated completedPomodoros counter
// and XP total) is preserved exactly. Journal entries reuse the
// existing daily notes, so they need no new store.
// Step 11 adds no store and no version bump: profile focusArea/bio and
// preferences onboardingCompleted/onboardingCompletedAt are optional
// fields inside the existing settings records, normalised on
// load/import so Step 1-10 data and schema 2/3/4 backups keep working.
// Step 21 follows the same rule: extended profile fields, a small
// profile-photo thumbnail, accent/language, AI share toggles, capped
// AI history and notification category preferences are optional
// fields in the existing profile/preferences records. Older data and
// backups load with honest defaults; nothing is invented.
// Step 37: version 5 only ADDS the studyItems store for the AI Study
// System. The upgrade never clears or rewrites existing stores, and
// schema 2/3/4 backups load with studyItems = [] (see import code).
const INVICTUS_DB_VERSION = 5;
const INVICTUS_SCHEMA_VERSION = 5;
const INVICTUS_DATA_STORES = [
  'settings',
  'subjects',
  'assessments',
  'attendanceRecords',
  'chapters',
  'tasks',
  'timetableEntries',
  'events',
  'goals',
  'notes',
  'notifications',
  'focusSessions',
  'habits',
  'expenses',
  'studyItems',
];
const INVICTUS_ALL_STORES = ['meta', ...INVICTUS_DATA_STORES];
const INVICTUS_MAX_STRING_LENGTH = 10000;
const INVICTUS_MAX_RECORD_BYTES = 100000;

let invictusDbPromise = null;
// Step 43: per-account IndexedDB spaces keyed by Firebase UID.
// Guest/legacy space keeps the original database name and data.
let invictusActiveDbName = INVICTUS_DB_NAME;
let invictusAccountUid = null;
let invictusInitPromise = null;
let invictusWriteQueue = Promise.resolve();
let invictusRevision = 0;
let invictusBroadcastChannel = null;
const invictusExternalChangeListeners = new Set();

function invictusClone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function invictusNow() {
  return new Date().toISOString();
}

function invictusMakeId(prefix) {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function invictusIsObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function invictusHasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function invictusCleanString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

// Step 27: DB layer uses the same strict rules as the UI, so an
// imported backup cannot smuggle credentials/query tokens in the AI
// backend URL or corrupt attachment payloads.
function invictusAiBackendUrlValid(value) {
  if (!value) return true;
  if (typeof value !== 'string' || value.length > 300) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.search && !url.hash;
  } catch { return false; }
}
function invictusAttachmentValid(attachment) {
  return invictusIsObject(attachment) &&
    typeof attachment.name === 'string' && attachment.name.length <= 200 &&
    typeof attachment.type === 'string' && attachment.type.length <= 100 &&
    typeof attachment.dataUrl === 'string' &&
    attachment.dataUrl.length <= 9500 &&
    /^data:(image\/(png|jpeg|webp)|text\/plain|application\/pdf);base64,[A-Za-z0-9+/]+={0,2}$/
      .test(attachment.dataUrl);
}

function invictusNormalizeName(value) {
  return invictusCleanString(value).replace(/\s+/g, ' ').toLocaleLowerCase();
}

function invictusValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function invictusValidDateTime(value) {
  return typeof value === 'string' && value.length <= 100 &&
    !Number.isNaN(Date.parse(value));
}

// Step 21 optional-field sanitisers. Invalid optional values in an
// import are rejected (errors), missing values default — so a corrupt
// photo/history can never silently replace good data.
function invictusSanitizeBoolMap(value, keys, path, errors) {
  if (value === undefined) return Object.fromEntries(keys.map((key) => [key, true]));
  if (!invictusIsObject(value)) {
    errors.push(`${path} must be an object of on/off choices.`);
    return Object.fromEntries(keys.map((key) => [key, true]));
  }
  const out = {};
  for (const key of keys) {
    if (value[key] === undefined) out[key] = true;
    else if (typeof value[key] === 'boolean') out[key] = value[key];
    else { errors.push(`${path}.${key} must be true or false.`); out[key] = true; }
  }
  return out;
}

function invictusSanitizeAiHistory(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push('preferences.aiHistory must be a list.');
    return [];
  }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || !['user', 'assistant'].includes(entry.role) ||
        typeof entry.text !== 'string' || !entry.text.trim() ||
        entry.text.length > 400) {
      errors.push(`preferences.aiHistory[${index}] is not a valid saved message.`);
      return;
    }
    out.push({
      id: typeof entry.id === 'string' ? entry.id.slice(0, 100) : '',
      at: typeof entry.at === 'string' ? entry.at.slice(0, 40) : '',
      featureId: typeof entry.featureId === 'string' ? entry.featureId.slice(0, 60) : '',
      role: entry.role,
      text: entry.text.trim().slice(0, 400),
    });
  });
  return out.slice(-30);
}

function invictusSanitizeAiMemory(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.aiMemory must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.text !== 'string' ||
        !entry.text.trim() || entry.text.length > 200) {
      errors.push(`preferences.aiMemory[${index}] is not a valid saved preference.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0, 100) : '',
      at: typeof entry.at === 'string' ? entry.at.slice(0, 40) : '',
      text: entry.text.trim().slice(0, 200) });
  });
  return out.slice(-20);
}
// Step 32: Wellness + Inbox are capped optional preference lists
// (same pattern as aiMemory) — additive, no new store/version, older
// backups load with empty lists and nothing is invented.
function invictusSanitizeWellnessLogs(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.wellnessLogs must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    const num = (v, max) => v === undefined || v === null || v === '' ? null
      : (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max ? Number(v) : undefined);
    if (!invictusIsObject(entry) || !invictusValidDateString(entry.date) ||
        num(entry.sleepHours, 24) === undefined || num(entry.waterGlasses, 50) === undefined ||
        num(entry.exerciseMinutes, 1440) === undefined ||
        !(entry.mood === null || entry.mood === undefined ||
          (Number.isInteger(entry.mood) && entry.mood >= 1 && entry.mood <= 5)) ||
        (entry.note !== undefined && (typeof entry.note !== 'string' || entry.note.length > 500))) {
      errors.push(`preferences.wellnessLogs[${index}] is not a valid wellness log.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0, 100) : '',
      date: entry.date, sleepHours: num(entry.sleepHours, 24),
      mood: entry.mood ?? null, waterGlasses: num(entry.waterGlasses, 50),
      exerciseMinutes: num(entry.exerciseMinutes, 1440),
      note: String(entry.note || '').trim().slice(0, 500) });
  });
  return out.slice(-365);
}
function invictusSanitizeInboxItems(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.inboxItems must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.text !== 'string' ||
        !entry.text.trim() || entry.text.length > 1000) {
      errors.push(`preferences.inboxItems[${index}] is not a valid inbox item.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0, 100) : '',
      text: entry.text.trim().slice(0, 1000),
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt.slice(0, 40) : '' });
  });
  return out.slice(-200);
}

// Step 33: additive preference lists/objects (finance, recycle bin,
// recent/favourite sections, app lock hash, last backup). No new
// store/version; older backups load empty/null and nothing is invented.
// The app-lock PIN itself is never stored — only salt + SHA-256 hash.
function invictusSanitizeFinanceAccounts(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.financeAccounts must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.name !== 'string' || !entry.name.trim() ||
        entry.name.length > 80 || !['cash','bank','wallet','card','other'].includes(entry.type || 'cash') ||
        !Number.isFinite(Number(entry.openingBalance ?? 0)) || Math.abs(Number(entry.openingBalance ?? 0)) > 1e12) {
      errors.push(`preferences.financeAccounts[${index}] is not a valid account.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0,100) : '',
      name: entry.name.trim().slice(0,80), type: entry.type || 'cash',
      openingBalance: Math.round(Number(entry.openingBalance ?? 0)*100)/100,
      archived: entry.archived === true });
  });
  return out.slice(-30);
}
function invictusSanitizeFinanceRecurring(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.financeRecurring must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.title !== 'string' || !entry.title.trim() ||
        entry.title.length > 200 || !['expense','income'].includes(entry.kind || 'expense') ||
        !Number.isFinite(Number(entry.amount)) || Number(entry.amount) <= 0 ||
        typeof entry.category !== 'string' || !entry.category.trim() || entry.category.length > 60 ||
        !Number.isInteger(entry.dayOfMonth) || entry.dayOfMonth < 1 || entry.dayOfMonth > 28 ||
        (entry.lastPostedMonth !== undefined && entry.lastPostedMonth !== null &&
          !/^\d{4}-\d{2}$/.test(entry.lastPostedMonth))) {
      errors.push(`preferences.financeRecurring[${index}] is not a valid recurring entry.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0,100) : '',
      title: entry.title.trim().slice(0,200), kind: entry.kind || 'expense',
      amount: Math.round(Number(entry.amount)*100)/100,
      category: entry.category.trim().slice(0,60),
      accountId: typeof entry.accountId === 'string' ? entry.accountId.slice(0,100) : '',
      dayOfMonth: entry.dayOfMonth, active: entry.active !== false,
      lastPostedMonth: entry.lastPostedMonth || null });
  });
  return out.slice(-100);
}
function invictusSanitizeFinanceSavings(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.financeSavings must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.title !== 'string' || !entry.title.trim() ||
        entry.title.length > 120 || !Number.isFinite(Number(entry.target)) || Number(entry.target) <= 0 ||
        !Number.isFinite(Number(entry.saved ?? 0)) || Number(entry.saved ?? 0) < 0 ||
        (entry.targetDate !== undefined && entry.targetDate !== null && entry.targetDate !== '' &&
          !invictusValidDateString(entry.targetDate))) {
      errors.push(`preferences.financeSavings[${index}] is not a valid savings goal.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0,100) : '',
      title: entry.title.trim().slice(0,120),
      target: Math.round(Number(entry.target)*100)/100,
      saved: Math.round(Number(entry.saved ?? 0)*100)/100,
      targetDate: entry.targetDate || null });
  });
  return out.slice(-50);
}
function invictusSanitizeRecycleBin(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.recycleBin must be a list.'); return []; }
  const kinds = ['task','note','goal','habit','expense','inbox','wellness'];
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || !kinds.includes(entry.kind) ||
        !invictusIsObject(entry.record) ||
        (entry.label !== undefined && (typeof entry.label !== 'string' || entry.label.length > 200))) {
      errors.push(`preferences.recycleBin[${index}] is not a valid recycle item.`); return;
    }
    out.push({ id: typeof entry.id === 'string' ? entry.id.slice(0,140) : '',
      kind: entry.kind, label: String(entry.label || entry.kind).slice(0,200),
      deletedAt: typeof entry.deletedAt === 'string' ? entry.deletedAt.slice(0,40) : '',
      record: invictusClone(entry.record) });
  });
  return out.slice(-100);
}
function invictusSanitizeRecentSections(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push('preferences.recentSections must be a list.'); return []; }
  const out = [];
  value.forEach((entry, index) => {
    if (!invictusIsObject(entry) || typeof entry.id !== 'string' || !entry.id ||
        entry.id.length > 60 || typeof entry.tab !== 'string' || entry.tab.length > 40) {
      errors.push(`preferences.recentSections[${index}] is not valid.`); return;
    }
    out.push({ id: entry.id, label: String(entry.label || entry.id).slice(0,80),
      tab: entry.tab, focusId: String(entry.focusId || '').slice(0,80),
      at: typeof entry.at === 'string' ? entry.at.slice(0,40) : '' });
  });
  return out.slice(0,8);
}
function invictusSanitizeFavouriteSections(value, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !id || id.length > 60)) {
    errors.push('preferences.favouriteSections must be a list of section ids.'); return [];
  }
  return [...new Set(value)].slice(0,12);
}
function invictusSanitizeAppLock(value, errors) {
  if (value === undefined || value === null) return null;
  if (!invictusIsObject(value) || !/^[0-9a-f]{32}$/.test(value.salt || '') ||
      !/^[0-9a-f]{64}$/.test(value.hash || '')) {
    errors.push('preferences.appLock is invalid.'); return null;
  }
  return { salt: value.salt, hash: value.hash };
}

// Step 34 additive preference lists. Caps + strict fields; older
// backups load empty. Vault stores metadata/https links only.
function invictusSanitizeMasterList(value, field, errors, check, map, cap) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push(`preferences.${field} must be a list.`); return []; }
  const out=[];
  value.forEach((e,i)=>{ if(!invictusIsObject(e)||!check(e)){errors.push(`preferences.${field}[${i}] is invalid.`);return;} out.push(map(e)); });
  return out.slice(-cap);
}
const invictusMasterId=(e)=>typeof e.id==='string'?e.id.slice(0,100):'';
const invictusMasterText=(v,n)=>String(v||'').trim().slice(0,n);
function invictusSanitizeRoutines(v,e){return invictusSanitizeMasterList(v,'routines',e,
 x=>['morning','evening','custom'].includes(x.kind)&&invictusMasterText(x.title,120)&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&(!x.doneDates||(Array.isArray(x.doneDates)&&x.doneDates.length<=365&&x.doneDates.every(d=>invictusValidDateString(d)))),
 x=>({id:invictusMasterId(x),kind:x.kind,title:invictusMasterText(x.title,120),time:x.time||'',note:invictusMasterText(x.note,300),doneDates:[...new Set(x.doneDates||[])].sort()}),100);}
function invictusSanitizeWishlist(v,e){return invictusSanitizeMasterList(v,'wishlistItems',e,
 x=>invictusMasterText(x.title,160)&&Number.isFinite(Number(x.cost??0))&&Number(x.cost??0)>=0&&Number(x.cost??0)<=1e12,
 x=>({id:invictusMasterId(x),title:invictusMasterText(x.title,160),cost:Math.round(Number(x.cost??0)*100)/100,priority:[1,2,3].includes(x.priority)?x.priority:2,note:invictusMasterText(x.note,300),bought:x.bought===true}),100);}
function invictusSanitizeVault(v,e){return invictusSanitizeMasterList(v,'vaultItems',e,
 x=>invictusMasterText(x.title,160)&&(!x.url||(()=>{try{const u=new URL(x.url);return u.protocol==='https:'&&!u.username&&!u.password&&x.url.length<=500;}catch{return false;}})()),
 x=>({id:invictusMasterId(x),title:invictusMasterText(x.title,160),category:invictusMasterText(x.category,60)||'Document',location:invictusMasterText(x.location,200),url:String(x.url||'').slice(0,500),note:invictusMasterText(x.note,300),expiry:invictusValidDateString(x.expiry)?x.expiry:null}),100);}
function invictusSanitizeDebts(v,e){return invictusSanitizeMasterList(v,'debts',e,
 x=>invictusMasterText(x.person,120)&&['i-owe','owed-to-me'].includes(x.direction)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0&&Number.isFinite(Number(x.paid??0))&&Number(x.paid??0)>=0,
 x=>({id:invictusMasterId(x),person:invictusMasterText(x.person,120),direction:x.direction,amount:Math.round(Number(x.amount)*100)/100,paid:Math.round(Number(x.paid??0)*100)/100,dueDate:invictusValidDateString(x.dueDate)?x.dueDate:null,note:invictusMasterText(x.note,300),settled:x.settled===true}),100);}
function invictusSanitizeAlarms(v,e){return invictusSanitizeMasterList(v,'alarms',e,
 x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time||'')&&invictusMasterText(x.label||'Alarm',120),
 x=>({id:invictusMasterId(x),time:x.time,label:invictusMasterText(x.label||'Alarm',120),enabled:x.enabled!==false}),50);}
function invictusSanitizeActivity(v,e){return invictusSanitizeMasterList(v,'activityHistory',e,
 x=>invictusMasterText(x.text,200),
 x=>({id:invictusMasterId(x),text:invictusMasterText(x.text,200),at:typeof x.at==='string'?x.at.slice(0,40):''}),200);}
function invictusSanitizeDashboardOrder(v,e){
 if(v===undefined)return[]; const ids=['focus','stats','next','average','counters','watch','ai','homework','grades','life'];
 if(!Array.isArray(v)||v.some(id=>!ids.includes(id))){e.push('preferences.dashboardOrder is invalid.');return[];}
 return [...new Set(v)];}
function invictusPhotoDataUrlValid(value) {
  return typeof value === 'string' && value.length <= 9500 &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function invictusError(message, code = 'INVICTUS_DB_ERROR', details) {
  const error = new Error(message);
  error.code = code;
  if (details !== undefined) error.details = details;
  return error;
}

function invictusEmptySnapshot() {
  return Object.fromEntries(INVICTUS_DATA_STORES.map((store) => [store, []]));
}

function invictusSortRecords(records) {
  return [...records].sort((a, b) => {
    const orderA = Number.isFinite(a.sortOrder) ? a.sortOrder : 0;
    const orderB = Number.isFinite(b.sortOrder) ? b.sortOrder : 0;
    return orderA - orderB || String(a.id).localeCompare(String(b.id));
  });
}

function invictusWithSortOrder(snapshot) {
  const next = invictusClone(snapshot);
  for (const store of INVICTUS_DATA_STORES) {
    next[store] = (next[store] || []).map((record, index) => ({
      ...record,
      sortOrder: index,
    }));
  }
  return next;
}

function invictusCanonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => invictusCanonicalStringify(item)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) =>
    `${JSON.stringify(key)}:${invictusCanonicalStringify(value[key])}`).join(',')}}`;
}

async function invictusChecksum(value) {
  const text = invictusCanonicalStringify(value);
  if (globalThis.crypto?.subtle && typeof TextEncoder === 'function') {
    const digest = await globalThis.crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(text)
    );
    return `sha256:${[...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  }
  // Deterministic fallback for older browsers. This is an integrity check,
  // not a security signature.
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `fnv1a:${hash.toString(16).padStart(8, '0')}:${text.length}`;
}

function invictusValidateJsonSafe(value, path, errors, depth = 0) {
  if (depth > 12) {
    errors.push(`${path} is nested too deeply.`);
    return;
  }
  if (typeof value === 'string') {
    if (value.length > INVICTUS_MAX_STRING_LENGTH) {
      errors.push(`${path} is longer than ${INVICTUS_MAX_STRING_LENGTH} characters.`);
    }
    return;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) errors.push(`${path} must be a finite number.`);
    return;
  }
  if (value === null || typeof value === 'boolean') return;
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      invictusValidateJsonSafe(item, `${path}[${index}]`, errors, depth + 1));
    return;
  }
  if (invictusIsObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) {
        errors.push(`${path} contains unsafe key "${key}".`);
        continue;
      }
      invictusValidateJsonSafe(item, `${path}.${key}`, errors, depth + 1);
    }
    return;
  }
  errors.push(`${path} contains an unsupported value.`);
}

function invictusValidateSettings(snapshot, errors) {
  const byId = new Map(snapshot.settings.map((setting) => [setting.id, setting]));
  for (const required of ['profile', 'preferences', 'progress']) {
    if (!byId.has(required)) errors.push(`Missing ${required} settings.`);
  }
  if (errors.length) return;

  const profile = byId.get('profile').value;
  if (!invictusIsObject(profile)) {
    errors.push('Profile settings must be an object.');
  } else {
    for (const field of [
      'name', 'classDivision', 'institution', 'academicYear',
      'educationSystem', 'gradingSystem',
    ]) {
      if (typeof profile[field] !== 'string') {
        errors.push(`Profile ${field} must be text.`);
      }
    }
    // Step 11 fields are optional in older saved data, but when present
    // they must be text of a sane length.
    for (const field of ['focusArea', 'bio']) {
      if (profile[field] !== undefined &&
          (typeof profile[field] !== 'string' || profile[field].length > 1000)) {
        errors.push(`Profile ${field} must be short text.`);
      }
    }
    for (const field of ['studentId', 'className', 'division', 'rollNumber', 'profileGoal']) {
      if (profile[field] !== undefined &&
          (typeof profile[field] !== 'string' || profile[field].length > 300)) {
        errors.push(`Profile ${field} must be short text.`);
      }
    }
    if (profile.selectedSubjectIds !== undefined &&
        (!Array.isArray(profile.selectedSubjectIds) ||
         profile.selectedSubjectIds.length > 100 ||
         profile.selectedSubjectIds.some((id) =>
           typeof id !== 'string' || id.length > 100))) {
      errors.push('Profile selectedSubjectIds must be a list of subject ids.');
    }
    if (profile.photoDataUrl !== undefined && profile.photoDataUrl !== '' &&
        !invictusPhotoDataUrlValid(profile.photoDataUrl)) {
      errors.push('Profile photoDataUrl must be a small PNG/JPEG/WebP thumbnail.');
    }
    if (!invictusCleanString(profile.name)) errors.push('Profile name must not be empty.');
    if (!Number.isFinite(profile.targetPercentage) ||
        profile.targetPercentage < 0 || profile.targetPercentage > 100) {
      errors.push('Profile targetPercentage must be between 0 and 100.');
    }
  }

  const preferences = byId.get('preferences').value;
  if (!invictusIsObject(preferences)) {
    errors.push('Preferences must be an object.');
  } else {
    for (const field of ['darkMode', 'remindersEnabled']) {
      if (typeof preferences[field] !== 'boolean') {
        errors.push(`Preference ${field} must be true or false.`);
      }
    }
    if (preferences.budgetMonthlyLimit !== null &&
        preferences.budgetMonthlyLimit !== undefined &&
        (!Number.isFinite(preferences.budgetMonthlyLimit) ||
         preferences.budgetMonthlyLimit <= 0)) {
      errors.push('Preference budgetMonthlyLimit must be above zero, or not set.');
    }
    if (preferences.onboardingCompleted !== undefined &&
        typeof preferences.onboardingCompleted !== 'boolean') {
      errors.push('Preference onboardingCompleted must be true or false.');
    }
    if (preferences.onboardingCompletedAt !== undefined &&
        preferences.onboardingCompletedAt !== null &&
        !invictusValidDateTime(preferences.onboardingCompletedAt)) {
      errors.push('Preference onboardingCompletedAt must be a date/time or not set.');
    }
    if (preferences.accent !== undefined &&
        !['violet', 'royal', 'lavender', 'magenta', 'deep'].includes(preferences.accent)) {
      errors.push('Preference accent is not a known purple accent.');
    }
    if (preferences.language !== undefined &&
        !['en', 'hi', 'mr'].includes(preferences.language)) {
      errors.push('Preference language is not a known language preference.');
    }
    for (const [field, keys] of [
      ['aiShare', ['subjects', 'marks', 'attendance', 'tasks', 'notes', 'habits', 'goals', 'focus']],
      ['notificationPrefs', ['exams', 'homework', 'deadlines', 'timetable', 'study', 'attendance', 'ai', 'habits', 'life']],
      ['dashboardWidgets', ['focus', 'stats', 'next', 'average', 'counters', 'watch', 'ai', 'homework', 'grades', 'life']],
    ]) {
      if (preferences[field] !== undefined &&
          (!invictusIsObject(preferences[field]) ||
           keys.some((key) => preferences[field][key] !== undefined &&
             typeof preferences[field][key] !== 'boolean'))) {
        errors.push(`Preference ${field} must be on/off choices.`);
      }
    }
    if (preferences.aiBackendUrl !== undefined &&
        !invictusAiBackendUrlValid(preferences.aiBackendUrl)) {
      errors.push('Preference aiBackendUrl must be an HTTPS URL without username, password, query or fragment, or empty.');
    }
    if (preferences.aiHistory !== undefined &&
        (!Array.isArray(preferences.aiHistory) || preferences.aiHistory.length > 30 ||
         preferences.aiHistory.some((entry) => !invictusIsObject(entry) ||
           !['user', 'assistant'].includes(entry.role) ||
           typeof entry.text !== 'string' || entry.text.length > 400))) {
      errors.push('Preference aiHistory must be at most 30 short saved messages.');
    }
    if (preferences.aiMemory !== undefined &&
        (!Array.isArray(preferences.aiMemory) || preferences.aiMemory.length > 20 ||
         preferences.aiMemory.some((entry) => !invictusIsObject(entry) ||
           typeof entry.text !== 'string' || entry.text.length > 200))) {
      errors.push('Preference aiMemory must be at most 20 short saved preferences.');
    }
    if (preferences.wellnessLogs !== undefined &&
        (!Array.isArray(preferences.wellnessLogs) || preferences.wellnessLogs.length > 365)) {
      errors.push('Preference wellnessLogs must be at most 365 logs.');
    }
    if (preferences.inboxItems !== undefined &&
        (!Array.isArray(preferences.inboxItems) || preferences.inboxItems.length > 200)) {
      errors.push('Preference inboxItems must be at most 200 items.');
    }
    for (const [field, cap] of [['financeAccounts',30],['financeRecurring',100],
        ['financeSavings',50],['recycleBin',100],['recentSections',8],
        ['favouriteSections',12],['routines',100],['wishlistItems',100],['vaultItems',100],['debts',100],['alarms',50],['activityHistory',200],['dashboardOrder',10]]) {
      if (preferences[field] !== undefined &&
          (!Array.isArray(preferences[field]) || preferences[field].length > cap)) {
        errors.push(`Preference ${field} must be at most ${cap} items.`);
      }
    }
    if (preferences.journalLockEnabled !== undefined &&
        typeof preferences.journalLockEnabled !== 'boolean') {
      errors.push('Preference journalLockEnabled must be true or false.');
    }
    if (preferences.lastBackupAt !== undefined && preferences.lastBackupAt !== null &&
        !invictusValidDateTime(preferences.lastBackupAt)) {
      errors.push('Preference lastBackupAt must be a date/time or not set.');
    }
    if (preferences.aiShareConsentVersion !== undefined &&
        preferences.aiShareConsentVersion !== 1) {
      errors.push('Preference aiShareConsentVersion is invalid.');
    }
    // Step 42: education profile (max 6 subjects enforced on save).
    if (preferences.educationProfile !== undefined &&
        preferences.educationProfile !== null) {
      const ep = preferences.educationProfile;
      if (!invictusIsObject(ep) ||
          ['countryCode','countryName','region','city','boardId','boardName','boardAbbreviation','boardStatus','level','grade','academicYear','stream','curriculum','medium','qualification']
            .some((f) => ep[f] !== undefined &&
              (typeof ep[f] !== 'string' || ep[f].length > 300)) ||
          !Array.isArray(ep.subjects) || ep.subjects.length > 6 ||
          ep.subjects.some((s) => !invictusIsObject(s) ||
            typeof s.name !== 'string' || !s.name.trim() ||
            s.name.length > 120)) {
        errors.push('Preference educationProfile is invalid (maximum 6 subjects).');
      }
    }
    if (preferences.boardRequests !== undefined &&
        (!Array.isArray(preferences.boardRequests) ||
         preferences.boardRequests.length > 50)) {
      errors.push('Preference boardRequests must be at most 50 items.');
    }
    // Step 28: subject combination (optional; older data has none).
    if (preferences.subjectCombination !== undefined) {
      const combo = preferences.subjectCombination;
      if (!invictusIsObject(combo) ||
          ['country', 'board', 'institution', 'level', 'stream', 'academicYear']
            .some((f) => combo[f] !== undefined &&
              (typeof combo[f] !== 'string' || combo[f].length > 300)) ||
          (combo.subjectIds !== undefined &&
            (!Array.isArray(combo.subjectIds) || combo.subjectIds.length > 200 ||
             combo.subjectIds.some((id) => typeof id !== 'string' || id.length > 100))) ||
          (combo.history !== undefined &&
            (!Array.isArray(combo.history) || combo.history.length > 20))) {
        errors.push('Preference subjectCombination is invalid.');
      }
    }
  }

  const progress = byId.get('progress').value;
  if (!invictusIsObject(progress)) {
    errors.push('Progress settings must be an object.');
  } else {
    for (const field of ['streakDays', 'completedPomodoros', 'points']) {
      if (!Number.isFinite(progress[field]) || progress[field] < 0) {
        errors.push(`Progress ${field} must be a non-negative number.`);
      }
    }
  }

  const archive = byId.get('legacyArchive');
  if (archive && !invictusIsObject(archive.value)) {
    errors.push('Legacy archive settings must be an object.');
  }
}

function invictusValidateSnapshot(snapshot) {
  const errors = [];
  if (!invictusIsObject(snapshot)) return ['Database snapshot must be an object.'];

  for (const store of INVICTUS_DATA_STORES) {
    if (!Array.isArray(snapshot[store])) {
      errors.push(`${store} must be an array.`);
      continue;
    }
    const ids = new Set();
    snapshot[store].forEach((record, index) => {
      if (!invictusIsObject(record)) {
        errors.push(`${store}[${index}] must be an object.`);
        return;
      }
      invictusValidateJsonSafe(record, `${store}[${index}]`, errors);
      try {
        if (JSON.stringify(record).length > INVICTUS_MAX_RECORD_BYTES) {
          errors.push(`${store}[${index}] is too large.`);
        }
      } catch {
        errors.push(`${store}[${index}] is not JSON-safe.`);
      }
      if (!invictusCleanString(record.id)) {
        errors.push(`${store}[${index}] is missing an id.`);
      } else if (ids.has(record.id)) {
        errors.push(`${store} contains duplicate id "${record.id}".`);
      } else {
        ids.add(record.id);
      }
    });
  }
  if (errors.length) return errors;

  const subjectIds = new Set(snapshot.subjects.map((subject) => subject.id));
  const subjectNames = new Map();
  for (const subject of snapshot.subjects) {
    const name = invictusCleanString(subject.name);
    const normalized = invictusNormalizeName(name);
    if (!name) errors.push(`Subject "${subject.id}" is missing a name.`);
    if (subject.normalizedName !== normalized) {
      errors.push(`Subject "${name || subject.id}" has an invalid normalized name.`);
    }
    if (subjectNames.has(normalized)) errors.push(`Duplicate subject name "${name}".`);
    else subjectNames.set(normalized, subject.id);
    if (typeof subject.note !== 'string') {
      errors.push(`Subject "${name || subject.id}" note must be text.`);
    }
    for (const field of ['attendanceBaselineAttended', 'attendanceBaselineTotal']) {
      if (!Number.isFinite(subject[field]) || subject[field] < 0) {
        errors.push(`Subject "${name || subject.id}" has an invalid ${field}.`);
      }
    }
    for (const field of ['code', 'category', 'teacher', 'description']) {
      if (subject[field] !== undefined &&
          (typeof subject[field] !== 'string' || subject[field].length > 500)) {
        errors.push(`Subject "${name || subject.id}" ${field} must be short text.`);
      }
    }
    if (subject.archived !== undefined && typeof subject.archived !== 'boolean') {
      errors.push(`Subject "${name || subject.id}" archived must be true or false.`);
    }
    if (subject.credits !== undefined &&
        (!Number.isFinite(subject.credits) || subject.credits < 0 || subject.credits > 30)) {
      errors.push(`Subject "${name || subject.id}" credits must be 0-30.`);
    }
    // Step 28 subject-combination fields (all optional).
    for (const field of ['stream', 'board', 'classYear', 'semester', 'examType', 'academicYear']) {
      if (subject[field] !== undefined &&
          (typeof subject[field] !== 'string' || subject[field].length > 300)) {
        errors.push(`Subject "${name || subject.id}" ${field} must be short text.`);
      }
    }
    if (subject.selectionType !== undefined &&
        !['compulsory', 'optional', 'elective'].includes(subject.selectionType)) {
      errors.push(`Subject "${name || subject.id}" selectionType is invalid.`);
    }
    for (const field of ['maxMarks', 'passMarks', 'targetMarks']) {
      if (subject[field] !== undefined && subject[field] !== null &&
          (!Number.isFinite(subject[field]) || subject[field] < 0 || subject[field] > 100000)) {
        errors.push(`Subject "${name || subject.id}" ${field} must be 0-100000.`);
      }
    }
    if (Number.isFinite(subject.maxMarks) && Number.isFinite(subject.passMarks) &&
        subject.passMarks > subject.maxMarks) {
      errors.push(`Subject "${name || subject.id}" passing marks cannot exceed maximum marks.`);
    }
    if (subject.attendanceBaselineAttended > subject.attendanceBaselineTotal) {
      errors.push(`Subject "${name || subject.id}" attended more baseline classes than were held.`);
    }
  }

  const requireSubject = (store, record) => {
    if (!subjectIds.has(record.subjectId)) {
      errors.push(`${store} record "${record.id}" references a missing subject.`);
    }
  };
  const optionalSubject = (store, record) => {
    if (record.subjectId !== null && record.subjectId !== undefined &&
        !subjectIds.has(record.subjectId)) {
      errors.push(`${store} record "${record.id}" references a missing subject.`);
    }
  };

  for (const assessment of snapshot.assessments) {
    requireSubject('assessments', assessment);
    if (!invictusCleanString(assessment.exam)) {
      errors.push(`Assessment "${assessment.id}" is missing a name.`);
    }
    if (!Number.isFinite(assessment.max) || assessment.max <= 0) {
      errors.push(`Assessment "${assessment.id}" must have a maximum score above zero.`);
    }
    if (!Number.isFinite(assessment.score) || assessment.score < 0 ||
        assessment.score > assessment.max) {
      errors.push(`Assessment "${assessment.id}" has a score outside its allowed range.`);
    }
    if (assessment.date !== null && assessment.date !== undefined &&
        !invictusValidDateString(assessment.date)) {
      errors.push(`Assessment "${assessment.id}" has an invalid date.`);
    }
    if (assessment.type !== undefined &&
        !['theory', 'practical', 'internal', 'external', 'assignment', 'custom'].includes(assessment.type)) {
      errors.push(`Assessment "${assessment.id}" has an invalid type.`);
    }
    if (assessment.weight !== undefined &&
        (!Number.isFinite(assessment.weight) || assessment.weight <= 0 || assessment.weight > 100)) {
      errors.push(`Assessment "${assessment.id}" weight must be above 0 and at most 100.`);
    }
  }

  const attendanceKeys = new Set();
  for (const record of snapshot.attendanceRecords) {
    requireSubject('attendanceRecords', record);
    if (!['present', 'absent', 'cancelled', 'leave'].includes(record.status)) {
      errors.push(`Attendance record "${record.id}" has an invalid status.`);
    }
    if (!invictusValidDateString(record.date)) {
      errors.push(`Attendance record "${record.id}" must have a valid date.`);
    }
    const key = `${record.subjectId}\u0000${record.date}`;
    if (attendanceKeys.has(key)) {
      errors.push(`Duplicate attendance record for subject "${record.subjectId}" on ${record.date}.`);
    }
    attendanceKeys.add(key);
  }

  for (const chapter of snapshot.chapters) {
    requireSubject('chapters', chapter);
    if (!invictusCleanString(chapter.title)) {
      errors.push(`Chapter "${chapter.id}" is missing a title.`);
    }
    if (typeof chapter.tough !== 'boolean' || typeof chapter.done !== 'boolean') {
      errors.push(`Chapter "${chapter.id}" tough/done values must be true or false.`);
    }
    if (chapter.xpAwarded !== null && chapter.xpAwarded !== undefined &&
        typeof chapter.xpAwarded !== 'boolean') {
      errors.push(`Chapter "${chapter.id}" xpAwarded must be true or false.`);
    }
  }

  for (const task of snapshot.tasks) {
    optionalSubject('tasks', task);
    if (!invictusCleanString(task.title)) errors.push(`Task "${task.id}" is missing a title.`);
    if (typeof task.subject !== 'string' || typeof task.due !== 'string') {
      errors.push(`Task "${task.id}" subject/due values must be text.`);
    }
    if (!['Low', 'Medium', 'High'].includes(task.priority)) {
      errors.push(`Task "${task.id}" has an invalid priority.`);
    }
    if (typeof task.done !== 'boolean') errors.push(`Task "${task.id}" done must be true or false.`);
    if (task.dueDate !== null && task.dueDate !== undefined &&
        !invictusValidDateString(task.dueDate)) {
      errors.push(`Task "${task.id}" has an invalid due date.`);
    }
    if (task.reminderAt !== null && task.reminderAt !== undefined &&
        !invictusValidDateTime(task.reminderAt)) {
      errors.push(`Task "${task.id}" has an invalid reminder time.`);
    }
    if (task.completedAt !== null && task.completedAt !== undefined &&
        !invictusValidDateTime(task.completedAt)) {
      errors.push(`Task "${task.id}" has an invalid completion time.`);
    }
    if (task.xpAwarded !== null && task.xpAwarded !== undefined &&
        typeof task.xpAwarded !== 'boolean') {
      errors.push(`Task "${task.id}" xpAwarded must be true or false.`);
    }
    if (task.kind !== null && task.kind !== undefined &&
        !['task', 'homework', 'deadline', 'assignment'].includes(task.kind)) {
      errors.push(`Task "${task.id}" has an invalid kind.`);
    }
    if (task.starred !== null && task.starred !== undefined &&
        typeof task.starred !== 'boolean') {
      errors.push(`Task "${task.id}" starred must be true or false.`);
    }
    if (task.dueTime !== null && task.dueTime !== undefined &&
        (typeof task.dueTime !== 'string' ||
         !/^([01]\d|2[0-3]):[0-5]\d$/.test(task.dueTime))) {
      errors.push(`Task "${task.id}" has an invalid due time.`);
    }
    if (task.recurrence !== undefined && task.recurrence !== null &&
        !['none', 'daily', 'weekly', 'monthly'].includes(task.recurrence)) {
      errors.push(`Task "${task.id}" has an invalid recurrence.`);
    }
    if (task.attachment !== undefined && task.attachment !== null &&
        !invictusAttachmentValid(task.attachment)) {
      errors.push(`Task "${task.id}" attachment must be a tiny local image/text/PDF file.`);
    }
    if (task.subtasks !== null && task.subtasks !== undefined) {
      if (!Array.isArray(task.subtasks)) {
        errors.push(`Task "${task.id}" subtasks must be a list.`);
      } else {
        const subtaskIds = new Set();
        for (const subtask of task.subtasks) {
          if (!invictusIsObject(subtask) || !invictusCleanString(subtask.id) ||
              !invictusCleanString(subtask.title) ||
              typeof subtask.done !== 'boolean' ||
              (subtask.xpAwarded !== null && subtask.xpAwarded !== undefined &&
               typeof subtask.xpAwarded !== 'boolean')) {
            errors.push(`Task "${task.id}" has an invalid subtask.`);
            break;
          }
          if (subtaskIds.has(subtask.id)) {
            errors.push(`Task "${task.id}" has duplicate subtask ids.`);
            break;
          }
          subtaskIds.add(subtask.id);
        }
      }
    }
  }

  for (const entry of snapshot.timetableEntries) {
    optionalSubject('timetableEntries', entry);
    if (!invictusCleanString(entry.title)) {
      errors.push(`Timetable entry "${entry.id}" is missing a title.`);
    }
    if (typeof entry.time !== 'string' || typeof entry.tag !== 'string') {
      errors.push(`Timetable entry "${entry.id}" time/tag values must be text.`);
    }
    if (entry.dayOfWeek !== null && entry.dayOfWeek !== undefined &&
        (!Number.isInteger(entry.dayOfWeek) || entry.dayOfWeek < 0 || entry.dayOfWeek > 6)) {
      errors.push(`Timetable entry "${entry.id}" has an invalid weekday.`);
    }
    for (const field of ['startTime', 'endTime']) {
      if (entry[field] !== null && entry[field] !== undefined &&
          (typeof entry[field] !== 'string' ||
           !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry[field]))) {
        errors.push(`Timetable entry "${entry.id}" has an invalid ${field}.`);
      }
    }
    if (entry.date !== null && entry.date !== undefined &&
        !invictusValidDateString(entry.date)) {
      errors.push(`Timetable entry "${entry.id}" has an invalid date.`);
    }
    for (const field of ['room', 'teacher']) {
      if (entry[field] !== undefined &&
          (typeof entry[field] !== 'string' || entry[field].length > 120)) {
        errors.push(`Timetable entry "${entry.id}" ${field} must be short text.`);
      }
    }
    if (entry.kind !== undefined && !['class', 'break'].includes(entry.kind)) {
      errors.push(`Timetable entry "${entry.id}" has an invalid kind.`);
    }
    if (entry.recurrence !== undefined &&
        !['weekly', 'once', 'daily'].includes(entry.recurrence)) {
      errors.push(`Timetable entry "${entry.id}" has an invalid recurrence.`);
    }
  }

  for (const event of snapshot.events) {
    if (!invictusCleanString(event.title)) errors.push(`Event "${event.id}" is missing a title.`);
    if (typeof event.date !== 'string' || typeof event.type !== 'string') {
      errors.push(`Event "${event.id}" date/type values must be text.`);
    }
    for (const field of ['startTime', 'endTime']) {
      if (event[field] !== null && event[field] !== undefined &&
          (typeof event[field] !== 'string' ||
           !/^([01]\d|2[0-3]):[0-5]\d$/.test(event[field]))) {
        errors.push(`Event "${event.id}" has an invalid ${field}.`);
      }
    }
  }

  for (const goal of snapshot.goals) {
    if (!invictusCleanString(goal.title)) errors.push(`Goal "${goal.id}" is missing a title.`);
    if (!Number.isFinite(goal.target) || goal.target <= 0) {
      errors.push(`Goal "${goal.id}" must have a target above zero.`);
    }
    if (!Number.isFinite(goal.current) || goal.current < 0) {
      errors.push(`Goal "${goal.id}" has invalid progress.`);
    }
    if (goal.unit !== null && goal.unit !== undefined && typeof goal.unit !== 'string') {
      errors.push(`Goal "${goal.id}" unit must be text.`);
    }
    if (goal.targetDate !== null && goal.targetDate !== undefined &&
        !invictusValidDateString(goal.targetDate)) {
      errors.push(`Goal "${goal.id}" has an invalid target date.`);
    }
    if (goal.xpAwarded !== null && goal.xpAwarded !== undefined &&
        typeof goal.xpAwarded !== 'boolean') {
      errors.push(`Goal "${goal.id}" xpAwarded must be true or false.`);
    }
    if (goal.category !== undefined &&
        (typeof goal.category !== 'string' || goal.category.length > 60)) {
      errors.push(`Goal "${goal.id}" category must be short text.`);
    }
  }

  for (const note of snapshot.notes) {
    optionalSubject('notes', note);
    if (typeof note.title !== 'string' || typeof note.body !== 'string') {
      errors.push(`Note "${note.id}" title/body values must be text.`);
    } else if (!invictusCleanString(note.title) && !invictusCleanString(note.body)) {
      errors.push(`Note "${note.id}" needs a title or body text.`);
    }
    if (!Array.isArray(note.tags) ||
        note.tags.some((tag) => typeof tag !== 'string' || !invictusCleanString(tag))) {
      errors.push(`Note "${note.id}" tags must be a list of text tags.`);
    } else if (note.tags.length > 10) {
      errors.push(`Note "${note.id}" has more than 10 tags.`);
    }
    if (typeof note.pinned !== 'boolean') {
      errors.push(`Note "${note.id}" pinned must be true or false.`);
    }
    if (!['note', 'daily', 'quick'].includes(note.kind)) {
      errors.push(`Note "${note.id}" has an invalid kind.`);
    }
    if (note.date !== null && note.date !== undefined &&
        !invictusValidDateString(note.date)) {
      errors.push(`Note "${note.id}" has an invalid date.`);
    }
    if (note.attachment !== undefined && note.attachment !== null &&
        !invictusAttachmentValid(note.attachment)) {
      errors.push(`Note "${note.id}" attachment must be a tiny local image/text/PDF file.`);
    }
    if (note.kind === 'daily' && !invictusValidDateString(note.date)) {
      errors.push(`Daily note "${note.id}" must have a valid date.`);
    }
  }

  for (const session of snapshot.focusSessions) {
    optionalSubject('focusSessions', session);
    if (!['focus', 'shortBreak', 'longBreak'].includes(session.mode)) {
      errors.push(`Focus session "${session.id}" has an invalid mode.`);
    }
    if (!['completed', 'partial'].includes(session.status)) {
      errors.push(`Focus session "${session.id}" has an invalid status.`);
    }
    if (typeof session.label !== 'string') {
      errors.push(`Focus session "${session.id}" label must be text.`);
    }
    if (!Number.isFinite(session.plannedSeconds) ||
        session.plannedSeconds < 60 || session.plannedSeconds > 10800) {
      errors.push(`Focus session "${session.id}" has an invalid planned duration.`);
    }
    if (!Number.isFinite(session.durationSeconds) ||
        session.durationSeconds <= 0 ||
        session.durationSeconds > session.plannedSeconds) {
      errors.push(`Focus session "${session.id}" has an invalid duration.`);
    }
    if (session.mode !== 'focus' && session.plannedSeconds > 3600) {
      errors.push(`Focus session "${session.id}" break is longer than 60 minutes.`);
    }
    if (!invictusValidDateString(session.date)) {
      errors.push(`Focus session "${session.id}" must have a valid date.`);
    }
    for (const field of ['startedAt', 'endedAt']) {
      if (session[field] !== null && session[field] !== undefined &&
          !invictusValidDateTime(session[field])) {
        errors.push(`Focus session "${session.id}" has an invalid ${field}.`);
      }
    }
    if (session.xpAwarded !== null && session.xpAwarded !== undefined &&
        typeof session.xpAwarded !== 'boolean') {
      errors.push(`Focus session "${session.id}" xpAwarded must be true or false.`);
    }
  }

  for (const habit of snapshot.habits) {
    if (!invictusCleanString(habit.title)) {
      errors.push(`Habit "${habit.id}" is missing a title.`);
    }
    if (typeof habit.note !== 'string') {
      errors.push(`Habit "${habit.id}" note must be text.`);
    }
    if (!Number.isInteger(habit.targetDaysPerWeek) ||
        habit.targetDaysPerWeek < 1 || habit.targetDaysPerWeek > 7) {
      errors.push(`Habit "${habit.id}" target must be 1-7 days a week.`);
    }
    if (typeof habit.archived !== 'boolean') {
      errors.push(`Habit "${habit.id}" archived must be true or false.`);
    }
    if (!Array.isArray(habit.checkIns) ||
        habit.checkIns.some((dateKey) => !invictusValidDateString(dateKey))) {
      errors.push(`Habit "${habit.id}" check-ins must be valid dates.`);
    } else if (new Set(habit.checkIns).size !== habit.checkIns.length) {
      errors.push(`Habit "${habit.id}" has duplicate check-in dates.`);
    }
  }

  for (const expense of snapshot.expenses) {
    if (!['expense', 'income'].includes(expense.kind)) {
      errors.push(`Expense "${expense.id}" has an invalid kind.`);
    }
    if (!invictusCleanString(expense.title)) {
      errors.push(`Expense "${expense.id}" is missing a title.`);
    }
    if (!Number.isFinite(expense.amount) || expense.amount <= 0) {
      errors.push(`Expense "${expense.id}" amount must be above zero.`);
    }
    if (!invictusCleanString(expense.category)) {
      errors.push(`Expense "${expense.id}" is missing a category.`);
    }
    if (!invictusValidDateString(expense.date)) {
      errors.push(`Expense "${expense.id}" must have a valid date.`);
    }
    if (typeof expense.note !== 'string') {
      errors.push(`Expense "${expense.id}" note must be text.`);
    }
  }

  for (const notification of snapshot.notifications) {
    if (typeof notification.text !== 'string') {
      errors.push(`Notification "${notification.id}" text must be text.`);
    }
    if (typeof notification.read !== 'boolean') {
      errors.push(`Notification "${notification.id}" read must be true or false.`);
    }
  }

  invictusValidateSettings(snapshot, errors);
  return errors;
}

function invictusAssertValidSnapshot(snapshot) {
  const errors = invictusValidateSnapshot(snapshot);
  if (errors.length) {
    throw invictusError(
      `INVICTUS data validation failed: ${errors.join(' ')}`,
      'VALIDATION_FAILED',
      errors
    );
  }
}

function invictusConversionError(errors) {
  return invictusError(
    `INVICTUS data validation failed: ${errors.join(' ')}`,
    'VALIDATION_FAILED',
    errors
  );
}

function invictusRequireArray(input, field, errors, { optional = false } = {}) {
  if (!invictusHasOwn(input, field)) {
    if (!optional) errors.push(`${field} is missing.`);
    return [];
  }
  if (!Array.isArray(input[field])) {
    errors.push(`${field} must be an array.`);
    return [];
  }
  input[field].forEach((record, index) => {
    if (!invictusIsObject(record)) errors.push(`${field}[${index}] must be an object.`);
  });
  return input[field];
}

function invictusRequireObject(input, field, errors) {
  if (!invictusHasOwn(input, field) || !invictusIsObject(input[field])) {
    errors.push(`${field} must be an object.`);
    return {};
  }
  return input[field];
}

function invictusStrictString(record, field, path, errors, {
  required = false,
  fallback = undefined,
} = {}) {
  if (!invictusHasOwn(record, field) || record[field] === undefined) {
    if (required) errors.push(`${path}.${field} is missing.`);
    return fallback;
  }
  if (typeof record[field] !== 'string') {
    errors.push(`${path}.${field} must be text.`);
    return fallback;
  }
  const value = record[field].trim();
  if (required && !value) errors.push(`${path}.${field} must not be empty.`);
  return value;
}

function invictusStrictNumber(record, field, path, errors, {
  required = false,
  fallback = undefined,
  min = undefined,
  max = undefined,
} = {}) {
  if (!invictusHasOwn(record, field) || record[field] === undefined) {
    if (required) errors.push(`${path}.${field} is missing.`);
    return fallback;
  }
  const value = record[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${path}.${field} must be a finite number.`);
    return fallback;
  }
  if (min !== undefined && value < min) errors.push(`${path}.${field} must be at least ${min}.`);
  if (max !== undefined && value > max) errors.push(`${path}.${field} must be at most ${max}.`);
  return value;
}

function invictusStrictBoolean(record, field, path, errors, { fallback = undefined } = {}) {
  if (!invictusHasOwn(record, field) || record[field] === undefined) return fallback;
  if (typeof record[field] !== 'boolean') {
    errors.push(`${path}.${field} must be true or false.`);
    return fallback;
  }
  return record[field];
}

function invictusRecordId(record, prefix, path, errors, warnings, usedIds, {
  remapDuplicates = false,
  namespace = '',
} = {}) {
  let id = invictusStrictString(record, 'id', path, errors);
  if (!id) {
    id = invictusMakeId(prefix);
    warnings.push(`${path} had no id; generated "${id}".`);
  }
  if (usedIds.has(id)) {
    if (!remapDuplicates) {
      errors.push(`${path} duplicates id "${id}".`);
      return id;
    }
    const base = namespace ? `${namespace}:${id}` : `${id}-duplicate`;
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    warnings.push(`${path} id "${id}" was remapped to "${candidate}" to avoid a duplicate.`);
    id = candidate;
  }
  usedIds.add(id);
  return id;
}

function invictusConvertLegacyState(input, { source = 'legacy' } = {}) {
  const errors = [];
  const warnings = [];
  if (!invictusIsObject(input)) {
    throw invictusConversionError(['Legacy INVICTUS data must be a JSON object.']);
  }
  invictusValidateJsonSafe(input, 'data', errors);

  const knownTopLevel = new Set([
    'profile', 'preferences', 'streakDays', 'completedPomodoros', 'points',
    'subjects', 'timetable', 'homework', 'events', 'goals', 'notes', 'notifications',
    'attendanceRecords', 'legacyArchive',
    'focusSessions', 'habits', 'expenses', 'studyItems',
  ]);
  const unknownTopLevel = {};
  for (const [key, value] of Object.entries(input)) {
    if (!knownTopLevel.has(key)) unknownTopLevel[key] = invictusClone(value);
  }
  if (Object.keys(unknownTopLevel).length) {
    warnings.push('Unknown legacy fields were preserved in the legacy archive.');
  }

  const profileInput = invictusRequireObject(input, 'profile', errors);
  const preferencesInput = invictusRequireObject(input, 'preferences', errors);
  const subjectsInput = invictusRequireArray(input, 'subjects', errors);
  const timetableInput = invictusRequireArray(input, 'timetable', errors);
  const homeworkInput = invictusRequireArray(input, 'homework', errors);
  const eventsInput = invictusRequireArray(input, 'events', errors);
  const goalsInput = invictusRequireArray(input, 'goals', errors);
  const notificationsInput = invictusRequireArray(input, 'notifications', errors);
  // Notes arrived in Step 7; older state/exports simply have none.
  const notesInput = invictusRequireArray(input, 'notes', errors, { optional: true });
  const attendanceInput = invictusRequireArray(
    input, 'attendanceRecords', errors, { optional: true }
  );
  // Life records arrived in Step 10; older state/exports have none,
  // which honestly means zero sessions/habits/expenses.
  const focusSessionsInput = invictusRequireArray(
    input, 'focusSessions', errors, { optional: true }
  );
  const habitsInput = invictusRequireArray(input, 'habits', errors, { optional: true });
  const expensesInput = invictusRequireArray(
    input, 'expenses', errors, { optional: true }
  );
  // AI Study records arrived in Step 37; older state/exports have
  // none, which honestly means zero study items.
  const studyItemsInput = invictusRequireArray(
    input, 'studyItems', errors, { optional: true }
  );

  const profile = {
    ...invictusClone(profileInput),
    name: invictusStrictString(profileInput, 'name', 'profile', errors, { required: true, fallback: '' }),
    classDivision: invictusStrictString(profileInput, 'classDivision', 'profile', errors, { fallback: '' }),
    institution: invictusStrictString(profileInput, 'institution', 'profile', errors, { fallback: '' }),
    academicYear: invictusStrictString(profileInput, 'academicYear', 'profile', errors, { fallback: '' }),
    educationSystem: invictusStrictString(profileInput, 'educationSystem', 'profile', errors, { fallback: '' }),
    gradingSystem: invictusStrictString(profileInput, 'gradingSystem', 'profile', errors, { fallback: '' }),
    focusArea: invictusStrictString(profileInput, 'focusArea', 'profile', errors, { fallback: '' }),
    bio: invictusStrictString(profileInput, 'bio', 'profile', errors, { fallback: '' }),
    studentId: invictusStrictString(profileInput, 'studentId', 'profile', errors, { fallback: '' }),
    className: invictusStrictString(profileInput, 'className', 'profile', errors, { fallback: '' }),
    division: invictusStrictString(profileInput, 'division', 'profile', errors, { fallback: '' }),
    rollNumber: invictusStrictString(profileInput, 'rollNumber', 'profile', errors, { fallback: '' }),
    profileGoal: invictusStrictString(profileInput, 'profileGoal', 'profile', errors, { fallback: '' }),
    selectedSubjectIds: (() => {
      const value = profileInput.selectedSubjectIds;
      if (value === undefined) return [];
      if (!Array.isArray(value) || value.length > 100 ||
          value.some((id) => typeof id !== 'string' || id.length > 100)) {
        errors.push('profile.selectedSubjectIds must be a list of subject ids.');
        return [];
      }
      return [...new Set(value)];
    })(),
    photoDataUrl: (() => {
      const value = profileInput.photoDataUrl;
      if (value === undefined || value === '') return '';
      if (!invictusPhotoDataUrlValid(value)) {
        errors.push('profile.photoDataUrl must be a small PNG/JPEG/WebP thumbnail.');
        return '';
      }
      return value;
    })(),
    targetPercentage: invictusStrictNumber(profileInput, 'targetPercentage', 'profile', errors, {
      required: true, fallback: 0, min: 0, max: 100,
    }),
  };
  const preferences = {
    ...invictusClone(preferencesInput),
    darkMode: invictusStrictBoolean(preferencesInput, 'darkMode', 'preferences', errors),
    remindersEnabled: invictusStrictBoolean(preferencesInput, 'remindersEnabled', 'preferences', errors),
    // Step 11: older state/exports have no onboarding flag. Missing
    // means "not completed"; profile.js still never traps a user who
    // already has real data. Present-but-invalid is rejected below.
    onboardingCompleted: invictusStrictBoolean(
      preferencesInput, 'onboardingCompleted', 'preferences', errors, { fallback: false }),
    onboardingCompletedAt: preferencesInput.onboardingCompletedAt ?? null,
    accent: ['violet', 'royal', 'lavender', 'magenta', 'deep']
      .includes(preferencesInput.accent) ? preferencesInput.accent
      : (preferencesInput.accent === undefined ? 'violet'
        : (errors.push('preferences.accent is not a known purple accent.'), 'violet')),
    language: ['en', 'hi', 'mr'].includes(preferencesInput.language)
      ? preferencesInput.language
      : (preferencesInput.language === undefined ? 'en'
        : (errors.push('preferences.language is not a known language preference.'), 'en')),
    // Step 32 privacy fix: AI sharing is OFF by default for every
    // category. Data saved before explicit consent existed (no
    // aiShareConsentVersion) resets to all-off once; after HARI
    // toggles a category the version is saved and that explicit
    // choice is preserved on every later load/import.
    aiShare: (() => {
      const keys = ['subjects', 'marks', 'attendance', 'tasks', 'notes', 'habits', 'goals', 'focus'];
      if (preferencesInput.aiShareConsentVersion !== 1) {
        return Object.fromEntries(keys.map((k) => [k, false]));
      }
      const m = invictusSanitizeBoolMap(preferencesInput.aiShare, keys,
        'preferences.aiShare', errors);
      for (const k of keys) {
        if (!preferencesInput.aiShare || preferencesInput.aiShare[k] === undefined) m[k] = false;
      }
      return m;
    })(),
    aiShareConsentVersion: 1,
    wellnessLogs: invictusSanitizeWellnessLogs(preferencesInput.wellnessLogs, errors),
    inboxItems: invictusSanitizeInboxItems(preferencesInput.inboxItems, errors),
    financeAccounts: invictusSanitizeFinanceAccounts(preferencesInput.financeAccounts, errors),
    financeRecurring: invictusSanitizeFinanceRecurring(preferencesInput.financeRecurring, errors),
    financeSavings: invictusSanitizeFinanceSavings(preferencesInput.financeSavings, errors),
    recycleBin: invictusSanitizeRecycleBin(preferencesInput.recycleBin, errors),
    recentSections: invictusSanitizeRecentSections(preferencesInput.recentSections, errors),
    favouriteSections: invictusSanitizeFavouriteSections(preferencesInput.favouriteSections, errors),
    appLock: invictusSanitizeAppLock(preferencesInput.appLock, errors),
    journalLockEnabled: preferencesInput.journalLockEnabled === true,
    lastBackupAt: preferencesInput.lastBackupAt ?? null,
    routines: invictusSanitizeRoutines(preferencesInput.routines, errors),
    wishlistItems: invictusSanitizeWishlist(preferencesInput.wishlistItems, errors),
    vaultItems: invictusSanitizeVault(preferencesInput.vaultItems, errors),
    debts: invictusSanitizeDebts(preferencesInput.debts, errors),
    alarms: invictusSanitizeAlarms(preferencesInput.alarms, errors),
    activityHistory: invictusSanitizeActivity(preferencesInput.activityHistory, errors),
    dashboardOrder: invictusSanitizeDashboardOrder(preferencesInput.dashboardOrder, errors),
    aiHistory: invictusSanitizeAiHistory(preferencesInput.aiHistory, errors),
    aiMemory: invictusSanitizeAiMemory(preferencesInput.aiMemory, errors),
    notificationPrefs: invictusSanitizeBoolMap(preferencesInput.notificationPrefs,
      ['exams', 'homework', 'deadlines', 'timetable', 'study', 'attendance', 'ai', 'habits', 'life'],
      'preferences.notificationPrefs', errors),
    dashboardWidgets: invictusSanitizeBoolMap(preferencesInput.dashboardWidgets,
      ['focus', 'stats', 'next', 'average', 'counters', 'watch', 'ai', 'homework', 'grades', 'life'],
      'preferences.dashboardWidgets', errors),
  };
  if (preferences.onboardingCompletedAt !== null &&
      !invictusValidDateTime(preferences.onboardingCompletedAt)) {
    errors.push('preferences.onboardingCompletedAt must be a date/time or not set.');
  }
  if (preferences.darkMode === undefined) errors.push('preferences.darkMode is missing.');
  if (preferences.remindersEnabled === undefined) {
    errors.push('preferences.remindersEnabled is missing.');
  }
  if (preferences.budgetMonthlyLimit !== null &&
      preferences.budgetMonthlyLimit !== undefined) {
    preferences.budgetMonthlyLimit = invictusStrictNumber(
      preferencesInput, 'budgetMonthlyLimit', 'preferences', errors,
      { fallback: null, min: 0 }
    );
    if (preferences.budgetMonthlyLimit === 0) {
      errors.push('preferences.budgetMonthlyLimit must be above zero, or not set.');
    }
  } else {
    preferences.budgetMonthlyLimit = null;
  }
  const progress = {
    streakDays: invictusStrictNumber(input, 'streakDays', 'data', errors, { required: true, fallback: 0, min: 0 }),
    completedPomodoros: invictusStrictNumber(input, 'completedPomodoros', 'data', errors, { required: true, fallback: 0, min: 0 }),
    points: invictusStrictNumber(input, 'points', 'data', errors, { required: true, fallback: 0, min: 0 }),
  };

  const now = invictusNow();
  const snapshot = invictusEmptySnapshot();
  snapshot.settings = [
    { id: 'profile', value: profile },
    { id: 'preferences', value: preferences },
    { id: 'progress', value: progress },
  ];
  const archiveValue = {
    ...(invictusIsObject(input.legacyArchive) ? invictusClone(input.legacyArchive) : {}),
    ...(Object.keys(unknownTopLevel).length ? { unknownTopLevel } : {}),
    source,
  };
  if (invictusHasOwn(input, 'legacyArchive') && !invictusIsObject(input.legacyArchive)) {
    errors.push('legacyArchive must be an object.');
  }
  if (Object.keys(unknownTopLevel).length || invictusIsObject(input.legacyArchive)) {
    snapshot.settings.push({ id: 'legacyArchive', value: archiveValue });
  }

  const subjectIds = new Set();
  const subjectIdByName = new Map();
  const ambiguousNames = new Set();
  const preparedSubjects = subjectsInput.map((subject, index) => {
    const path = `subjects[${index}]`;
    if (!invictusIsObject(subject)) return null;
    const id = invictusRecordId(subject, 'subject', path, errors, warnings, subjectIds);
    const name = invictusStrictString(subject, 'name', path, errors, { required: true, fallback: '' });
    const normalized = invictusNormalizeName(name);
    if (subjectIdByName.has(normalized)) {
      ambiguousNames.add(normalized);
      errors.push(`Duplicate subject name "${name}".`);
    } else {
      subjectIdByName.set(normalized, id);
    }
    return { subject, id, name, normalized, path };
  }).filter(Boolean);

  const attendanceIds = new Set();
  snapshot.attendanceRecords = attendanceInput.map((record, index) => {
    const path = `attendanceRecords[${index}]`;
    if (!invictusIsObject(record)) return null;
    return {
      ...invictusClone(record),
      id: invictusRecordId(record, 'attendance', path, errors, warnings, attendanceIds, {
        remapDuplicates: true,
      }),
      subjectId: invictusStrictString(record, 'subjectId', path, errors, { required: true, fallback: '' }),
      date: invictusStrictString(record, 'date', path, errors, { required: true, fallback: '' }),
      status: invictusStrictString(record, 'status', path, errors, { required: true, fallback: '' }),
      createdAt: record.createdAt || now,
      updatedAt: record.updatedAt || record.createdAt || now,
    };
  }).filter(Boolean);

  const assessmentIds = new Set();
  const chapterIds = new Set();
  for (const prepared of preparedSubjects) {
    const { subject, id, name, normalized, path } = prepared;
    const marks = invictusRequireArray(subject, 'marks', errors);
    const chapters = invictusRequireArray(subject, 'chapters', errors);
    const dated = snapshot.attendanceRecords.filter((record) => record.subjectId === id);
    const datedPresent = dated.filter((record) => record.status === 'present').length;
    const datedTotal = dated.filter((record) => record.status === 'present' || record.status === 'absent').length;
    const hasBaseline = invictusHasOwn(subject, 'attendanceBaselineAttended') ||
      invictusHasOwn(subject, 'attendanceBaselineTotal');
    let baselineAttended;
    let baselineTotal;
    if (hasBaseline) {
      baselineAttended = invictusStrictNumber(subject, 'attendanceBaselineAttended', path, errors, {
        required: true, fallback: 0, min: 0,
      });
      baselineTotal = invictusStrictNumber(subject, 'attendanceBaselineTotal', path, errors, {
        required: true, fallback: 0, min: 0,
      });
      if (invictusHasOwn(subject, 'attended') &&
          subject.attended !== baselineAttended + datedPresent) {
        warnings.push(`${path} attended total differed from baseline plus dated records; baseline was preserved.`);
      }
      if (invictusHasOwn(subject, 'total') &&
          subject.total !== baselineTotal + datedTotal) {
        warnings.push(`${path} class total differed from baseline plus dated records; baseline was preserved.`);
      }
    } else {
      const attended = invictusStrictNumber(subject, 'attended', path, errors, {
        required: true, fallback: 0, min: 0,
      });
      const total = invictusStrictNumber(subject, 'total', path, errors, {
        required: true, fallback: 0, min: 0,
      });
      baselineAttended = attended - datedPresent;
      baselineTotal = total - datedTotal;
      if (baselineAttended < 0 || baselineTotal < 0) {
        errors.push(`${path} attendance totals are inconsistent with dated records.`);
      }
    }

    const {
      marks: _marks,
      chapters: _chapters,
      attended: _attended,
      total: _total,
      ...subjectExtra
    } = invictusClone(subject);
    snapshot.subjects.push({
      ...subjectExtra,
      id,
      name,
      normalizedName: normalized,
      note: invictusStrictString(subject, 'note', path, errors, { fallback: '' }),
      attendanceBaselineAttended: baselineAttended,
      attendanceBaselineTotal: baselineTotal,
      createdAt: subject.createdAt || now,
      updatedAt: subject.updatedAt || subject.createdAt || now,
    });

    marks.forEach((mark, markIndex) => {
      const markPath = `${path}.marks[${markIndex}]`;
      if (!invictusIsObject(mark)) return;
      snapshot.assessments.push({
        ...invictusClone(mark),
        id: invictusRecordId(mark, 'assessment', markPath, errors, warnings, assessmentIds, {
          remapDuplicates: true,
          namespace: id,
        }),
        subjectId: id,
        exam: invictusStrictString(mark, 'exam', markPath, errors, { required: true, fallback: '' }),
        score: invictusStrictNumber(mark, 'score', markPath, errors, { required: true, fallback: 0, min: 0 }),
        max: invictusStrictNumber(mark, 'max', markPath, errors, { fallback: 100, min: 0 }),
        date: mark.date ?? null,
        createdAt: mark.createdAt || now,
        updatedAt: mark.updatedAt || mark.createdAt || now,
      });
    });

    chapters.forEach((chapter, chapterIndex) => {
      const chapterPath = `${path}.chapters[${chapterIndex}]`;
      if (!invictusIsObject(chapter)) return;
      snapshot.chapters.push({
        ...invictusClone(chapter),
        id: invictusRecordId(chapter, 'chapter', chapterPath, errors, warnings, chapterIds, {
          remapDuplicates: true,
          namespace: id,
        }),
        subjectId: id,
        title: invictusStrictString(chapter, 'title', chapterPath, errors, { required: true, fallback: '' }),
        tough: invictusStrictBoolean(chapter, 'tough', chapterPath, errors, { fallback: false }),
        done: invictusStrictBoolean(chapter, 'done', chapterPath, errors, { fallback: false }),
        // Already-complete pre-Step-9 items count as already awarded,
        // so toggling them cannot farm XP.
        xpAwarded: chapter.xpAwarded === true || chapter.done === true,
        createdAt: chapter.createdAt || now,
        updatedAt: chapter.updatedAt || chapter.createdAt || now,
      });
    });
  }

  const resolveSubjectId = (record, nameField, path) => {
    if (invictusHasOwn(record, 'subjectId') && record.subjectId !== null &&
        record.subjectId !== undefined) {
      const subjectId = invictusStrictString(record, 'subjectId', path, errors, { fallback: '' });
      if (!subjectIds.has(subjectId)) errors.push(`${path}.subjectId references a missing subject.`);
      return subjectId || null;
    }
    const name = typeof record[nameField] === 'string' ? record[nameField] : '';
    const normalized = invictusNormalizeName(name);
    if (ambiguousNames.has(normalized)) {
      errors.push(`${path} subject link is ambiguous because subject names are duplicated.`);
      return null;
    }
    return subjectIdByName.get(normalized) || null;
  };

  const taskIds = new Set();
  snapshot.tasks = homeworkInput.map((task, index) => {
    const path = `homework[${index}]`;
    if (!invictusIsObject(task)) return null;
    const priority = invictusHasOwn(task, 'priority') ? task.priority : 'Medium';
    if (!['Low', 'Medium', 'High'].includes(priority)) {
      errors.push(`${path}.priority is invalid.`);
    }
    const kind = invictusHasOwn(task, 'kind') && task.kind !== null
      ? task.kind : 'homework';
    if (!['task', 'homework', 'deadline', 'assignment'].includes(kind)) {
      errors.push(`${path}.kind is invalid.`);
    }
    if (invictusHasOwn(task, 'starred') && task.starred !== null &&
        typeof task.starred !== 'boolean') {
      errors.push(`${path}.starred must be true or false.`);
    }
    if (invictusHasOwn(task, 'subtasks') && task.subtasks !== null &&
        !Array.isArray(task.subtasks)) {
      errors.push(`${path}.subtasks must be a list.`);
    }
    const subtasks = Array.isArray(task.subtasks)
      ? task.subtasks.filter((sub) => invictusIsObject(sub) &&
          invictusCleanString(sub.title)).map((sub, subIndex) => ({
          ...invictusClone(sub),
          id: invictusCleanString(sub.id) || `sub-${index}-${subIndex}`,
          title: invictusCleanString(sub.title),
          done: sub.done === true,
          xpAwarded: sub.xpAwarded === true || sub.done === true,
        }))
      : [];
    return {
      ...invictusClone(task),
      id: invictusRecordId(task, 'task', path, errors, warnings, taskIds, { remapDuplicates: true }),
      subjectId: resolveSubjectId(task, 'subject', path),
      subject: invictusStrictString(task, 'subject', path, errors, { fallback: 'General' }),
      title: invictusStrictString(task, 'title', path, errors, { required: true, fallback: '' }),
      due: invictusStrictString(task, 'due', path, errors, { fallback: 'Tomorrow' }),
      dueDate: task.dueDate ?? null,
      priority: ['Low', 'Medium', 'High'].includes(priority) ? priority : 'Medium',
      kind: ['task', 'homework', 'deadline', 'assignment'].includes(kind) ? kind : 'homework',
      starred: task.starred === true,
      dueTime: task.dueTime ?? null,
      subtasks,
      done: invictusStrictBoolean(task, 'done', path, errors, { fallback: false }),
      reminderAt: task.reminderAt ?? null,
      createdAt: task.createdAt || now,
      updatedAt: task.updatedAt || task.createdAt || now,
      completedAt: task.completedAt ?? null,
      xpAwarded: task.xpAwarded === true || task.done === true,
      dependsOn: Array.isArray(task.dependsOn) ? [...new Set(task.dependsOn.filter((id) => typeof id === 'string' && id.length <= 100))].slice(0, 20) : [],
      archived: task.archived === true, urgent: task.urgent === true, important: task.important === true,
    };
  }).filter(Boolean);

  const timetableIds = new Set();
  snapshot.timetableEntries = timetableInput.map((entry, index) => {
    const path = `timetable[${index}]`;
    if (!invictusIsObject(entry)) return null;
    return {
      ...invictusClone(entry),
      id: invictusRecordId(entry, 'timetable', path, errors, warnings, timetableIds, {
        remapDuplicates: true,
      }),
      subjectId: resolveSubjectId(entry, 'title', path),
      title: invictusStrictString(entry, 'title', path, errors, { required: true, fallback: '' }),
      time: invictusStrictString(entry, 'time', path, errors, { fallback: '' }),
      dayOfWeek: invictusHasOwn(entry, 'dayOfWeek') ? entry.dayOfWeek : null,
      date: entry.date ?? null,
      startTime: entry.startTime ?? null,
      endTime: entry.endTime ?? null,
      tag: invictusStrictString(entry, 'tag', path, errors, { fallback: 'Class' }),
      createdAt: entry.createdAt || now,
      updatedAt: entry.updatedAt || entry.createdAt || now,
    };
  }).filter(Boolean);

  const eventIds = new Set();
  snapshot.events = eventsInput.map((event, index) => {
    const path = `events[${index}]`;
    if (!invictusIsObject(event)) return null;
    return {
      ...invictusClone(event),
      id: invictusRecordId(event, 'event', path, errors, warnings, eventIds, { remapDuplicates: true }),
      date: invictusStrictString(event, 'date', path, errors, { required: true, fallback: '' }),
      title: invictusStrictString(event, 'title', path, errors, { required: true, fallback: '' }),
      type: invictusStrictString(event, 'type', path, errors, { fallback: 'Event' }),
      startTime: event.startTime ?? null,
      endTime: event.endTime ?? null,
      createdAt: event.createdAt || now,
      updatedAt: event.updatedAt || event.createdAt || now,
    };
  }).filter(Boolean);

  const goalIds = new Set();
  snapshot.goals = goalsInput.map((goal, index) => {
    const path = `goals[${index}]`;
    if (!invictusIsObject(goal)) return null;
    return {
      ...invictusClone(goal),
      id: invictusRecordId(goal, 'goal', path, errors, warnings, goalIds, { remapDuplicates: true }),
      title: invictusStrictString(goal, 'title', path, errors, { required: true, fallback: '' }),
      current: invictusStrictNumber(goal, 'current', path, errors, { required: true, fallback: 0, min: 0 }),
      target: invictusStrictNumber(goal, 'target', path, errors, { required: true, fallback: 100, min: 0 }),
      unit: typeof goal.unit === 'string' && goal.unit.trim()
        ? goal.unit.trim().slice(0, 30) : null,
      targetDate: goal.targetDate ?? null,
      xpAwarded: goal.xpAwarded === true ||
        (Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)),
      createdAt: goal.createdAt || now,
      updatedAt: goal.updatedAt || goal.createdAt || now,
    };
  }).filter(Boolean);

  const notificationIds = new Set();
  snapshot.notifications = notificationsInput.map((notification, index) => {
    const path = `notifications[${index}]`;
    if (!invictusIsObject(notification)) return null;
    return {
      ...invictusClone(notification),
      id: invictusRecordId(notification, 'notification', path, errors, warnings, notificationIds, {
        remapDuplicates: true,
      }),
      text: invictusStrictString(notification, 'text', path, errors, { required: true, fallback: '' }),
      read: invictusStrictBoolean(notification, 'read', path, errors, { fallback: false }),
      createdAt: notification.createdAt || now,
      updatedAt: notification.updatedAt || notification.createdAt || now,
    };
  }).filter(Boolean);

  const noteIds = new Set();
  snapshot.notes = notesInput.map((note, index) => {
    const path = `notes[${index}]`;
    if (!invictusIsObject(note)) return null;
    if (invictusHasOwn(note, 'tags') && note.tags !== null && !Array.isArray(note.tags)) {
      errors.push(`${path}.tags must be a list.`);
    }
    if (invictusHasOwn(note, 'pinned') && note.pinned !== null &&
        typeof note.pinned !== 'boolean') {
      errors.push(`${path}.pinned must be true or false.`);
    }
    const kind = invictusHasOwn(note, 'kind') && note.kind !== null ? note.kind : 'note';
    if (!['note', 'daily', 'quick'].includes(kind)) {
      errors.push(`${path}.kind is invalid.`);
    }
    const seenTags = new Set();
    const tags = (Array.isArray(note.tags) ? note.tags : [])
      .map((tag) => (typeof tag === 'string' ? tag.trim().replace(/^#+/, '') : ''))
      .filter((tag) => {
        if (!tag) return false;
        const key = tag.toLocaleLowerCase();
        if (seenTags.has(key)) return false;
        seenTags.add(key);
        return true;
      })
      .slice(0, 10);
    const title = invictusStrictString(note, 'title', path, errors, { fallback: '' });
    const body = invictusStrictString(note, 'body', path, errors, { fallback: '' });
    return {
      ...invictusClone(note),
      id: invictusRecordId(note, 'note', path, errors, warnings, noteIds, { remapDuplicates: true }),
      subjectId: resolveSubjectId(note, 'subject', path),
      title: title || body.split('\n')[0].slice(0, 80),
      body,
      tags,
      pinned: note.pinned === true,
      kind: ['note', 'daily', 'quick'].includes(kind) ? kind : 'note',
      date: note.date ?? null,
      createdAt: note.createdAt || now,
      updatedAt: note.updatedAt || note.createdAt || now,
    };
  }).filter(Boolean);

  const focusSessionIds = new Set();
  snapshot.focusSessions = focusSessionsInput.map((session, index) => {
    const path = `focusSessions[${index}]`;
    if (!invictusIsObject(session)) return null;
    const mode = invictusHasOwn(session, 'mode') && session.mode !== null
      ? session.mode : 'focus';
    if (!['focus', 'shortBreak', 'longBreak'].includes(mode)) {
      errors.push(`${path}.mode is invalid.`);
    }
    const status = invictusHasOwn(session, 'status') && session.status !== null
      ? session.status : 'completed';
    if (!['completed', 'partial'].includes(status)) {
      errors.push(`${path}.status is invalid.`);
    }
    if (invictusHasOwn(session, 'xpAwarded') && session.xpAwarded !== null &&
        typeof session.xpAwarded !== 'boolean') {
      errors.push(`${path}.xpAwarded must be true or false.`);
    }
    return {
      ...invictusClone(session),
      id: invictusRecordId(session, 'focus', path, errors, warnings,
        focusSessionIds, { remapDuplicates: true }),
      mode: ['focus', 'shortBreak', 'longBreak'].includes(mode) ? mode : 'focus',
      status: ['completed', 'partial'].includes(status) ? status : 'completed',
      label: invictusStrictString(session, 'label', path, errors, { fallback: '' }),
      subjectId: session.subjectId === null || session.subjectId === undefined
        ? null
        : invictusStrictString(session, 'subjectId', path, errors, { fallback: '' }) || null,
      plannedSeconds: invictusStrictNumber(session, 'plannedSeconds', path, errors, {
        required: true, fallback: 1500, min: 0,
      }),
      durationSeconds: invictusStrictNumber(session, 'durationSeconds', path, errors, {
        required: true, fallback: 0, min: 0,
      }),
      startedAt: session.startedAt ?? null,
      endedAt: session.endedAt ?? null,
      date: invictusStrictString(session, 'date', path, errors,
        { required: true, fallback: '' }),
      // A completed focus session in saved data already earned its XP
      // and Pomodoro count when it was recorded; importing it must
      // never award them again.
      xpAwarded: session.xpAwarded === true ||
        (mode === 'focus' && status === 'completed'),
      createdAt: session.createdAt || session.endedAt || now,
      updatedAt: session.updatedAt || session.endedAt || session.createdAt || now,
    };
  }).filter(Boolean);

  const habitIds = new Set();
  snapshot.habits = habitsInput.map((habit, index) => {
    const path = `habits[${index}]`;
    if (!invictusIsObject(habit)) return null;
    if (invictusHasOwn(habit, 'checkIns') && habit.checkIns !== null &&
        !Array.isArray(habit.checkIns)) {
      errors.push(`${path}.checkIns must be a list.`);
    }
    if (invictusHasOwn(habit, 'archived') && habit.archived !== null &&
        typeof habit.archived !== 'boolean') {
      errors.push(`${path}.archived must be true or false.`);
    }
    const target = invictusHasOwn(habit, 'targetDaysPerWeek') &&
        habit.targetDaysPerWeek !== null ? habit.targetDaysPerWeek : 7;
    if (!Number.isInteger(target) || target < 1 || target > 7) {
      errors.push(`${path}.targetDaysPerWeek must be 1-7.`);
    }
    return {
      ...invictusClone(habit),
      id: invictusRecordId(habit, 'habit', path, errors, warnings, habitIds, {
        remapDuplicates: true,
      }),
      title: invictusStrictString(habit, 'title', path, errors,
        { required: true, fallback: '' }),
      note: invictusStrictString(habit, 'note', path, errors, { fallback: '' }),
      targetDaysPerWeek: Number.isInteger(target) && target >= 1 && target <= 7
        ? target : 7,
      checkIns: [...new Set((Array.isArray(habit.checkIns) ? habit.checkIns : [])
        .filter((dateKey) => typeof dateKey === 'string'))].sort(),
      archived: habit.archived === true,
      createdAt: habit.createdAt || now,
      updatedAt: habit.updatedAt || habit.createdAt || now,
    };
  }).filter(Boolean);

  const expenseIds = new Set();
  snapshot.expenses = expensesInput.map((expense, index) => {
    const path = `expenses[${index}]`;
    if (!invictusIsObject(expense)) return null;
    const kind = invictusHasOwn(expense, 'kind') && expense.kind !== null
      ? expense.kind : 'expense';
    if (!['expense', 'income'].includes(kind)) {
      errors.push(`${path}.kind is invalid.`);
    }
    return {
      ...invictusClone(expense),
      id: invictusRecordId(expense, 'expense', path, errors, warnings, expenseIds, {
        remapDuplicates: true,
      }),
      kind: ['expense', 'income'].includes(kind) ? kind : 'expense',
      title: invictusStrictString(expense, 'title', path, errors,
        { required: true, fallback: '' }),
      amount: invictusStrictNumber(expense, 'amount', path, errors, {
        required: true, fallback: 0, min: 0,
      }),
      category: invictusStrictString(expense, 'category', path, errors,
        { required: true, fallback: '' }),
      date: invictusStrictString(expense, 'date', path, errors,
        { required: true, fallback: '' }),
      note: invictusStrictString(expense, 'note', path, errors, { fallback: '' }),
      accountId: typeof expense.accountId === 'string' ? expense.accountId.slice(0, 100) : '',
      createdAt: expense.createdAt || now,
      updatedAt: expense.updatedAt || expense.createdAt || now,
    };
  }).filter(Boolean);

  const studyKinds = ['material', 'studynote', 'flashcard', 'quiz',
    'quizResult', 'writtenTest', 'writtenResult', 'solved', 'examPlan',
    'podcast', 'conversation', 'studySession', 'folder', 'context',
    'studyPlan'];
  const studyIds = new Set();
  snapshot.studyItems = studyItemsInput.map((item, index) => {
    const path = `studyItems[${index}]`;
    if (!invictusIsObject(item)) return null;
    const kind = invictusHasOwn(item, 'kind') && item.kind !== null
      ? item.kind : 'material';
    if (!studyKinds.includes(kind)) {
      errors.push(`${path}.kind is invalid.`);
    }
    const clean = invictusClone(item);
    // Defensive caps: no single field may break the record limits,
    // whatever an import file contains. Text is sliced, never run.
    for (const [key, value] of Object.entries(clean)) {
      if (typeof value === 'string' && value.length > 9500) {
        clean[key] = value.slice(0, 9500);
      }
      if (Array.isArray(value) && value.length > 500) {
        clean[key] = value.slice(0, 500);
      }
    }
    return {
      ...clean,
      id: invictusRecordId(item, 'study', path, errors, warnings,
        studyIds, { remapDuplicates: true }),
      kind: studyKinds.includes(kind) ? kind : 'material',
      title: invictusStrictString(item, 'title', path, errors,
        { fallback: '' }).slice(0, 300),
      subjectId: typeof item.subjectId === 'string'
        ? item.subjectId.slice(0, 100) : '',
      subjectName: typeof item.subjectName === 'string'
        ? item.subjectName.slice(0, 160) : '',
      chapter: typeof item.chapter === 'string'
        ? item.chapter.slice(0, 200) : '',
      folderId: typeof item.folderId === 'string'
        ? item.folderId.slice(0, 100) : '',
      createdAt: item.createdAt || now,
      updatedAt: item.updatedAt || item.createdAt || now,
    };
  }).filter(Boolean);

  if (errors.length) throw invictusConversionError([...new Set(errors)]);
  const ordered = invictusWithSortOrder(snapshot);
  const validationErrors = invictusValidateSnapshot(ordered);
  if (validationErrors.length) throw invictusConversionError(validationErrors);
  return { snapshot: ordered, warnings };
}

function invictusLegacyStateToSnapshot(input) {
  return invictusConvertLegacyState(input).snapshot;
}

function invictusSnapshotToLegacyState(snapshot) {
  invictusAssertValidSnapshot(snapshot);
  const settings = Object.fromEntries(snapshot.settings.map((setting) => [setting.id, setting.value]));
  const subjects = invictusSortRecords(snapshot.subjects).map((subject) => {
    const records = snapshot.attendanceRecords.filter((record) => record.subjectId === subject.id);
    const attended = subject.attendanceBaselineAttended +
      records.filter((record) => record.status === 'present').length;
    const total = subject.attendanceBaselineTotal +
      records.filter((record) => record.status === 'present' || record.status === 'absent').length;
    const { normalizedName, sortOrder, ...subjectRest } = subject;
    return {
      ...invictusClone(subjectRest),
      attended,
      total,
      chapters: invictusSortRecords(snapshot.chapters.filter((chapter) => chapter.subjectId === subject.id))
        .map(({ subjectId, sortOrder: _sortOrder, ...chapter }) => ({
          ...invictusClone(chapter),
          xpAwarded: chapter.xpAwarded === true || chapter.done === true,
        })),
      marks: invictusSortRecords(snapshot.assessments.filter((mark) => mark.subjectId === subject.id))
        .map(({ subjectId, sortOrder: _sortOrder, ...mark }) => invictusClone(mark)),
      note: subject.note || '',
    };
  });

  const state = {
    profile: {
      focusArea: '', bio: '', studentId: '', className: '', division: '',
      rollNumber: '', profileGoal: '', selectedSubjectIds: [], photoDataUrl: '',
      ...invictusClone(settings.profile),
    },
    preferences: {
      onboardingCompleted: false,
      onboardingCompletedAt: null,
      accent: 'violet',
      language: 'en',
      aiShare: { subjects: false, marks: false, attendance: false, tasks: false, notes: false, habits: false, goals: false, focus: false },
      aiShareConsentVersion: 1,
      aiHistory: [],
      aiMemory: [],
      wellnessLogs: [],
      inboxItems: [],
      financeAccounts: [],
      financeRecurring: [],
      financeSavings: [],
      recycleBin: [],
      recentSections: [],
      favouriteSections: [],
      appLock: null,
      journalLockEnabled: false,
      lastBackupAt: null,
      routines: [], wishlistItems: [], vaultItems: [], debts: [], alarms: [],
      activityHistory: [], dashboardOrder: [],
      dashboardWidgets: {},
      notificationPrefs: {
        exams: true, homework: true, deadlines: true, timetable: true,
        study: true, attendance: true, ai: true, habits: true, life: true,
      },
      ...invictusClone(settings.preferences),
    },
    streakDays: settings.progress.streakDays,
    completedPomodoros: settings.progress.completedPomodoros,
    points: settings.progress.points,
    subjects,
    attendanceRecords: invictusSortRecords(snapshot.attendanceRecords)
      .map(({ sortOrder, ...record }) => invictusClone(record)),
    timetable: invictusSortRecords(snapshot.timetableEntries)
      .map(({ sortOrder, ...entry }) => invictusClone(entry)),
    homework: invictusSortRecords(snapshot.tasks)
      .map(({ sortOrder, ...task }) => ({
        ...invictusClone(task),
        xpAwarded: task.xpAwarded === true || task.done === true,
        subtasks: (Array.isArray(task.subtasks) ? task.subtasks : []).map((sub) => ({
          ...invictusClone(sub),
          xpAwarded: sub.xpAwarded === true || sub.done === true,
        })),
      })),
    events: invictusSortRecords(snapshot.events)
      .map(({ sortOrder, ...event }) => invictusClone(event)),
    goals: invictusSortRecords(snapshot.goals)
      .map(({ sortOrder, ...goal }) => ({
        ...invictusClone(goal),
        unit: goal.unit ?? null,
        targetDate: goal.targetDate ?? null,
        xpAwarded: goal.xpAwarded === true ||
          (Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)),
      })),
    notes: invictusSortRecords(snapshot.notes)
      .map(({ sortOrder, ...note }) => invictusClone(note)),
    notifications: invictusSortRecords(snapshot.notifications)
      .map(({ sortOrder, ...notification }) => invictusClone(notification)),
    focusSessions: invictusSortRecords(snapshot.focusSessions)
      .map(({ sortOrder, ...session }) => ({
        ...invictusClone(session),
        xpAwarded: session.xpAwarded === true ||
          (session.mode === 'focus' && session.status === 'completed'),
      })),
    habits: invictusSortRecords(snapshot.habits)
      .map(({ sortOrder, ...habit }) => invictusClone(habit)),
    expenses: invictusSortRecords(snapshot.expenses)
      .map(({ sortOrder, ...expense }) => invictusClone(expense)),
    studyItems: invictusSortRecords(snapshot.studyItems || [])
      .map(({ sortOrder, ...item }) => invictusClone(item)),
  };
  if (settings.legacyArchive) state.legacyArchive = invictusClone(settings.legacyArchive);
  const unknown = settings.legacyArchive?.unknownTopLevel;
  if (invictusIsObject(unknown)) {
    for (const [key, value] of Object.entries(unknown)) {
      if (!invictusHasOwn(state, key)) state[key] = invictusClone(value);
    }
  }
  return state;
}


// Step 35: PIN hash never leaves/enters via backup files.
function invictusStripAppLock(snapshot) {
  for (const setting of snapshot.settings || []) {
    if (setting.id === 'preferences' && setting.value) {
      setting.value = { ...setting.value, appLock: null, journalLockEnabled: false };
    }
  }
  return snapshot;
}

function invictusNormalizeImportedSnapshot(input) {
  if (!invictusIsObject(input)) {
    throw invictusConversionError(['Imported database snapshot must be an object.']);
  }
  const errors = [];
  invictusValidateJsonSafe(input, 'data', errors);
  const snapshot = invictusEmptySnapshot();
  for (const store of INVICTUS_DATA_STORES) {
    if (!Array.isArray(input[store])) {
      // Backups/rollbacks from before Step 7 have no notes list, and
      // from before Step 10 have no life lists; that honestly means
      // zero of those records, not corrupt data.
      if (['notes', 'focusSessions', 'habits', 'expenses', 'studyItems'].includes(store) &&
          !invictusHasOwn(input, store)) {
        snapshot[store] = [];
      } else {
        errors.push(`Imported data is missing the ${store} list.`);
      }
    } else {
      snapshot[store] = invictusClone(input[store]);
    }
  }
  // Step 9 optional fields: older backups have none. Missing means
  // no target date, and already-complete items count as already
  // XP-awarded. Present-but-invalid values are left for validation.
  snapshot.goals = snapshot.goals.map((goal) => invictusIsObject(goal) ? {
    ...goal,
    unit: goal.unit ?? null,
    targetDate: goal.targetDate ?? null,
    xpAwarded: goal.xpAwarded ??
      (Number(goal.target) > 0 && Number(goal.current) >= Number(goal.target)),
  } : goal);
  snapshot.tasks = snapshot.tasks.map((task) => invictusIsObject(task) ? {
    ...task,
    xpAwarded: task.xpAwarded ?? (task.done === true),
    subtasks: Array.isArray(task.subtasks) ? task.subtasks.map((sub) =>
      invictusIsObject(sub)
        ? { ...sub, xpAwarded: sub.xpAwarded ?? (sub.done === true) }
        : sub) : task.subtasks,
  } : task);
  snapshot.chapters = snapshot.chapters.map((chapter) =>
    invictusIsObject(chapter)
      ? { ...chapter, xpAwarded: chapter.xpAwarded ?? (chapter.done === true) }
      : chapter);
  snapshot.notes = snapshot.notes.map((note) => invictusIsObject(note) ? {
    ...note,
    title: typeof note.title === 'string' ? note.title : '',
    body: typeof note.body === 'string' ? note.body : '',
    tags: Array.isArray(note.tags) ? note.tags : [],
    pinned: note.pinned === true,
    kind: ['note', 'daily', 'quick'].includes(note.kind) ? note.kind : 'note',
    date: note.date ?? null,
    subjectId: note.subjectId ?? null,
  } : note);
  snapshot.focusSessions = snapshot.focusSessions.map((session) =>
    invictusIsObject(session) ? {
      ...session,
      mode: session.mode ?? 'focus',
      status: session.status ?? 'completed',
      label: typeof session.label === 'string' ? session.label : '',
      subjectId: session.subjectId ?? null,
      startedAt: session.startedAt ?? null,
      endedAt: session.endedAt ?? null,
      xpAwarded: session.xpAwarded ??
        ((session.mode ?? 'focus') === 'focus' &&
         (session.status ?? 'completed') === 'completed'),
    } : session);
  snapshot.habits = snapshot.habits.map((habit) => invictusIsObject(habit) ? {
    ...habit,
    note: typeof habit.note === 'string' ? habit.note : '',
    targetDaysPerWeek: habit.targetDaysPerWeek ?? 7,
    checkIns: Array.isArray(habit.checkIns)
      ? [...new Set(habit.checkIns)].sort() : habit.checkIns,
    archived: habit.archived === true,
  } : habit);
  snapshot.expenses = snapshot.expenses.map((expense) =>
    invictusIsObject(expense) ? {
      ...expense,
      kind: expense.kind ?? 'expense',
      note: typeof expense.note === 'string' ? expense.note : '',
      accountId: typeof expense.accountId === 'string' ? expense.accountId.slice(0, 100) : '',
    } : expense);
  snapshot.settings = snapshot.settings.map((setting) => {
    if (setting.id === 'preferences' && invictusIsObject(setting.value)) {
      return {
        ...setting,
        value: {
          budgetMonthlyLimit: null,
          wellnessLogs: [],
          inboxItems: [],
          financeAccounts: [],
          financeRecurring: [],
          financeSavings: [],
          recycleBin: [],
          recentSections: [],
          favouriteSections: [],
          appLock: null,
          journalLockEnabled: false,
          lastBackupAt: null,
          routines: [], wishlistItems: [], vaultItems: [], debts: [], alarms: [],
          activityHistory: [], dashboardOrder: [],
          onboardingCompleted: false,
          onboardingCompletedAt: null,
          ...setting.value,
        },
      };
    }
    if (setting.id === 'profile' && invictusIsObject(setting.value)) {
      // Step 11 fields: older backups have none, which means empty.
      return {
        ...setting,
        value: { focusArea: '', bio: '', ...setting.value },
      };
    }
    return setting;
  });
  if (errors.length) throw invictusConversionError(errors);
  snapshot.subjects = snapshot.subjects.map((subject) => invictusIsObject(subject) ? {
    ...subject,
    name: invictusCleanString(subject.name),
    normalizedName: invictusNormalizeName(subject.name),
  } : subject);
  const ordered = invictusWithSortOrder(snapshot);
  const validationErrors = invictusValidateSnapshot(ordered);
  if (validationErrors.length) throw invictusConversionError(validationErrors);
  return ordered;
}

function invictusSnapshotCounts(snapshot) {
  return Object.fromEntries(
    INVICTUS_DATA_STORES.map((store) => [store, snapshot[store]?.length || 0])
  );
}

function invictusRequestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || invictusError('IndexedDB request failed.'));
  });
}

function invictusTransactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(
      transaction.error || invictusError('IndexedDB transaction failed.')
    );
    transaction.onabort = () => reject(
      transaction.error || invictusError('IndexedDB transaction was cancelled.', 'TRANSACTION_ABORTED')
    );
  });
}

function invictusOpenDb() {
  if (!globalThis.indexedDB) {
    return Promise.reject(invictusError(
      'IndexedDB is not available in this browser or browsing mode.',
      'INDEXEDDB_UNAVAILABLE'
    ));
  }
  if (invictusDbPromise) return invictusDbPromise;

  const promise = new Promise((resolve, reject) => {
    let settled = false;
    const request = globalThis.indexedDB.open(invictusActiveDbName, INVICTUS_DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const createStore = (name, indexes = [], removeIndexes = []) => {
        const store = db.objectStoreNames.contains(name)
          ? event.target.transaction.objectStore(name)
          : db.createObjectStore(name, { keyPath: 'id' });
        for (const indexName of removeIndexes) {
          if (store.indexNames.contains(indexName)) store.deleteIndex(indexName);
        }
        for (const [indexName, keyPath] of indexes) {
          if (!store.indexNames.contains(indexName)) store.createIndex(indexName, keyPath);
        }
        return store;
      };
      createStore('meta');
      createStore('settings');
      createStore('subjects', [['normalizedName', 'normalizedName']]);
      createStore('assessments', [['subjectId', 'subjectId'], ['date', 'date']]);
      createStore('attendanceRecords', [['subjectId', 'subjectId'], ['date', 'date']]);
      createStore('chapters', [['subjectId', 'subjectId']]);
      createStore('tasks', [['subjectId', 'subjectId'], ['dueDate', 'dueDate']], ['done']);
      createStore('timetableEntries', [['subjectId', 'subjectId'], ['dayOfWeek', 'dayOfWeek']]);
      createStore('events', [['date', 'date']]);
      createStore('goals');
      createStore('notes', [['date', 'date'], ['updatedAt', 'updatedAt']]);
      createStore('notifications', [], ['read']);
      createStore('focusSessions', [['date', 'date'], ['subjectId', 'subjectId']]);
      createStore('habits');
      createStore('expenses', [['date', 'date']]);
      // Step 37: additive only — existing stores/data untouched.
      createStore('studyItems', [['kind', 'kind'], ['subjectId', 'subjectId']]);
    };
    request.onsuccess = () => {
      const db = request.result;
      if (settled) {
        // The caller was already told this attempt was blocked. Close this
        // late connection so a fresh retry can proceed cleanly.
        db.close();
        return;
      }
      settled = true;
      db.onversionchange = () => {
        db.close();
        if (invictusDbPromise === promise) invictusDbPromise = null;
        invictusInitPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      if (invictusDbPromise === promise) invictusDbPromise = null;
      reject(request.error || invictusError('Could not open the INVICTUS database.'));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      if (invictusDbPromise === promise) invictusDbPromise = null;
      reject(invictusError(
        'The INVICTUS database upgrade is blocked by another open tab. Close other INVICTUS tabs and try again.',
        'DATABASE_BLOCKED'
      ));
    };
  });
  invictusDbPromise = promise;
  return promise;
}

async function invictusReadMetaAndSnapshot({ validate = false } = {}) {
  const db = await invictusOpenDb();
  const transaction = db.transaction(INVICTUS_ALL_STORES, 'readonly');
  const done = invictusTransactionDone(transaction);
  const requests = INVICTUS_ALL_STORES.map((store) =>
    invictusRequestToPromise(transaction.objectStore(store).getAll())
  );
  const [results] = await Promise.all([Promise.all(requests), done]);
  const byStore = Object.fromEntries(
    INVICTUS_ALL_STORES.map((store, index) => [store, results[index]])
  );
  const meta = byStore.meta.find((record) => record.id === 'state') || null;
  const snapshot = invictusEmptySnapshot();
  for (const store of INVICTUS_DATA_STORES) {
    snapshot[store] = invictusSortRecords(byStore[store]);
  }
  if (meta && Number.isFinite(meta.revision)) invictusRevision = meta.revision;
  if (validate && meta?.initialized) invictusAssertValidSnapshot(snapshot);
  return { meta, snapshot };
}

function invictusBroadcastChange(revision) {
  try {
    if (!invictusBroadcastChannel && typeof BroadcastChannel === 'function') {
      invictusBroadcastChannel = new BroadcastChannel('invictus-db');
      invictusBroadcastChannel.onmessage = (event) => {
        const message = event.data;
        if (message?.type !== 'changed' || !Number.isFinite(message.revision)) return;
        if (message.revision === invictusRevision) return;
        for (const listener of [...invictusExternalChangeListeners]) {
          try { listener(message.revision); } catch { /* Listener errors must not break storage. */ }
        }
      };
    }
    invictusBroadcastChannel?.postMessage({ type: 'changed', revision });
  } catch {
    // BroadcastChannel is an enhancement; revision checks still protect writes.
  }
}

async function invictusWriteSnapshotInternal(snapshot, metaPatch = {}, {
  expectedRevision = undefined,
  allowUninitialized = false,
} = {}) {
  const ordered = invictusWithSortOrder(snapshot);
  invictusAssertValidSnapshot(ordered);
  const db = await invictusOpenDb();

  const result = await new Promise((resolve, reject) => {
    const transaction = db.transaction(INVICTUS_ALL_STORES, 'readwrite');
    let failure = null;
    let nextMeta = null;
    transaction.oncomplete = () => {
      if (failure) reject(failure);
      else resolve({ snapshot: ordered, meta: nextMeta });
    };
    transaction.onerror = () => {
      reject(failure || transaction.error || invictusError('Could not save INVICTUS data.'));
    };
    transaction.onabort = () => {
      reject(failure || transaction.error ||
        invictusError('Saving INVICTUS data was cancelled.', 'TRANSACTION_ABORTED'));
    };

    const metaRequest = transaction.objectStore('meta').get('state');
    metaRequest.onerror = () => {
      failure = metaRequest.error || invictusError('Could not read database metadata.');
      try { transaction.abort(); } catch { /* Original failure is retained. */ }
    };
    metaRequest.onsuccess = () => {
      try {
        const currentMeta = metaRequest.result || null;
        const currentRevision = currentMeta?.revision || 0;
        if (!allowUninitialized && !currentMeta?.initialized) {
          throw invictusError('INVICTUS database is not initialised.', 'NOT_INITIALIZED');
        }
        if (expectedRevision !== undefined && expectedRevision !== currentRevision) {
          throw invictusError(
            'INVICTUS data changed in another tab. Reload before saving again.',
            'REVISION_CONFLICT',
            { expectedRevision, currentRevision }
          );
        }
        nextMeta = {
          ...(currentMeta || {}),
          ...metaPatch,
          id: 'state',
          initialized: true,
          schemaVersion: INVICTUS_SCHEMA_VERSION,
          revision: currentRevision + 1,
          updatedAt: invictusNow(),
        };
        for (const store of INVICTUS_DATA_STORES) {
          const objectStore = transaction.objectStore(store);
          objectStore.clear();
          for (const record of ordered[store]) objectStore.put(invictusClone(record));
        }
        transaction.objectStore('meta').put(invictusClone(nextMeta));
      } catch (error) {
        failure = error;
        try { transaction.abort(); } catch { /* Original failure is retained. */ }
      }
    };
  });

  invictusRevision = result.meta.revision;
  invictusBroadcastChange(result.meta.revision);
  return result;
}

function invictusQueueWrite(operation) {
  const run = invictusWriteQueue.then(operation, operation);
  invictusWriteQueue = run.catch(() => {});
  return run;
}

function invictusWithWriteLock(operation) {
  const locks = globalThis.navigator?.locks;
  if (locks && typeof locks.request === 'function') {
    return invictusQueueWrite(() =>
      locks.request('invictus-db-write', { mode: 'exclusive' }, operation));
  }
  return invictusQueueWrite(operation);
}

function invictusReadLegacyRaw() {
  if (!globalThis.localStorage) {
    throw invictusError(
      'Previous INVICTUS storage is not available in this browser or browsing mode.',
      'LEGACY_STORAGE_UNAVAILABLE'
    );
  }
  try {
    return globalThis.localStorage.getItem(INVICTUS_STORAGE_KEY);
  } catch (cause) {
    const error = invictusError(
      'Previous INVICTUS data could not be accessed. It has not been changed.',
      'LEGACY_STORAGE_UNAVAILABLE'
    );
    error.cause = cause;
    throw error;
  }
}

async function invictusInitializeInternal(options = {}) {
  const { meta, snapshot } = await invictusReadMetaAndSnapshot();
  if (meta?.initialized) {
    const errors = invictusValidateSnapshot(snapshot);
    if (errors.length) {
      throw invictusError(
        'Stored INVICTUS data failed validation. It has been preserved for recovery.',
        'CORRUPT_SNAPSHOT',
        errors
      );
    }
    return meta;
  }

  // Legacy localStorage belongs to the guest space only; an account
  // space starts clean and never auto-claims pre-account data.
  const raw = invictusAccountUid ? null : invictusReadLegacyRaw();
  let initialSnapshot;
  let migratedFrom;
  let migrationWarnings = [];

  if (raw === null) {
    const converted = invictusConvertLegacyState(
      invictusClone(DEFAULT_INVICTUS_DB),
      { source: 'defaults' }
    );
    initialSnapshot = converted.snapshot;
    migrationWarnings = converted.warnings;
    migratedFrom = 'defaults';
  } else {
    try {
      const parsed = JSON.parse(raw);
      const converted = invictusConvertLegacyState(parsed, { source: INVICTUS_STORAGE_KEY });
      initialSnapshot = converted.snapshot;
      migrationWarnings = converted.warnings;
      migratedFrom = INVICTUS_STORAGE_KEY;
    } catch (cause) {
      if (!options.discardCorruptLegacy) {
        const detailText = Array.isArray(cause.details)
          ? cause.details.join(' ')
          : cause.message;
        const error = invictusError(
          `Your previous INVICTUS data could not be migrated safely. It has been left untouched for recovery. ${detailText}`,
          'CORRUPT_LEGACY_DATA',
          cause.details || cause.message
        );
        error.cause = cause;
        throw error;
      }
      const converted = invictusConvertLegacyState(
        invictusClone(DEFAULT_INVICTUS_DB),
        { source: 'corrupt-legacy-discarded-by-user' }
      );
      initialSnapshot = converted.snapshot;
      migrationWarnings = [
        ...converted.warnings,
        'Previous data could not be migrated and was left untouched in localStorage.',
      ];
      migratedFrom = 'corrupt-legacy-discarded-by-user';
    }
  }

  const expectedChecksum = await invictusChecksum(initialSnapshot);
  let written;
  try {
    written = await invictusWriteSnapshotInternal(initialSnapshot, {
      migratedFrom,
      migratedAt: invictusNow(),
      createdAt: invictusNow(),
      migrationWarnings,
      migrationChecksum: expectedChecksum,
    }, { expectedRevision: meta?.revision || 0, allowUninitialized: true });
  } catch (error) {
    if (error.code !== 'REVISION_CONFLICT') throw error;
    // Without Web Locks, another tab may have completed first-run migration
    // first. Use its verified database instead of overwriting it.
    const current = await invictusReadMetaAndSnapshot();
    if (!current.meta?.initialized) throw error;
    invictusAssertValidSnapshot(current.snapshot);
    return current.meta;
  }

  const verified = await invictusReadMetaAndSnapshot();
  const actualChecksum = await invictusChecksum(verified.snapshot);
  const expectedCounts = invictusSnapshotCounts(initialSnapshot);
  const actualCounts = invictusSnapshotCounts(verified.snapshot);
  if (JSON.stringify(expectedCounts) !== JSON.stringify(actualCounts) ||
      expectedChecksum !== actualChecksum) {
    throw invictusError(
      'Database migration verification failed. Legacy data was left untouched.',
      'MIGRATION_FAILED',
      { expectedCounts, actualCounts, expectedChecksum, actualChecksum }
    );
  }
  return written.meta;
}

function invictusInitialize(options = {}) {
  if (invictusInitPromise && !options.discardCorruptLegacy) return invictusInitPromise;
  const promise = invictusWithWriteLock(() => invictusInitializeInternal(options));
  invictusInitPromise = promise;
  promise.catch(() => {
    if (invictusInitPromise === promise) invictusInitPromise = null;
  });
  return promise;
}

async function invictusLoadSnapshot() {
  await invictusInitialize();
  const { snapshot } = await invictusReadMetaAndSnapshot({ validate: true });
  return invictusStripAppLock(snapshot);
}

async function invictusMutateSnapshot(mutator, metaPatch = {}) {
  await invictusInitialize();
  return invictusWithWriteLock(async () => {
    const { meta, snapshot } = await invictusReadMetaAndSnapshot({ validate: true });
    const draft = invictusClone(snapshot);
    const result = await mutator(draft);
    const written = await invictusWriteSnapshotInternal(draft, metaPatch, {
      expectedRevision: meta?.revision || 0,
    });
    return { result, snapshot: written.snapshot, meta: written.meta };
  });
}

async function invictusReplaceSnapshot(snapshot, {
  rollback = true,
  allowCorruptCurrent = false,
  metaPatch = {},
} = {}) {
  if (!allowCorruptCurrent) await invictusInitialize();
  return invictusWithWriteLock(async () => {
    if (!allowCorruptCurrent) {
      // Re-check under the lock; another tab may have initialised or changed
      // data after the unlocked initialisation check.
      await invictusInitializeInternal();
    }
    const current = await invictusReadMetaAndSnapshot();
    const currentErrors = current.meta?.initialized
      ? invictusValidateSnapshot(current.snapshot)
      : [];
    const patch = { ...metaPatch };
    if (rollback) {
      if (currentErrors.length) {
        patch.corruptSnapshotArchive = current.snapshot;
        patch.corruptSnapshotArchivedAt = invictusNow();
        patch.corruptSnapshotErrors = currentErrors;
      } else if (current.meta?.initialized) {
        patch.rollbackSnapshot = current.snapshot;
        patch.rollbackCreatedAt = invictusNow();
      }
    }
    return invictusWriteSnapshotInternal(snapshot, patch, {
      expectedRevision: current.meta?.revision || 0,
      allowUninitialized: allowCorruptCurrent || !current.meta?.initialized,
    });
  });
}

function invictusFindRecord(records, id, label) {
  const record = records.find((item) => item.id === id);
  if (!record) throw invictusError(`${label} "${id}" was not found.`, 'NOT_FOUND');
  return record;
}

function invictusApplyPatch(record, patch) {
  if (!invictusIsObject(patch)) {
    throw invictusError('Update values must be an object.', 'VALIDATION_FAILED');
  }
  if (invictusHasOwn(patch, 'id') && patch.id !== record.id) {
    throw invictusError('Record id cannot be changed.', 'VALIDATION_FAILED');
  }
  return {
    ...record,
    ...invictusClone(patch),
    id: record.id,
    createdAt: record.createdAt || invictusNow(),
    updatedAt: invictusNow(),
  };
}

function invictusCrud(store, label, prefix, prepareCreate, prepareUpdate) {
  return {
    async list(filter) {
      const snapshot = await invictusLoadSnapshot();
      const records = invictusSortRecords(snapshot[store]).map((record) => invictusClone(record));
      return typeof filter === 'function' ? records.filter(filter) : records;
    },
    async get(id) {
      const snapshot = await invictusLoadSnapshot();
      return invictusClone(invictusFindRecord(snapshot[store], id, label));
    },
    async create(input = {}) {
      const { result } = await invictusMutateSnapshot((draft) => {
        const now = invictusNow();
        let record = {
          ...invictusClone(input),
          id: invictusCleanString(input.id) || invictusMakeId(prefix),
          createdAt: input.createdAt || now,
          updatedAt: input.updatedAt || input.createdAt || now,
        };
        if (prepareCreate) record = prepareCreate(record, draft) || record;
        if (draft[store].some((item) => item.id === record.id)) {
          throw invictusError(`${label} id "${record.id}" already exists.`, 'DUPLICATE_ID');
        }
        draft[store].push(record);
        return invictusClone(record);
      });
      return result;
    },
    async update(id, patch = {}) {
      const { result } = await invictusMutateSnapshot((draft) => {
        const index = draft[store].findIndex((item) => item.id === id);
        if (index < 0) throw invictusError(`${label} "${id}" was not found.`, 'NOT_FOUND');
        let record = invictusApplyPatch(draft[store][index], patch);
        if (prepareUpdate) record = prepareUpdate(record, draft, draft[store][index]) || record;
        draft[store][index] = record;
        return invictusClone(record);
      });
      return result;
    },
    async remove(id) {
      const { result } = await invictusMutateSnapshot((draft) => {
        const index = draft[store].findIndex((item) => item.id === id);
        if (index < 0) throw invictusError(`${label} "${id}" was not found.`, 'NOT_FOUND');
        const [removed] = draft[store].splice(index, 1);
        return invictusClone(removed);
      });
      return result;
    },
  };
}

function invictusPrepareSubject(record) {
  const name = invictusCleanString(record.name);
  return {
    ...record,
    name,
    normalizedName: invictusNormalizeName(name),
    note: typeof record.note === 'string' ? record.note : '',
    attendanceBaselineAttended: record.attendanceBaselineAttended ?? 0,
    attendanceBaselineTotal: record.attendanceBaselineTotal ?? 0,
  };
}

const invictusSubjectsApi = {
  ...invictusCrud('subjects', 'Subject', 'subject', invictusPrepareSubject, invictusPrepareSubject),
  async search(query = '') {
    const normalizedQuery = invictusNormalizeName(query);
    const subjects = await this.list();
    if (!normalizedQuery) return subjects;
    return subjects.filter((subject) =>
      subject.normalizedName.includes(normalizedQuery));
  },
  async create(input = {}) {
    const values = typeof input === 'string' ? { name: input } : input;
    return invictusCrud(
      'subjects', 'Subject', 'subject', invictusPrepareSubject, invictusPrepareSubject
    ).create(values);
  },
  async remove(id) {
    const { result } = await invictusMutateSnapshot((draft) => {
      const subject = invictusFindRecord(draft.subjects, id, 'Subject');
      const counts = {
        assessments: draft.assessments.filter((item) => item.subjectId === id).length,
        attendanceRecords: draft.attendanceRecords.filter((item) => item.subjectId === id).length,
        chapters: draft.chapters.filter((item) => item.subjectId === id).length,
        tasksUnlinked: draft.tasks.filter((item) => item.subjectId === id).length,
        timetableEntriesUnlinked: draft.timetableEntries.filter((item) => item.subjectId === id).length,
        notesUnlinked: draft.notes.filter((item) => item.subjectId === id).length,
        focusSessionsUnlinked: draft.focusSessions
          .filter((item) => item.subjectId === id).length,
      };
      draft.subjects = draft.subjects.filter((item) => item.id !== id);
      draft.assessments = draft.assessments.filter((item) => item.subjectId !== id);
      draft.attendanceRecords = draft.attendanceRecords.filter((item) => item.subjectId !== id);
      draft.chapters = draft.chapters.filter((item) => item.subjectId !== id);
      draft.tasks = draft.tasks.map((task) => task.subjectId === id
        ? { ...task, subjectId: null, subject: task.subject || subject.name, updatedAt: invictusNow() }
        : task);
      draft.timetableEntries = draft.timetableEntries.map((entry) => entry.subjectId === id
        ? { ...entry, subjectId: null, updatedAt: invictusNow() }
        : entry);
      draft.notes = draft.notes.map((note) => note.subjectId === id
        ? { ...note, subjectId: null, updatedAt: invictusNow() }
        : note);
      draft.focusSessions = draft.focusSessions.map((session) =>
        session.subjectId === id
          ? { ...session, subjectId: null, updatedAt: invictusNow() }
          : session);
      return { subject: invictusClone(subject), counts };
    });
    return result;
  },
};

const invictusAttendanceApi = {
  ...invictusCrud('attendanceRecords', 'Attendance record', 'attendance'),
  async create(input = {}) {
    const { result } = await invictusMutateSnapshot((draft) => {
      const existing = draft.attendanceRecords.find((record) =>
        record.subjectId === input.subjectId && record.date === input.date);
      const now = invictusNow();
      if (existing) {
        const updated = {
          ...existing,
          ...invictusClone(input),
          id: existing.id,
          createdAt: existing.createdAt || now,
          updatedAt: now,
        };
        draft.attendanceRecords = draft.attendanceRecords.map((record) =>
          record.id === existing.id ? updated : record);
        return invictusClone(updated);
      }
      const record = {
        ...invictusClone(input),
        id: invictusCleanString(input.id) || invictusMakeId('attendance'),
        createdAt: input.createdAt || now,
        updatedAt: input.updatedAt || input.createdAt || now,
      };
      if (draft.attendanceRecords.some((item) => item.id === record.id)) {
        throw invictusError(`Attendance record id "${record.id}" already exists.`, 'DUPLICATE_ID');
      }
      draft.attendanceRecords.push(record);
      return invictusClone(record);
    });
    return result;
  },
};

function invictusPreviewImportData(data) {
  try {
    if (!invictusIsObject(data)) {
      throw invictusConversionError(['Imported file must contain a JSON object.']);
    }
    let format;
    let snapshot;
    let warnings = [];
    if (data.app === 'INVICTUS' && invictusIsObject(data.data)) {
      if (![2, 3, 4, INVICTUS_SCHEMA_VERSION].includes(data.schemaVersion)) {
        throw invictusConversionError([
          `Unsupported INVICTUS schema version "${data.schemaVersion}".`,
        ]);
      }
      format = `invictus-export-v${data.schemaVersion}`;
      snapshot = invictusNormalizeImportedSnapshot(data.data);
    } else if (INVICTUS_DATA_STORES.some((store) => invictusHasOwn(data, store)) &&
               !invictusHasOwn(data, 'subjects')) {
      format = 'snapshot';
      snapshot = invictusNormalizeImportedSnapshot(data);
    } else {
      format = 'legacy-state';
      const converted = invictusConvertLegacyState(data, { source: 'json-import' });
      snapshot = invictusStripAppLock(converted.snapshot);
      warnings = converted.warnings;
    }
    // Step 27: disclose identity/security-relevant settings in preview.
    const settingsById = Object.fromEntries(
      snapshot.settings.map((setting) => [setting.id, setting.value || {}]));
    const share = settingsById.preferences?.aiShare || {};
    return {
      ok: true,
      format,
      counts: invictusSnapshotCounts(snapshot),
      summary: {
        profileName: settingsById.profile?.name || '',
        studentId: settingsById.profile?.studentId || '',
        exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
        aiBackendUrl: settingsById.preferences?.aiBackendUrl || '',
        aiShare: ['subjects', 'marks', 'attendance', 'tasks', 'notes', 'habits', 'goals', 'focus']
          .map((key) => `${key} ${share[key] === false ? 'off' : 'on'}`).join(', '),
      },
      warnings,
      errors: [],
      snapshot,
    };
  } catch (error) {
    return {
      ok: false,
      format: null,
      counts: null,
      warnings: [],
      errors: error.details || [error.message],
      snapshot: null,
    };
  }
}

// Step 27: exports carry checksum+counts; verify them when present so
// a tampered/corrupted backup is rejected, not silently imported.
async function invictusVerifyImportIntegrity(data) {
  if (!invictusIsObject(data) || data.app !== 'INVICTUS' ||
      !invictusIsObject(data.data)) {
    return { present: false, ok: true, errors: [] };
  }
  const errors = [];
  const present = typeof data.checksum === 'string' && data.checksum.length > 0;
  if (present) {
    const actual = await invictusChecksum(data.data);
    if (actual !== data.checksum) {
      errors.push('Backup checksum does not match its contents. The file may be corrupted or altered.');
    }
  }
  if (invictusIsObject(data.counts)) {
    const snapshot = invictusNormalizeImportedSnapshot(data.data);
    const actualCounts = invictusSnapshotCounts(snapshot);
    for (const store of INVICTUS_DATA_STORES) {
      if (data.counts[store] !== undefined &&
          data.counts[store] !== actualCounts[store]) {
        errors.push(`Backup record counts do not match (${store}).`);
        break;
      }
    }
  }
  return { present, ok: errors.length === 0, errors };
}

const InvictusDB = {
  constants: {
    get databaseName() { return invictusActiveDbName; },
    databaseVersion: INVICTUS_DB_VERSION,
    schemaVersion: INVICTUS_SCHEMA_VERSION,
    legacyStorageKey: INVICTUS_STORAGE_KEY,
    stores: [...INVICTUS_DATA_STORES],
  },
  makeId: invictusMakeId,
  async ready(options = {}) {
    return invictusInitialize(options);
  },
  async getMeta() {
    const { meta, snapshot } = await invictusReadMetaAndSnapshot();
    if (!meta) return null;
    const { rollbackSnapshot, corruptSnapshotArchive, ...safeMeta } = meta;
    return {
      ...invictusClone(safeMeta),
      hasRollback: Boolean(rollbackSnapshot),
      hasCorruptSnapshotArchive: Boolean(corruptSnapshotArchive),
      counts: invictusSnapshotCounts(snapshot),
    };
  },
  async getRevision() {
    const { meta } = await invictusReadMetaAndSnapshot();
    return meta?.revision || 0;
  },
  async loadState() {
    const snapshot = await invictusLoadSnapshot();
    return invictusSnapshotToLegacyState(snapshot);
  },
  // Step 43: switch the active IndexedDB space by Firebase UID
  // (null = guest/legacy). Closes the current connection first.
  async setAccountSpace(uid) {
    const name = uid
      ? `invictus-db-${String(uid).replace(/[^A-Za-z0-9_-]/g, '')}`
      : INVICTUS_DB_NAME;
    if (uid && name === 'invictus-db-') {
      throw invictusError('Invalid account id.', 'INVALID_ACCOUNT');
    }
    if (name === invictusActiveDbName && invictusInitPromise) {
      return { space: name, uid: invictusAccountUid, changed: false };
    }
    if (invictusDbPromise) {
      try { (await invictusDbPromise).close(); } catch { /* reopen below */ }
    }
    invictusDbPromise = null;
    invictusInitPromise = null;
    invictusRevision = 0;
    invictusActiveDbName = name;
    invictusAccountUid = uid || null;
    await invictusInitialize();
    return { space: name, uid: invictusAccountUid, changed: true };
  },
  accountSpace() {
    return { space: invictusActiveDbName, uid: invictusAccountUid };
  },
  // Read the guest/legacy space without switching (for explicit,
  // confirmed import into an account; original stays untouched).
  async readGuestState() {
    if (!invictusAccountUid) return invictusLoadSnapshot()
      .then((snapshot) => invictusSnapshotToLegacyState(snapshot));
    const db = await new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(
        INVICTUS_DB_NAME, INVICTUS_DB_VERSION);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ||
        invictusError('Could not open guest data.'));
    });
    try {
      const transaction = db.transaction(INVICTUS_ALL_STORES, 'readonly');
      const done = invictusTransactionDone(transaction);
      const requests = INVICTUS_ALL_STORES.map((store) =>
        invictusRequestToPromise(transaction.objectStore(store).getAll()));
      const [results] = await Promise.all([Promise.all(requests), done]);
      const byStore = Object.fromEntries(INVICTUS_ALL_STORES
        .map((store, i) => [store, results[i]]));
      const snapshot = invictusEmptySnapshot();
      for (const store of INVICTUS_DATA_STORES) {
        snapshot[store] = invictusSortRecords(byStore[store]);
      }
      return invictusSnapshotToLegacyState(
        invictusStripAppLock(snapshot));
    } finally { db.close(); }
  },
  async saveState(state, { expectedRevision = invictusRevision } = {}) {
    await invictusInitialize();
    const converted = invictusConvertLegacyState(state, { source: 'app-state' });
    // Preserve a rollback/archive record that is not represented in UI state.
    const current = await invictusReadMetaAndSnapshot({ validate: true });
    if (!invictusHasOwn(state, 'notes')) {
      // A state object from before Step 7 must not wipe saved notes.
      converted.snapshot.notes = invictusClone(current.snapshot.notes);
    }
    for (const store of ['focusSessions', 'habits', 'expenses', 'studyItems']) {
      if (!invictusHasOwn(state, store)) {
        // A state object from before Step 10 must not wipe life data.
        converted.snapshot[store] = invictusClone(current.snapshot[store]);
      }
    }
    // A state object from before Step 11 must not wipe the new profile
    // fields or reset the onboarding flag.
    const currentSettings = Object.fromEntries(
      current.snapshot.settings.map((setting) => [setting.id, setting.value]));
    const convertedSettings = Object.fromEntries(
      converted.snapshot.settings.map((setting) => [setting.id, setting.value]));
    for (const field of ['focusArea', 'bio', 'studentId', 'className',
      'division', 'rollNumber', 'profileGoal', 'selectedSubjectIds',
      'photoDataUrl']) {
      if (!invictusHasOwn(state.profile || {}, field) &&
          currentSettings.profile?.[field] !== undefined) {
        convertedSettings.profile[field] =
          invictusClone(currentSettings.profile[field]);
      }
    }
    for (const field of ['onboardingCompleted', 'onboardingCompletedAt',
      'accent', 'language', 'aiShare', 'aiShareConsentVersion', 'aiHistory', 'aiMemory', 'wellnessLogs', 'inboxItems', 'financeAccounts', 'financeRecurring', 'financeSavings', 'recycleBin', 'recentSections', 'favouriteSections', 'appLock', 'journalLockEnabled', 'lastBackupAt', 'routines', 'wishlistItems', 'vaultItems', 'debts', 'alarms', 'activityHistory', 'dashboardOrder', 'notificationPrefs', 'dashboardWidgets', 'aiBackendUrl', 'educationProfile', 'boardRequests', 'subjectCombination']) {
      if (!invictusHasOwn(state.preferences || {}, field) &&
          currentSettings.preferences?.[field] !== undefined) {
        convertedSettings.preferences[field] =
          invictusClone(currentSettings.preferences[field]);
      }
    }
    const archive = current.snapshot.settings.find((setting) => setting.id === 'legacyArchive');
    if (archive && !converted.snapshot.settings.some((setting) => setting.id === 'legacyArchive')) {
      converted.snapshot.settings.push(invictusClone(archive));
    }
    const written = await invictusWithWriteLock(() =>
      invictusWriteSnapshotInternal(converted.snapshot, {}, { expectedRevision }));
    return {
      state: invictusSnapshotToLegacyState(written.snapshot),
      revision: written.meta.revision,
      warnings: converted.warnings,
    };
  },
  subjects: invictusSubjectsApi,
  assessments: invictusCrud('assessments', 'Assessment', 'assessment'),
  attendance: invictusAttendanceApi,
  chapters: invictusCrud('chapters', 'Chapter', 'chapter', (record) => ({
    ...record,
    xpAwarded: record.xpAwarded ?? (record.done === true),
  })),
  tasks: invictusCrud('tasks', 'Task', 'task', (record) => ({
    ...record,
    subjectId: record.subjectId ?? null,
    subject: typeof record.subject === 'string' ? record.subject : 'General',
    due: typeof record.due === 'string' ? record.due : 'Tomorrow',
    dueDate: record.dueDate ?? null,
    dueTime: record.dueTime ?? null,
    kind: record.kind ?? 'homework',
    starred: record.starred ?? false,
    subtasks: Array.isArray(record.subtasks) ? record.subtasks : [],
    priority: record.priority ?? 'Medium',
    done: record.done ?? false,
    reminderAt: record.reminderAt ?? null,
    completedAt: record.completedAt ?? null,
    xpAwarded: record.xpAwarded ?? (record.done === true),
  })),
  timetable: invictusCrud('timetableEntries', 'Timetable entry', 'timetable', (record) => ({
    ...record,
    subjectId: record.subjectId ?? null,
    time: typeof record.time === 'string' ? record.time : '',
    dayOfWeek: record.dayOfWeek ?? null,
    date: record.date ?? null,
    startTime: record.startTime ?? null,
    endTime: record.endTime ?? null,
    tag: typeof record.tag === 'string' ? record.tag : 'Class',
  })),
  events: invictusCrud('events', 'Event', 'event', (record) => ({
    ...record,
    type: typeof record.type === 'string' ? record.type : 'Event',
    startTime: record.startTime ?? null,
    endTime: record.endTime ?? null,
  })),
  goals: invictusCrud('goals', 'Goal', 'goal', (record) => ({
    ...record,
    unit: record.unit ?? null,
    targetDate: record.targetDate ?? null,
    xpAwarded: record.xpAwarded ??
      (Number(record.target) > 0 && Number(record.current) >= Number(record.target)),
  })),
  notes: {
    ...invictusCrud('notes', 'Note', 'note', (record) => ({
      ...record,
      title: typeof record.title === 'string' ? record.title : '',
      body: typeof record.body === 'string' ? record.body : '',
      tags: Array.isArray(record.tags) ? record.tags : [],
      pinned: record.pinned === true,
      kind: ['note', 'daily', 'quick'].includes(record.kind) ? record.kind : 'note',
      date: record.date ?? null,
      subjectId: record.subjectId ?? null,
    })),
    async search(query = '') {
      const notes = await this.list();
      const needle = String(query || '').trim().toLocaleLowerCase();
      if (!needle) return notes;
      return notes.filter((note) =>
        [note.title, note.body, (note.tags || []).join(' ')]
          .join('\n').toLocaleLowerCase().includes(needle));
    },
  },
  notifications: invictusCrud('notifications', 'Notification', 'notification'),
  focusSessions: invictusCrud('focusSessions', 'Focus session', 'focus', (record) => ({
    ...record,
    mode: record.mode ?? 'focus',
    status: record.status ?? 'completed',
    label: typeof record.label === 'string' ? record.label : '',
    subjectId: record.subjectId ?? null,
    startedAt: record.startedAt ?? null,
    endedAt: record.endedAt ?? null,
    xpAwarded: record.xpAwarded ??
      ((record.mode ?? 'focus') === 'focus' &&
       (record.status ?? 'completed') === 'completed'),
  })),
  habits: invictusCrud('habits', 'Habit', 'habit', (record) => ({
    ...record,
    note: typeof record.note === 'string' ? record.note : '',
    targetDaysPerWeek: record.targetDaysPerWeek ?? 7,
    checkIns: Array.isArray(record.checkIns)
      ? [...new Set(record.checkIns)].sort() : [],
    archived: record.archived === true,
  })),
  expenses: invictusCrud('expenses', 'Expense', 'expense', (record) => ({
    ...record,
    kind: record.kind ?? 'expense',
    note: typeof record.note === 'string' ? record.note : '',
  })),
  settings: {
    async get() {
      const snapshot = await invictusLoadSnapshot();
      const byId = Object.fromEntries(snapshot.settings.map((setting) => [setting.id, setting.value]));
      return {
        profile: invictusClone(byId.profile),
        preferences: invictusClone(byId.preferences),
        progress: invictusClone(byId.progress),
        legacyArchive: byId.legacyArchive ? invictusClone(byId.legacyArchive) : null,
      };
    },
    async update(patch = {}) {
      const { result } = await invictusMutateSnapshot((draft) => {
        for (const key of ['profile', 'preferences', 'progress']) {
          if (!invictusHasOwn(patch, key)) continue;
          if (!invictusIsObject(patch[key])) {
            throw invictusError(`Settings ${key} must be an object.`, 'VALIDATION_FAILED');
          }
          const index = draft.settings.findIndex((setting) => setting.id === key);
          draft.settings[index] = {
            ...draft.settings[index],
            value: { ...draft.settings[index].value, ...invictusClone(patch[key]) },
          };
        }
        const byId = Object.fromEntries(draft.settings.map((setting) => [setting.id, setting.value]));
        return {
          profile: invictusClone(byId.profile),
          preferences: invictusClone(byId.preferences),
          progress: invictusClone(byId.progress),
        };
      });
      return result;
    },
  },
  async exportData() {
    await invictusInitialize();
    const { meta, snapshot: rawSnapshot } = await invictusReadMetaAndSnapshot({ validate: true });
    const snapshot = invictusStripAppLock(invictusClone(rawSnapshot));
    return {
      app: 'INVICTUS',
      schemaVersion: INVICTUS_SCHEMA_VERSION,
      exportedAt: invictusNow(),
      revision: meta?.revision || 0,
      counts: invictusSnapshotCounts(snapshot),
      checksum: await invictusChecksum(snapshot),
      data: snapshot,
    };
  },
  previewImport(data) {
    const preview = invictusPreviewImportData(data);
    const { snapshot, ...publicPreview } = preview;
    return publicPreview;
  },
  async verifyImportIntegrity(data) {
    return invictusVerifyImportIntegrity(data);
  },
  async importData(data, { confirmed = false } = {}) {
    if (!confirmed) {
      throw invictusError(
        'Import requires explicit confirmation after preview.',
        'CONFIRMATION_REQUIRED'
      );
    }
    const preview = invictusPreviewImportData(data);
    if (!preview.ok) {
      throw invictusConversionError(preview.errors);
    }
    const integrity = await invictusVerifyImportIntegrity(data);
    if (!integrity.ok) {
      throw invictusConversionError(integrity.errors);
    }
    const written = await invictusReplaceSnapshot(preview.snapshot, {
      rollback: true,
      allowCorruptCurrent: true,
      metaPatch: {
        lastImportAt: invictusNow(),
        lastImportFormat: preview.format,
        lastImportWarnings: preview.warnings,
      },
    });
    return {
      format: preview.format,
      counts: preview.counts,
      warnings: preview.warnings,
      revision: written.meta.revision,
      state: invictusSnapshotToLegacyState(written.snapshot),
    };
  },
  async restoreRollback({ confirmed = false } = {}) {
    if (!confirmed) {
      throw invictusError('Rollback restore requires explicit confirmation.', 'CONFIRMATION_REQUIRED');
    }
    const { meta } = await invictusReadMetaAndSnapshot();
    if (!meta?.rollbackSnapshot) {
      throw invictusError('No rollback snapshot is available.', 'NO_ROLLBACK');
    }
    const snapshot = invictusNormalizeImportedSnapshot(meta.rollbackSnapshot);
    const written = await invictusReplaceSnapshot(snapshot, {
      rollback: true,
      allowCorruptCurrent: true,
      metaPatch: { lastRollbackRestoreAt: invictusNow() },
    });
    return {
      revision: written.meta.revision,
      counts: invictusSnapshotCounts(written.snapshot),
      state: invictusSnapshotToLegacyState(written.snapshot),
    };
  },
  async resetData({ confirmed = false } = {}) {
    if (!confirmed) {
      throw invictusError('Reset requires explicit confirmation.', 'CONFIRMATION_REQUIRED');
    }
    const converted = invictusConvertLegacyState(
      invictusClone(DEFAULT_INVICTUS_DB),
      { source: 'reset' }
    );
    const written = await invictusReplaceSnapshot(converted.snapshot, {
      rollback: true,
      allowCorruptCurrent: true,
      metaPatch: { lastResetAt: invictusNow() },
    });
    invictusInitPromise = Promise.resolve(written.meta);
    return {
      revision: written.meta.revision,
      state: invictusSnapshotToLegacyState(written.snapshot),
    };
  },
  async getRecoveryInfo() {
    let meta = null;
    let snapshot = null;
    let snapshotErrors = [];
    try {
      ({ meta, snapshot } = await invictusReadMetaAndSnapshot());
      if (meta?.initialized) snapshotErrors = invictusValidateSnapshot(snapshot);
    } catch (error) {
      snapshotErrors = [error.message];
    }
    let legacyRaw = null;
    let legacyError = null;
    try {
      legacyRaw = invictusReadLegacyRaw();
    } catch (error) {
      legacyError = error.message;
    }
    return {
      initialized: Boolean(meta?.initialized),
      revision: meta?.revision || 0,
      snapshotErrors,
      hasRollback: Boolean(meta?.rollbackSnapshot),
      hasCorruptSnapshotArchive: Boolean(meta?.corruptSnapshotArchive),
      hasLegacyData: legacyRaw !== null,
      legacyError,
    };
  },
  getLegacyRaw() {
    return invictusReadLegacyRaw();
  },
  async recoverFromLegacy({ confirmed = false } = {}) {
    if (!confirmed) {
      throw invictusError('Legacy recovery requires explicit confirmation.', 'CONFIRMATION_REQUIRED');
    }
    const raw = invictusReadLegacyRaw();
    if (raw === null) throw invictusError('No legacy INVICTUS data was found.', 'NOT_FOUND');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (cause) {
      const error = invictusError('Legacy INVICTUS data is not valid JSON.', 'CORRUPT_LEGACY_DATA');
      error.cause = cause;
      throw error;
    }
    const converted = invictusConvertLegacyState(parsed, { source: 'legacy-recovery' });
    const written = await invictusReplaceSnapshot(converted.snapshot, {
      rollback: true,
      allowCorruptCurrent: true,
      metaPatch: { lastLegacyRecoveryAt: invictusNow() },
    });
    invictusInitPromise = Promise.resolve(written.meta);
    return {
      revision: written.meta.revision,
      warnings: converted.warnings,
      state: invictusSnapshotToLegacyState(written.snapshot),
    };
  },
  onExternalChange(listener) {
    if (typeof listener !== 'function') return () => {};
    invictusExternalChangeListeners.add(listener);
    // Ensure the channel exists so messages from other tabs are received.
    invictusBroadcastChange(invictusRevision);
    return () => invictusExternalChangeListeners.delete(listener);
  },
};

globalThis.InvictusDB = InvictusDB;

async function loadInvictusDb(options = {}) {
  await invictusInitialize(options);
  return InvictusDB.loadState();
}

async function saveInvictusDb(db, options = {}) {
  const result = await InvictusDB.saveState(db, options);
  return result.state;
}

async function resetInvictusDb(options = {}) {
  const result = await InvictusDB.resetData(options);
  return result.state;
}
