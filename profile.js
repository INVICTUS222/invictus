/*
 * Step 11 — Profile + onboarding (pure helpers, no DOM, no network).
 *
 * INVICTUS data is local-only; Step 13 added the account screen and
 * Firebase-ready code (auth.js), blocked until HARI's config exists.
 * Nothing here creates an account or stores a password. Onboarding saves
 * the profile fields HARI types, on this device, in IndexedDB.
 *
 * Safety rules encoded here:
 * - Onboarding is shown automatically only on a genuinely clean setup.
 *   An existing user (any real records, progress, or profile details
 *   beyond the clean default) is never trapped in it after upgrading.
 * - Completing or skipping onboarding never overwrites records and never
 *   clears profile fields the user did not touch.
 * - Invalid profile input is rejected with a reason; nothing is saved.
 */

const PROFILE_TEXT_LIMITS = {
  name: 80,
  classDivision: 80,
  institution: 120,
  academicYear: 40,
  educationSystem: 120,
  gradingSystem: 120,
  focusArea: 120,
  bio: 300,
  // Step 21 extended profile. All optional, empty until HARI types
  // them; classDivision above stays as the legacy combined field.
  studentId: 40,
  className: 40,
  division: 20,
  rollNumber: 20,
  profileGoal: 200,
};

// Step 21 profile picture: a small local thumbnail only. The input
// file is type/size checked, then downscaled in the browser until
// the stored data URL fits the existing 10,000-char settings limit,
// so no schema/store change is needed and backups stay small.
const PROFILE_PHOTO_MAX_INPUT_BYTES = 2 * 1024 * 1024;
const PROFILE_PHOTO_MAX_DATA_URL_LENGTH = 9500;
const PROFILE_PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function profilePhotoDataUrlValid(value) {
  return typeof value === 'string' && value.length <= PROFILE_PHOTO_MAX_DATA_URL_LENGTH &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function profilePhotoFileError(file) {
  if (!file) return 'Choose a profile picture first.';
  if (!PROFILE_PHOTO_TYPES.includes(file.type)) {
    return 'Profile picture must be a PNG, JPEG or WebP image.';
  }
  if (!Number.isFinite(file.size) || file.size <= 0) return 'That image file looks empty.';
  if (file.size > PROFILE_PHOTO_MAX_INPUT_BYTES) {
    return 'Profile picture must be 2 MB or smaller. Choose a smaller image.';
  }
  return '';
}

// Fields that count toward the "profile setup" progress ring. Name is
// always present on a clean setup, so it is not counted as progress.
const PROFILE_SETUP_FIELDS = [
  { key: 'classDivision', label: 'Class / division' },
  { key: 'institution', label: 'College / institution' },
  { key: 'academicYear', label: 'Academic year' },
  { key: 'educationSystem', label: 'Education system' },
  { key: 'gradingSystem', label: 'Grading system' },
  { key: 'focusArea', label: 'Focus area' },
  { key: 'targetPercentage', label: 'Target percentage' },
];

const PROFILE_EDUCATION_OPTIONS = [
  'Maharashtra State Board / HSC',
  'CBSE',
  'University / College',
];

function profileCleanText(value, limit) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, limit);
}

function profileCleanBio(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    .trim().slice(0, PROFILE_TEXT_LIMITS.bio);
}

