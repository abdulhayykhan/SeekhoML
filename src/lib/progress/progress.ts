/**
 * Progress reading and writing for the home page and labs, Phase 1.
 * Phase 3 Foundations generalises the store key from a model id to a
 * lab id, so foundation mini-labs save beside the models in the same
 * seekhoml-progress-v1 object. Old model-only data reads exactly as
 * before, and Continue where you left off still tracks models only.
 *
 * Steps 1.1 to 1.4 only read progress. Step 1.5 adds the write logic:
 * completing a step, recording the best quiz score, and recording passed
 * challenges. Every function tolerates missing or corrupt data and never
 * throws for a storage failure, so the home page and labs never break on
 * bad data or an unavailable localStorage.
 *
 * Phase 5 Step 5.5 adds an optional activityDates list beside the lab
 * entries in the same store object, holding local calendar dates as
 * YYYY-MM-DD strings. The shared write functions stamp today into it,
 * so every lab records activity without any lab change. Saved data from
 * before this step has no activityDates key and reads exactly as
 * before, with a streak of 0 and nothing lost.
 */

import { STEP_ORDER, type StepId } from "../design-tokens";
import { FOUNDATION_IDS, type FoundationId } from "../foundations/foundations";
import { MODEL_IDS, type ModelId } from "../models/types";

export const PROGRESS_STORAGE_KEY = "seekhoml-progress-v1";

/** Progress saved for one model. */
export interface ModelProgress {
  completedSteps: StepId[];
  bestQuizScore: number | null;
  challengesPassed: string[];
  /**
   * Challenge ids the learner gave up on, added by the audit fix pass.
   * Optional and absent in data saved before it existed, so old data
   * reads exactly as before. Absent means none given up.
   */
  challengesGivenUp?: string[];
}

/** Any lab that saves progress: a model lab or a foundations mini-lab. */
export type LabId = ModelId | FoundationId;

/**
 * Saved progress, keyed by lab id. Labs with no entry have no progress.
 * activityDates is the optional Step 5.5 list of local activity dates,
 * absent in data saved before the streak existed.
 */
export type ProgressStore = Partial<Record<LabId, ModelProgress>> & {
  activityDates?: string[];
};

