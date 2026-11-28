const STORAGE_KEY = 'zodiac_lanterns_canto_v1';

export const DEFAULT_NAMES = {
  kid5: 'Little Explorer',
  kid7: 'Story Builder',
  kid9: 'Quest Master',
};

export const DEFAULT_STATE = {
  activeProfileId: null,
  profiles: [
    {
      id: 'kid5',
      name: DEFAULT_NAMES.kid5,
      age: 5,
      track: 'age5',
      avatarId: 'rabbit',
      showJyutping: false,
      slowAudioDefault: false,
      lanterns: 0,
      wordsMastery: {}, // { [wordId]: { box: 1|2|3, seen: n, correct: n, lastAt: iso } }
      realmProgress: {}, // { [realmId]: { stages: [bool, bool, bool, bool], completed: n } }
    },
    {
      id: 'kid7',
      name: DEFAULT_NAMES.kid7,
      age: 7,
      track: 'age7',
      avatarId: 'tiger',
      showJyutping: true,
      slowAudioDefault: false,
      lanterns: 0,
      wordsMastery: {},
      realmProgress: {},
    },
    {
      id: 'kid9',
      name: DEFAULT_NAMES.kid9,
      age: 9,
      track: 'age9',
      avatarId: 'dragon',
      showJyutping: true,
      slowAudioDefault: false,
      lanterns: 0,
      wordsMastery: {},
      realmProgress: {},
    },
  ],
  family: {
    activeDates: [], // YYYY-MM-DD strings when ANY sibling played
    completedMissions: [], // { realmId, date }
    coopCompleted: 0,
    bonusLanterns: 0,
  },
};

const VALID_PROFILE_IDS = new Set(['kid5', 'kid7', 'kid9']);
const VALID_AVATARS = new Set(['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake']);

export function getDisplayName(profile) {
  const cleaned = typeof profile?.name === 'string' ? profile.name.trim() : '';
  if (cleaned) return cleaned.slice(0, 24);
  return DEFAULT_NAMES[profile?.id] || 'Explorer';
}

export function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeProfile(raw, fallback) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return structuredClone(fallback);
  }
  const safeMastery =
    raw.wordsMastery && typeof raw.wordsMastery === 'object' && !Array.isArray(raw.wordsMastery)
      ? raw.wordsMastery
      : {};
  const safeRealms =
    raw.realmProgress && typeof raw.realmProgress === 'object' && !Array.isArray(raw.realmProgress)
      ? Object.fromEntries(
          Object.entries(raw.realmProgress).map(([rid, val]) => [
            rid,
            {
              stages:
                Array.isArray(val?.stages) && val.stages.length === 4
                  ? val.stages.map(Boolean)
                  : [false, false, false, false],
              completed: Math.max(0, Number(val?.completed) || 0),
            },
          ])
        )
      : {};

  return {
    ...structuredClone(fallback),
    name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : fallback.name,
    avatarId: VALID_AVATARS.has(raw.avatarId) ? raw.avatarId : fallback.avatarId,
    showJyutping:
      typeof raw.showJyutping === 'boolean' ? raw.showJyutping : fallback.showJyutping,
    slowAudioDefault:
      typeof raw.slowAudioDefault === 'boolean'
        ? raw.slowAudioDefault
        : fallback.slowAudioDefault,
    lanterns: Math.max(0, Number(raw.lanterns) || 0),
    wordsMastery: safeMastery,
    realmProgress: safeRealms,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return structuredClone(DEFAULT_STATE);
    }

    const rawFamily =
      parsed.family && typeof parsed.family === 'object' && !Array.isArray(parsed.family)
        ? parsed.family
        : {};

    const profiles =
      Array.isArray(parsed.profiles) && parsed.profiles.length === 3
        ? DEFAULT_STATE.profiles.map((fallback, idx) =>
            sanitizeProfile(parsed.profiles[idx], fallback)
          )
        : structuredClone(DEFAULT_STATE.profiles);

    return {
      activeProfileId: VALID_PROFILE_IDS.has(parsed.activeProfileId)
        ? parsed.activeProfileId
        : null,
      profiles,
      family: {
        activeDates: Array.isArray(rawFamily.activeDates)
          ? rawFamily.activeDates.filter((d) => typeof d === 'string')
          : [],
        completedMissions: Array.isArray(rawFamily.completedMissions)
          ? rawFamily.completedMissions.filter((m) => m && typeof m.realmId === 'string')
          : [],
        coopCompleted: Math.max(0, Number(rawFamily.coopCompleted) || 0),
        bonusLanterns: Math.max(0, Number(rawFamily.bonusLanterns) || 0),
      },
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getWeeklyActiveCount(activeDates = []) {
  if (!Array.isArray(activeDates)) return 0;
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const unique = new Set(activeDates.filter((d) => typeof d === 'string' && d >= cutoffStr));
  return unique.size;
}

export function getTotalFamilyLanterns(state) {
  const kidsTotal = (state.profiles || []).reduce(
    (sum, p) => sum + Math.max(0, Number(p.lanterns) || 0),
    0
  );
  return (
    kidsTotal +
    Math.max(0, Number(state.family?.bonusLanterns) || 0) +
    Math.max(0, Number(state.family?.coopCompleted) || 0) * 2
  );
}

/**
 * Leitner / gentle spaced-repetition mastery update for a child's word.
 */
export function recordWordPractice(profile, wordId, wasCorrect) {
  const prev = profile.wordsMastery?.[wordId] || { box: 1, seen: 0, correct: 0 };
  const nextBox = wasCorrect ? Math.min(3, prev.box + 1) : Math.max(1, prev.box - 1);
  return {
    ...profile,
    wordsMastery: {
      ...(profile.wordsMastery || {}),
      [wordId]: {
        box: nextBox,
        seen: (prev.seen || 0) + 1,
        correct: (prev.correct || 0) + (wasCorrect ? 1 : 0),
        lastAt: new Date().toISOString(),
      },
    },
  };
}