// Validate + normalise a profile patch. Returns { ok, errors, profile }
// where profile is the full merged profile when ok. Unknown keys in the
// patch are ignored, so a stray field can never be persisted.
function validateProfilePatch(currentProfile, patch) {
  const current = currentProfile && typeof currentProfile === 'object'
    ? currentProfile : {};
  const input = patch && typeof patch === 'object' ? patch : {};
  const errors = [];
  const profile = { ...current };

  for (const key of Object.keys(PROFILE_TEXT_LIMITS)) {
    if (!Object.prototype.hasOwnProperty.call(input, key)) continue;
    if (typeof input[key] !== 'string') {
      errors.push(`${key} must be text.`);
      continue;
    }
    profile[key] = key === 'bio'
      ? profileCleanBio(input[key])
      : profileCleanText(input[key], PROFILE_TEXT_LIMITS[key]);
  }
  // Fields added in Step 11 default to empty for older saved profiles.
  if (typeof profile.focusArea !== 'string') profile.focusArea = '';
  if (typeof profile.bio !== 'string') profile.bio = '';
  // Step 21 fields default the same migration-safe way.
  for (const key of ['studentId', 'className', 'division', 'rollNumber', 'profileGoal']) {
    if (typeof profile[key] !== 'string') profile[key] = '';
  }
  if (!Array.isArray(profile.selectedSubjectIds)) profile.selectedSubjectIds = [];
  if (typeof profile.photoDataUrl !== 'string') profile.photoDataUrl = '';
  if (Object.prototype.hasOwnProperty.call(input, 'selectedSubjectIds')) {
    if (!Array.isArray(input.selectedSubjectIds) ||
        input.selectedSubjectIds.some((id) => typeof id !== 'string' || id.length > 100)) {
      errors.push('Selected subjects must be chosen from your saved subjects.');
    } else {
      profile.selectedSubjectIds = [...new Set(input.selectedSubjectIds)].slice(0, 100);
    }
  }
  if (Object.prototype.hasOwnProperty.call(input, 'photoDataUrl')) {
    if (input.photoDataUrl === '' || input.photoDataUrl === null) {
      profile.photoDataUrl = '';
    } else if (!profilePhotoDataUrlValid(input.photoDataUrl)) {
      errors.push('Profile picture could not be saved safely. Choose a smaller PNG, JPEG or WebP image.');
    } else {
      profile.photoDataUrl = input.photoDataUrl;
    }
  }
  // Keep the legacy combined field in sync when the split fields are
  // edited, so older screens/backups still read class + division.
  if (Object.prototype.hasOwnProperty.call(input, 'className') ||
      Object.prototype.hasOwnProperty.call(input, 'division')) {
    profile.classDivision = [profile.className, profile.division]
      .filter(Boolean).join(' ').slice(0, PROFILE_TEXT_LIMITS.classDivision);
  }

  if (!profileCleanText(profile.name, PROFILE_TEXT_LIMITS.name)) {
    errors.push('Your name must not be empty.');
  }

  if (Object.prototype.hasOwnProperty.call(input, 'targetPercentage')) {
    const raw = input.targetPercentage;
    if (raw === '' || raw === null || raw === undefined) {
      profile.targetPercentage = 0; // 0 honestly means "not set"
    } else {
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        errors.push('Target percentage must be between 0 and 100, or left blank.');
      } else {
        profile.targetPercentage = Math.round(value * 10) / 10;
      }
    }
  }
  if (!Number.isFinite(profile.targetPercentage)) profile.targetPercentage = 0;

  return { ok: errors.length === 0, errors, profile };
}

function profileSetupProgress(profile) {
  const source = profile && typeof profile === 'object' ? profile : {};
  const done = [];
  const missing = [];
  for (const field of PROFILE_SETUP_FIELDS) {
    const filled = field.key === 'targetPercentage'
      ? Number(source.targetPercentage) > 0
      : Boolean(profileCleanText(source[field.key], 300));
    (filled ? done : missing).push(field);
  }
  const total = PROFILE_SETUP_FIELDS.length;
  return {
    done: done.length,
    total,
    percent: total ? Math.round((done.length / total) * 100) : 0,
    missingLabels: missing.map((field) => field.label),
  };
}