export function emptyModelProgress(): ModelProgress {
  return { completedSteps: [], bestQuizScore: null, challengesPassed: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Local calendar date key, YYYY-MM-DD, for a Date. Local fields are
 * used on purpose, so activity late at night counts for the learner
 * day, not the UTC day. Returns null for an invalid date.
 */
export function localDateKey(date: Date): string | null {
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Whole days since the epoch for a valid date key, or null when the
 * key is not a real calendar date. UTC arithmetic keeps consecutive
 * day maths free of daylight saving shifts.
 */
function dateKeyToDayNumber(key: string): number | null {
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc / 86_400_000;
}

/**
 * Keep only real YYYY-MM-DD date strings, deduplicated and sorted.
 * Anything else, including a non-array value, gives an empty list.
 */
export function normalizeActivityDates(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const valid = value.filter(
    (item): item is string =>
      typeof item === "string" && dateKeyToDayNumber(item) !== null,
  );
  return [...new Set(valid)].sort((a, b) => a.localeCompare(b));
}

/**
 * Current day streak: consecutive activity days ending today, or
 * ending yesterday when today has no activity yet, so the streak is
 * still alive in the morning. A gap of a full day ends it, duplicate
 * and future dates never inflate it, and no dates means a streak of 0.
 */
export function currentStreak(
  activityDates: readonly string[] | undefined,
  today: Date = new Date(),
): number {
  const todayKey = localDateKey(today);
  if (todayKey === null) {
    return 0;
  }
  const days = new Set(
    normalizeActivityDates(activityDates ? [...activityDates] : [])
      .map(dateKeyToDayNumber)
      .filter((day): day is number => day !== null),
  );
  const todayNumber = dateKeyToDayNumber(todayKey);
  if (todayNumber === null) {
    return 0;
  }
  let cursor = days.has(todayNumber) ? todayNumber : todayNumber - 1;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/**
 * Return a copy of the store with the given day stamped into
 * activityDates, once. An invalid date leaves the store as it was,
 * apart from the copy, so progress writes still go through.
 */
function stampActivity(store: ProgressStore, today: Date): ProgressStore {
  const key = localDateKey(today);
  if (key === null) {
    return store;
  }
  return {
    ...store,
    activityDates: normalizeActivityDates([...(store.activityDates ?? []), key]),
  };
}

/**
 * Keep only non-empty string challenge ids, deduplicated, in saved
 * order. Anything else, including a non-array value, gives an empty
 * list.
 */
function normalizeChallengeIds(value: unknown): string[] {
  const ids: string[] = [];
  if (Array.isArray(value)) {
    for (const challenge of value) {
      if (
        typeof challenge === "string" &&
        challenge.trim().length > 0 &&
        !ids.includes(challenge)
      ) {
        ids.push(challenge);
      }
    }
  }
  return ids;
}

/**
 * Normalize one saved model entry. Unknown step ids are dropped, duplicate
 * steps are removed, and a best quiz score outside 0 to 100 becomes null.
 */
export function normalizeModelProgress(value: unknown): ModelProgress {
  if (!isRecord(value)) {
    return emptyModelProgress();
  }
  const completedSteps: StepId[] = [];
  if (Array.isArray(value.completedSteps)) {
    for (const step of STEP_ORDER) {
      if (value.completedSteps.includes(step)) {
        completedSteps.push(step);
      }
    }
  }
  const bestQuizScore =
    typeof value.bestQuizScore === "number" &&
    Number.isFinite(value.bestQuizScore) &&
    value.bestQuizScore >= 0 &&
    value.bestQuizScore <= 100
      ? value.bestQuizScore
      : null;
  const challengesPassed = normalizeChallengeIds(value.challengesPassed);
  const challengesGivenUp = normalizeChallengeIds(
    value.challengesGivenUp,
  ).filter((challenge) => !challengesPassed.includes(challenge));
  return {
    completedSteps,
    bestQuizScore,
    challengesPassed,
    // Only present when non-empty, so data saved before given-up
    // challenges existed reads back in exactly its old shape.
    ...(challengesGivenUp.length > 0 ? { challengesGivenUp } : {}),
  };
}

/**
 * Read saved progress from storage. Returns an empty store when storage
 * is unavailable, when nothing is saved, or when the saved JSON is corrupt.
 * Unknown lab ids are ignored.
 */
export function readProgress(storage?: Storage | null): ProgressStore {
  const store = resolveStorage(storage);
  if (!store) {
    return {};
  }
  let raw: string | null;
  try {
    raw = store.getItem(PROGRESS_STORAGE_KEY);
  } catch {
    return {};
  }
  if (!raw) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) {
    return {};
  }
  const result: ProgressStore = {};
  for (const labId of [...MODEL_IDS, ...FOUNDATION_IDS]) {
    if (labId in parsed) {
      result[labId] = normalizeModelProgress(parsed[labId]);
    }
  }
  const activityDates = normalizeActivityDates(parsed.activityDates);
  if (activityDates.length > 0) {
    result.activityDates = activityDates;
  }
  return result;
}

/** Resolve the storage to use, or null when none is available. */
function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) {
    return storage;
  }
  return typeof window !== "undefined" ? window.localStorage : null;
}

/**
 * Write the whole progress store to storage. Returns true on success
 * and false when storage is unavailable or the write fails, instead of
 * throwing, so a blocked localStorage never breaks the lab.
 */
export function writeProgress(
  store: ProgressStore,
  storage?: Storage | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }
  try {
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

/**
 * Return a new store with one step marked complete for a model. The
 * completed steps stay in STEP_ORDER order and are never duplicated.
 * The input store is not changed.
 */
export function completeStep(
  store: ProgressStore,
  modelId: LabId,
  step: StepId,
  today: Date = new Date(),
): ProgressStore {
  const model = getModelProgress(store, modelId);
  const completedSteps = STEP_ORDER.filter(
    (candidate) =>
      candidate === step || model.completedSteps.includes(candidate),
  );
  return stampActivity(
    {
      ...store,
      [modelId]: { ...model, completedSteps },
    },
    today,
  );
}

/**
 * Return a new store with a quiz percentage recorded for a model. Only
 * the best score is kept, and finishing a quiz marks the test step
 * complete. A percentage outside 0 to 100 leaves the store unchanged.
 * The input store is not changed.
 */
export function recordQuizScore(
  store: ProgressStore,
  modelId: LabId,
  percentage: number,
  today: Date = new Date(),
): ProgressStore {
  if (
    typeof percentage !== "number" ||
    !Number.isFinite(percentage) ||
    percentage < 0 ||
    percentage > 100
  ) {
    return store;
  }
  const model = getModelProgress(store, modelId);
  const bestQuizScore =
    model.bestQuizScore === null
      ? percentage
      : Math.max(model.bestQuizScore, percentage);
  const withTest = completeStep(store, modelId, "test", today);
  return {
    ...withTest,
    [modelId]: { ...withTest[modelId]!, bestQuizScore },
  };
}

/**
 * Return a new store with a passed challenge recorded for a model.
 * Challenge ids are stored once, and passing a challenge marks the test
 * step complete. An empty challenge id leaves the store unchanged.
 * The input store is not changed.
 */
export function recordChallengePassed(
  store: ProgressStore,
  modelId: LabId,
  challengeId: string,
  today: Date = new Date(),
): ProgressStore {
  const trimmed = challengeId.trim();
  if (trimmed.length === 0) {
    return store;
  }
  const model = getModelProgress(store, modelId);
  if (model.challengesPassed.includes(trimmed)) {
    // Passing again is still activity today, so stamp the day even
    // though the passed list does not change.
    return stampActivity(store, today);
  }
  const withTest = completeStep(store, modelId, "test", today);
  const challengesGivenUp = (model.challengesGivenUp ?? []).filter(
    (challenge) => challenge !== trimmed,
  );
  return {
    ...withTest,
    [modelId]: {
      ...withTest[modelId]!,
      challengesPassed: [...model.challengesPassed, trimmed],
      ...(challengesGivenUp.length > 0
        ? { challengesGivenUp }
        : { challengesGivenUp: undefined }),
    },
  };
}

/**
 * Return a new store with a given-up challenge recorded for a model,
 * so the solution view survives a reload instead of resetting.
 * Giving up does not complete the test step and never removes a
 * pass: a passed challenge, or an empty id, leaves the store
 * unchanged apart from the activity stamp for a repeat give-up.
 * The input store is not changed.
 */
export function recordChallengeGivenUp(
  store: ProgressStore,
  modelId: LabId,
  challengeId: string,
  today: Date = new Date(),
): ProgressStore {
  const trimmed = challengeId.trim();
  if (trimmed.length === 0) {
    return store;
  }
  const model = getModelProgress(store, modelId);
  if (
    model.challengesPassed.includes(trimmed) ||
    (model.challengesGivenUp ?? []).includes(trimmed)
  ) {
    return stampActivity(store, today);
  }
  return stampActivity(
    {
      ...store,
      [modelId]: {
        ...model,
        challengesGivenUp: [...(model.challengesGivenUp ?? []), trimmed],
      },
    },
    today,
  );
}

/**
 * Read the saved store, apply an update to one model, and write the
 * result back. Returns the new store. The update still returns in
 * memory when the write fails, so the lab keeps working when storage
 * is blocked.
 */
export function updateProgress(
  modelId: LabId,
  update: (model: ModelProgress) => ModelProgress,
  storage?: Storage | null,
  today: Date = new Date(),
): ProgressStore {
  const current = readProgress(storage);
  const next: ProgressStore = stampActivity(
    {
      ...current,
      [modelId]: update(getModelProgress(current, modelId)),
    },
    today,
  );
  writeProgress(next, storage);
  return next;
}

export function getModelProgress(
  store: ProgressStore,
  modelId: LabId,
): ModelProgress {
  return store[modelId] ?? emptyModelProgress();
}

/** Progress for any lab, model or foundations mini-lab. */
export const getLabProgress = getModelProgress;

export function completedStepCount(
  store: ProgressStore,
  modelId: LabId,
): number {
  return getModelProgress(store, modelId).completedSteps.length;
}

/** First step not yet completed for a model, or null when all five are done. */
export function nextIncompleteStep(
  store: ProgressStore,
  modelId: LabId,
): StepId | null {
  const completed = getModelProgress(store, modelId).completedSteps;
  return STEP_ORDER.find((step) => !completed.includes(step)) ?? null;
}

/**
 * First model, in map order, with partial progress, plus its next step.
 * Returns null when nothing is partially done, so the home page shows
 * the start action instead of a continue action.
 */
export function findContinueTarget(
  store: ProgressStore,
): { modelId: ModelId; nextStep: StepId } | null {
  for (const modelId of MODEL_IDS) {
    const count = completedStepCount(store, modelId);
    if (count > 0 && count < STEP_ORDER.length) {
      const nextStep = nextIncompleteStep(store, modelId);
      if (nextStep) {
        return { modelId, nextStep };
      }
    }
  }
  return null;
}