function profileInitials(name) {
  const words = profileCleanText(name, PROFILE_TEXT_LIMITS.name)
    .split(' ').filter(Boolean);
  if (!words.length) return 'IN';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

// Real record counts for the profile "your data on this device" card.
// Nothing is estimated; every number is a saved-record count.
function profileDataSummary(state) {
  const count = (list) => (Array.isArray(list) ? list.length : 0);
  const subjects = Array.isArray(state?.subjects) ? state.subjects : [];
  return {
    subjects: subjects.length,
    marks: subjects.reduce(
      (sum, subject) => sum + count(subject?.marks), 0),
    tasks: count(state?.homework),
    timetable: count(state?.timetable),
    events: count(state?.events),
    goals: count(state?.goals),
    notes: count(state?.notes),
    focusSessions: count(state?.focusSessions),
    habits: count(state?.habits),
    expenses: count(state?.expenses),
    points: Number(state?.points) || 0,
    completedPomodoros: Number(state?.completedPomodoros) || 0,
  };
}

// Does this state contain anything a real user saved? Used so upgrading
// users are never forced through onboarding. The clean default profile
// (name only, everything else empty) does not count as user data.
function profileHasUserData(state) {
  if (!state || typeof state !== 'object') return false;
  const summary = profileDataSummary(state);
  const recordTotal = summary.subjects + summary.tasks + summary.timetable +
    summary.events + summary.goals + summary.notes + summary.focusSessions +
    summary.habits + summary.expenses + countNotifications(state);
  if (recordTotal > 0) return true;
  if (summary.points > 0 || summary.completedPomodoros > 0) return true;
  const profile = state.profile || {};
  return PROFILE_SETUP_FIELDS.some((field) => (field.key === 'targetPercentage'
    ? Number(profile.targetPercentage) > 0
    : Boolean(profileCleanText(profile[field.key], 300)))) ||
    Boolean(profileCleanBio(profile.bio)) ||
    ['studentId', 'className', 'division', 'rollNumber', 'profileGoal']
      .some((key) => Boolean(profileCleanText(profile[key], 300))) ||
    (Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0) ||
    profilePhotoDataUrlValid(profile.photoDataUrl);
}

// Step 21 display helpers: split class/division first, legacy combined
// field as fallback; selected subjects resolved against real subjects
// only (deleted subject ids simply drop out, never invented).
function profileClassDivisionLabel(profile) {
  const split = [profile?.className, profile?.division].filter(Boolean).join(' · ');
  return split || profile?.classDivision || '';
}

function profileSelectedSubjects(state) {
  const ids = Array.isArray(state?.profile?.selectedSubjectIds)
    ? state.profile.selectedSubjectIds : [];
  return (state?.subjects || []).filter((subject) => ids.includes(subject.id));
}

function countNotifications(state) {
  return Array.isArray(state?.notifications) ? state.notifications.length : 0;
}

// Automatic onboarding: only a clean setup that has not finished or
// skipped it. Existing users (Step 1–10 data) return false even though
// their saved preferences predate the onboarding flag.
function shouldShowOnboarding(state) {
  if (!state || typeof state !== 'object') return false;
  if (state.preferences?.onboardingCompleted === true) return false;
  return !profileHasUserData(state);
}

// Finish onboarding with the fields the user typed. Throws with a clear
// message on invalid input so the caller saves nothing. Records and
// untouched profile fields are preserved exactly.
function completeOnboarding(state, patch, completedAt) {
  const result = validateProfilePatch(state?.profile, patch);
  if (!result.ok) throw new Error(result.errors.join(' '));
  return {
    ...state,
    profile: result.profile,
    preferences: {
      ...state.preferences,
      onboardingCompleted: true,
      onboardingCompletedAt: typeof completedAt === 'string' && completedAt
        ? completedAt : null,
    },
  };
}

// Skip = mark onboarding done without touching the profile at all, so a
// later re-open still starts from whatever is really saved.
function skipOnboarding(state, completedAt) {
  return {
    ...state,
    preferences: {
      ...state.preferences,
      onboardingCompleted: true,
      onboardingCompletedAt: typeof completedAt === 'string' && completedAt
        ? completedAt : null,
    },
  };
}

// Save a profile edit from the Profile tab (same validation as
// onboarding). Does not change the onboarding flag.
function updateProfile(state, patch) {
  const result = validateProfilePatch(state?.profile, patch);
  if (!result.ok) throw new Error(result.errors.join(' '));
  return { ...state, profile: result.profile };
}

function updatePreferences(state, patch) {
  const input = patch && typeof patch === 'object' ? patch : {};
  const preferences = { ...state.preferences };
  for (const key of ['darkMode', 'remindersEnabled', 'onboardingCompleted']) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      if (typeof input[key] !== 'boolean') {
        throw new Error(`${key} must be on or off.`);
      }
      preferences[key] = input[key];
    }
  }
  return { ...state, preferences };
}
