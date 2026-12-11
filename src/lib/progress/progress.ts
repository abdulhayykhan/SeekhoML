/**
 * Progress reading and writing for the home page and labs, Phase 1.
 * Phase 3 Foundations generalises the store key from a model id to a
 * lab id, so foundation mini-labs save beside the models in the same
 * seekhoml-progress-v1 object. Old model-only data reads exactly as
 * before.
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
 *
 * Audit fix pass group 3 (B3) adds an optional trainedState
 * snapshot per lab: trained loss, step count, and the essential
 * parameters a challenge reads, so a reload or a deep link to Test
 * Karo keeps the trained model instead of resetting it. Additive
 * like challengesGivenUp: absent in old data, corrupt values are
 * dropped on read, and points, loss history, and history strip
 * rows stay session-only.
 *
 * Audit fix pass group 2: writes are read-modify-write per event
 * through applyProgressUpdate, so two tabs no longer erase each other
 * from a stale mount snapshot. An optional lastActive entry records
 * the last lab and step the learner was active in, additive beside
 * the lab entries, so Continue where you left off can follow the
 * learner across model labs and foundations mini-labs. The Test step
 * completes only on a submitted quiz attempt, a passed challenge, or
 * a given-up challenge, never by clicking through to it or clicking
 * Finish lab alone. A Test step already saved as complete stays
 * complete, so old progress is never taken away.
 *
 * Audit fix pass group 7 adds parseProgressImport: a strict parser
 * for an exported progress file, so import can replace progress
 * only after validation and an explicit confirm.
 */

import { STEP_ORDER, type StepId } from "../design-tokens";
import { FOUNDATION_IDS, type FoundationId } from "../foundations/foundations";
import { MODEL_IDS, type ModelId } from "../models/types";

export const PROGRESS_STORAGE_KEY = "seekhoml-progress-v1";

/**
 * Essential trained state saved per lab, audit B3. Only the values
 * a challenge check reads, never the whole session: points, loss
 * history, and history rows are session-only and start fresh.
 */
export interface TrainedStateSnapshot {
  loss: number | null;
  stepCount: number;
  /** Khelo slider values, for the hidden dataset challenges. */
  slope?: number;
  intercept?: number;
  weight?: number;
  bias?: number;
  /** Trained parameters, so training can continue after a reload. */
  trainedSlope?: number;
  trainedIntercept?: number;
  trainedWeight?: number;
  trainedBias?: number;
  k?: number;
  maxDepth?: number;
  testPoint?: { x: number; y: number };
  centroids?: { x: number; y: number }[];
  prediction?: number | null;
  accuracy?: number | null;
  /** Foundations challenge value, such as a degree or test share. */
  value?: number;
  curve?: string;
}

/** Progress saved for one model. */
export interface ModelProgress {
  completedSteps: StepId[];
  bestQuizScore: number | null;
  /**
   * Most recent quiz percentage, audit group 5 (B16). Optional and
   * absent in data saved before it existed, so old data reads
   * exactly as before.
   */
  lastQuizScore?: number | null;
  challengesPassed: string[];
  /**
   * Challenge ids the learner gave up on, added by the audit fix pass.
   * Optional and absent in data saved before it existed, so old data
   * reads exactly as before. Absent means none given up.
   */
  challengesGivenUp?: string[];
  /** Trained state snapshot, audit B3. Absent in old data. */
  trainedState?: TrainedStateSnapshot;
}

/** Any lab that saves progress: a model lab or a foundations mini-lab. */
export type LabId = ModelId | FoundationId;

/**
 * Saved progress, keyed by lab id. Labs with no entry have no progress.
 * activityDates is the optional Step 5.5 list of local activity dates,
 * absent in data saved before the streak existed.
 */
export interface LastActive {
  labId: LabId;
  step: StepId;
}

export type ProgressStore = Partial<Record<LabId, ModelProgress>> & {
  activityDates?: string[];
  /**
   * Last lab and step the learner was active in, audit fix pass
   * group 2. Optional and absent in data saved before it existed,
   * so old data reads exactly as before.
   */
  lastActive?: LastActive;
};

const ALL_LAB_IDS: readonly LabId[] = [...MODEL_IDS, ...FOUNDATION_IDS];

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

function finiteNumber(value: unknown, maxAbs = 1e6): number | undefined {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= maxAbs
    ? value
    : undefined;
}

function snapshotPoint(value: unknown): { x: number; y: number } | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const x = finiteNumber(value.x);
  const y = finiteNumber(value.y);
  return x === undefined || y === undefined ? undefined : { x, y };
}

/**
 * Keep a saved trained state only when its core is sound: a loss
 * that is null or a finite non-negative number, and a whole step
 * count in range. Optional fields are kept only when valid, so a
 * corrupt field drops alone and a corrupt core drops the snapshot.
 */
export function normalizeTrainedState(
  value: unknown,
): TrainedStateSnapshot | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const loss =
    value.loss === null
      ? null
      : finiteNumber(value.loss, 1e9);
  if (loss === undefined || (loss !== null && loss < 0)) {
    return undefined;
  }
  const stepCount = value.stepCount;
  if (
    typeof stepCount !== "number" ||
    !Number.isInteger(stepCount) ||
    stepCount < 0 ||
    stepCount > 1000
  ) {
    return undefined;
  }
  const snapshot: TrainedStateSnapshot = { loss, stepCount };
  for (const field of [
    "slope",
    "intercept",
    "weight",
    "bias",
    "trainedSlope",
    "trainedIntercept",
    "trainedWeight",
    "trainedBias",
    "value",
  ] as const) {
    const parsed = finiteNumber(value[field]);
    if (parsed !== undefined) {
      snapshot[field] = parsed;
    }
  }
  if (
    typeof value.k === "number" &&
    Number.isInteger(value.k) &&
    value.k >= 1 &&
    value.k <= 20
  ) {
    snapshot.k = value.k;
  }
  if (
    typeof value.maxDepth === "number" &&
    Number.isInteger(value.maxDepth) &&
    value.maxDepth >= 0 &&
    value.maxDepth <= 10
  ) {
    snapshot.maxDepth = value.maxDepth;
  }
  const testPoint = snapshotPoint(value.testPoint);
  if (testPoint) {
    snapshot.testPoint = testPoint;
  }
  if (Array.isArray(value.centroids)) {
    const centroids = value.centroids
      .map(snapshotPoint)
      .filter((point): point is { x: number; y: number } => point !== undefined);
    if (centroids.length > 0 && centroids.length <= 20 && centroids.length === value.centroids.length) {
      snapshot.centroids = centroids;
    }
  }
  if (
    value.prediction === null ||
    (typeof value.prediction === "number" &&
      Number.isInteger(value.prediction) &&
      value.prediction >= 0 &&
      value.prediction <= 10)
  ) {
    snapshot.prediction = value.prediction;
  }
  if (
    value.accuracy === null ||
    (typeof value.accuracy === "number" &&
      Number.isFinite(value.accuracy) &&
      value.accuracy >= 0 &&
      value.accuracy <= 1)
  ) {
    snapshot.accuracy = value.accuracy;
  }
  if (typeof value.curve === "string" && value.curve.length <= 64) {
    snapshot.curve = value.curve;
  }
  return snapshot;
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
  const lastQuizScore =
    typeof value.lastQuizScore === "number" &&
    Number.isFinite(value.lastQuizScore) &&
    value.lastQuizScore >= 0 &&
    value.lastQuizScore <= 100
      ? value.lastQuizScore
      : null;
  const challengesPassed = normalizeChallengeIds(value.challengesPassed);
  const challengesGivenUp = normalizeChallengeIds(
    value.challengesGivenUp,
  ).filter((challenge) => !challengesPassed.includes(challenge));
  return {
    completedSteps,
    bestQuizScore,
    ...(lastQuizScore !== null ? { lastQuizScore } : {}),
    challengesPassed,
    // Only present when non-empty, so data saved before given-up
    // challenges existed reads back in exactly its old shape.
    ...(challengesGivenUp.length > 0 ? { challengesGivenUp } : {}),
    ...(normalizeTrainedState(value.trainedState)
      ? { trainedState: normalizeTrainedState(value.trainedState) }
      : {}),
  };
}

/**
 * Keep a saved lastActive entry only when it names a known lab and a
 * known step. Anything else gives undefined, so corrupt data never
 * points Continue where you left off at a lab that does not exist.
 */
export function normalizeLastActive(value: unknown): LastActive | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const labId = value.labId;
  const step = value.step;
  if (
    typeof labId !== "string" ||
    !(ALL_LAB_IDS as readonly string[]).includes(labId) ||
    typeof step !== "string" ||
    !(STEP_ORDER as readonly string[]).includes(step)
  ) {
    return undefined;
  }
  return { labId: labId as LabId, step: step as StepId };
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
  const lastActive = normalizeLastActive(parsed.lastActive);
  if (lastActive) {
    result.lastActive = lastActive;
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
 * True when a lab has evidence the learner actually did the Test
 * step: a submitted quiz attempt, a passed challenge, or a given-up
 * challenge. Clicking through to Test, or clicking Finish lab, is
 * not evidence on its own.
 */
export function hasTestEvidence(model: ModelProgress): boolean {
  return (
    model.bestQuizScore !== null ||
    model.challengesPassed.length > 0 ||
    (model.challengesGivenUp ?? []).length > 0
  );
}

function completeStepUnchecked(
  store: ProgressStore,
  modelId: LabId,
  step: StepId,
  today: Date,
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
      lastActive: { labId: modelId, step },
    },
    today,
  );
}

/**
 * Return a new store with one step marked complete for a model. The
 * completed steps stay in STEP_ORDER order and are never duplicated.
 * The input store is not changed.
 *
 * The Test step is guarded: without quiz or challenge evidence it
 * does not complete and no activity day is stamped, so clicking
 * through every step cannot finish a lab or build a streak. A Test
 * step already saved as complete stays complete. Earlier steps
 * complete exactly as before.
 */
export function completeStep(
  store: ProgressStore,
  modelId: LabId,
  step: StepId,
  today: Date = new Date(),
): ProgressStore {
  const model = getModelProgress(store, modelId);
  if (
    step === "test" &&
    !model.completedSteps.includes("test") &&
    !hasTestEvidence(model)
  ) {
    return store;
  }
  return completeStepUnchecked(store, modelId, step, today);
}

/**
 * Return a copy of the store with lastActive pointing at one lab and
 * step. This records where the learner is, not that they finished
 * anything, so it never stamps an activity day for the streak and
 * never changes completed steps.
 */
export function recordLastActive(
  store: ProgressStore,
  labId: LabId,
  step: StepId,
): ProgressStore {
  return { ...store, lastActive: { labId, step } };
}

/**
 * Return a copy of the store with one lab trained state snapshot
 * saved, or removed when null. This records the trained model, not
 * a finished step, so it never stamps an activity day and never
 * completes Test Karo by itself. An invalid snapshot is dropped
 * instead of saved. The input store is not changed.
 */
export function recordTrainedState(
  store: ProgressStore,
  labId: LabId,
  snapshot: TrainedStateSnapshot | null,
): ProgressStore {
  const model = getModelProgress(store, labId);
  const normalized = snapshot ? normalizeTrainedState(snapshot) : undefined;
  const next: ModelProgress = { ...model };
  if (normalized) {
    next.trainedState = normalized;
  } else {
    delete next.trainedState;
  }
  return { ...store, [labId]: next };
}

/**
 * Return a new store with a quiz percentage recorded for a model. The
 * best and last scores are kept, and finishing a quiz marks the test step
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
  const withTest = completeStepUnchecked(store, modelId, "test", today);
  return {
    ...withTest,
    [modelId]: {
      ...withTest[modelId]!,
      bestQuizScore,
      lastQuizScore: percentage,
    },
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
    return stampActivity(recordLastActive(store, modelId, "test"), today);
  }
  const withTest = completeStepUnchecked(store, modelId, "test", today);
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
 * Giving up completes the Test step, because the learner engaged
 * with a challenge and chose to see the solution, and it never
 * removes a pass: a passed challenge, or an empty id, leaves the
 * store unchanged apart from the activity stamp for a repeat
 * give-up. The input store is not changed.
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
    return stampActivity(recordLastActive(store, modelId, "test"), today);
  }
  const withTest = completeStepUnchecked(store, modelId, "test", today);
  return {
    ...withTest,
    [modelId]: {
      ...withTest[modelId]!,
      challengesGivenUp: [...(model.challengesGivenUp ?? []), trimmed],
    },
  };
}

/**
 * Return a copy of the store with one given-up challenge cleared,
 * audit B15 Try again. The Test step stays complete if it already
 * was, and a passed challenge is never touched. The input store
 * is not changed.
 */
export function recordChallengeRetry(
  store: ProgressStore,
  labId: LabId,
  challengeId: string,
): ProgressStore {
  const model = getModelProgress(store, labId);
  const challengesGivenUp = (model.challengesGivenUp ?? []).filter(
    (challenge) => challenge !== challengeId.trim(),
  );
  const next: ModelProgress = { ...model };
  if (challengesGivenUp.length > 0) {
    next.challengesGivenUp = challengesGivenUp;
  } else {
    delete next.challengesGivenUp;
  }
  return { ...store, [labId]: next };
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

/**
 * Read the saved store fresh, apply one update, and write the result
 * back. This is the write path for every progress event, so a write
 * from another tab between mount and this event is read first and
 * preserved instead of being overwritten from a stale snapshot.
 * Returns the new store and whether it was saved, so callers can
 * warn once when storage is blocked instead of swallowing it.
 */
export function applyProgressUpdate(
  update: (store: ProgressStore) => ProgressStore,
  storage?: Storage | null,
): { store: ProgressStore; saved: boolean } {
  const next = update(readProgress(storage));
  return { store: next, saved: writeProgress(next, storage) };
}

/**
 * Merge two progress stores without losing work from either: steps,
 * passed and given-up challenges, and activity dates are unioned,
 * the best quiz score wins, a pass clears a give-up of the same
 * challenge, and lastActive comes from the second store when it has
 * one. Used when a tab holds in-memory progress that storage could
 * not save, so the next event does not drop it.
 */
export function mergeProgressStores(
  first: ProgressStore,
  second: ProgressStore,
): ProgressStore {
  const merged: ProgressStore = {};
  for (const labId of ALL_LAB_IDS) {
    const a = first[labId];
    const b = second[labId];
    if (!a && !b) {
      continue;
    }
    const left = a ?? emptyModelProgress();
    const right = b ?? emptyModelProgress();
    const challengesPassed = normalizeChallengeIds([
      ...left.challengesPassed,
      ...right.challengesPassed,
    ]);
    const challengesGivenUp = normalizeChallengeIds([
      ...(left.challengesGivenUp ?? []),
      ...(right.challengesGivenUp ?? []),
    ]).filter((challenge) => !challengesPassed.includes(challenge));
    const scores = [left.bestQuizScore, right.bestQuizScore].filter(
      (score): score is number => score !== null,
    );
    merged[labId] = {
      completedSteps: STEP_ORDER.filter(
        (step) =>
          left.completedSteps.includes(step) ||
          right.completedSteps.includes(step),
      ),
      bestQuizScore: scores.length > 0 ? Math.max(...scores) : null,
      ...((right.lastQuizScore ?? left.lastQuizScore) != null
        ? { lastQuizScore: right.lastQuizScore ?? left.lastQuizScore }
        : {}),
      challengesPassed,
      ...(challengesGivenUp.length > 0 ? { challengesGivenUp } : {}),
      ...((right.trainedState ?? left.trainedState)
        ? { trainedState: right.trainedState ?? left.trainedState }
        : {}),
    };
  }
  const activityDates = normalizeActivityDates([
    ...(first.activityDates ?? []),
    ...(second.activityDates ?? []),
  ]);
  if (activityDates.length > 0) {
    merged.activityDates = activityDates;
  }
  const lastActive = second.lastActive ?? first.lastActive;
  if (lastActive) {
    merged.lastActive = lastActive;
  }
  return merged;
}

/**
 * True when progress storage can be read and written. The probe
 * uses its own throwaway key and removes it again, so checking
 * never touches saved progress and cannot race another tab write
 * to the progress key. A later real write that still fails, for
 * example on quota, is reported by the write path itself.
 */
export function checkProgressStorage(storage?: Storage | null): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }
  const probeKey = `${PROGRESS_STORAGE_KEY}-probe`;
  try {
    target.getItem(PROGRESS_STORAGE_KEY);
    target.setItem(probeKey, "1");
    target.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove all saved progress. Returns true on success and false when
 * storage is unavailable or the removal fails, instead of throwing.
 */
export function resetProgress(storage?: Storage | null): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }
  try {
    target.removeItem(PROGRESS_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * The saved progress as a JSON string, in exactly the shape stored
 * under seekhoml-progress-v1, for the home page export download.
 */
export function exportProgressJson(store: ProgressStore): string {
  return JSON.stringify(store, null, 2);
}

/** Result of parsing an imported progress file, audit group 7. */
export type ProgressImportResult =
  | { ok: true; store: ProgressStore; droppedKeys: string[] }
  | { ok: false; error: string };

function isScoreOrNull(value: unknown): boolean {
  return (
    value === null ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 100)
  );
}

function isChallengeIdList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "string" && item.trim().length > 0,
    )
  );
}

/**
 * Strict shape check for one imported lab entry. Unlike reading
 * saved progress, which tolerates and drops corrupt fields, an
 * import file the learner picked must match the export shape:
 * a corrupt field rejects the whole file, so a bad import can
 * never silently wipe or half replace good progress. Unknown
 * extra fields inside an entry are ignored, so a newer export
 * still imports into an older build.
 */
function isValidImportedLabEntry(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  if (
    value.completedSteps !== undefined &&
    (!Array.isArray(value.completedSteps) ||
      !value.completedSteps.every(
        (step) =>
          typeof step === "string" &&
          (STEP_ORDER as readonly string[]).includes(step),
      ))
  ) {
    return false;
  }
  if (
    value.bestQuizScore !== undefined &&
    !isScoreOrNull(value.bestQuizScore)
  ) {
    return false;
  }
  if (
    value.lastQuizScore !== undefined &&
    !isScoreOrNull(value.lastQuizScore)
  ) {
    return false;
  }
  if (
    value.challengesPassed !== undefined &&
    !isChallengeIdList(value.challengesPassed)
  ) {
    return false;
  }
  if (
    value.challengesGivenUp !== undefined &&
    !isChallengeIdList(value.challengesGivenUp)
  ) {
    return false;
  }
  if (
    value.trainedState !== undefined &&
    normalizeTrainedState(value.trainedState) === undefined
  ) {
    return false;
  }
  return true;
}

/**
 * Parse an imported progress JSON file, audit fix pass group 7.
 * The file must be a SeekhoML export: a JSON object keyed by lab
 * id, with optional activityDates and lastActive, in exactly the
 * shape exportProgressJson writes. Corrupt JSON, a non-object, a
 * file with no known keys, or a lab entry with corrupt fields is
 * rejected with a clear error and nothing is changed. Unknown
 * top-level keys, such as a lab id from a newer version, are
 * dropped and reported in droppedKeys, the same rule readProgress
 * applies to unknown lab ids. An empty object is a valid export
 * of empty progress. Valid entries go through the same
 * normalizers as saved progress, so an export round-trips exactly.
 */
export function parseProgressImport(text: string): ProgressImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error:
        "That file is not valid JSON. Pick a seekhoml-progress.json file exported from SeekhoML.",
    };
  }
  if (!isRecord(parsed)) {
    return {
      ok: false,
      error:
        "That file is not a SeekhoML progress export. Pick a seekhoml-progress.json file exported from SeekhoML.",
    };
  }
  const knownKeys = new Set<string>([
    ...ALL_LAB_IDS,
    "activityDates",
    "lastActive",
  ]);
  const droppedKeys = Object.keys(parsed).filter(
    (key) => !knownKeys.has(key),
  );
  const hasKnownKey = Object.keys(parsed).some((key) => knownKeys.has(key));
  if (!hasKnownKey && Object.keys(parsed).length > 0) {
    return {
      ok: false,
      error:
        "That file is not a SeekhoML progress export. Pick a seekhoml-progress.json file exported from SeekhoML.",
    };
  }
  for (const labId of ALL_LAB_IDS) {
    if (labId in parsed && !isValidImportedLabEntry(parsed[labId])) {
      return {
        ok: false,
        error: `That file has corrupt progress for ${labId}, so nothing was imported.`,
      };
    }
  }
  if (
    parsed.activityDates !== undefined &&
    (!Array.isArray(parsed.activityDates) ||
      normalizeActivityDates(parsed.activityDates).length !==
        new Set(parsed.activityDates).size)
  ) {
    return {
      ok: false,
      error:
        "That file has corrupt activity dates, so nothing was imported.",
    };
  }
  if (
    parsed.lastActive !== undefined &&
    normalizeLastActive(parsed.lastActive) === undefined
  ) {
    return {
      ok: false,
      error:
        "That file has a corrupt last active lab, so nothing was imported.",
    };
  }
  const store: ProgressStore = {};
  for (const labId of ALL_LAB_IDS) {
    if (labId in parsed) {
      store[labId] = normalizeModelProgress(parsed[labId]);
    }
  }
  const activityDates = normalizeActivityDates(parsed.activityDates);
  if (activityDates.length > 0) {
    store.activityDates = activityDates;
  }
  const lastActive = normalizeLastActive(parsed.lastActive);
  if (lastActive) {
    store.lastActive = lastActive;
  }
  return { ok: true, store, droppedKeys };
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
 * Where Continue where you left off should point. The last active
 * lab wins when it is not complete, across model labs and
 * foundations mini-labs, pointing at its first incomplete step, or
 * at the last active step when nothing is complete yet. Data saved
 * before lastActive existed falls back to the first partial lab in
 * map order, models then foundations. Returns null when no lab is
 * partly done, including when every lab is complete, so the home
 * page can tell a finisher apart from a new learner.
 */
export function findContinueTarget(
  store: ProgressStore,
): { labId: LabId; nextStep: StepId } | null {
  const lastActive = normalizeLastActive(store.lastActive);
  if (lastActive) {
    const count = completedStepCount(store, lastActive.labId);
    if (count < STEP_ORDER.length) {
      const completed = getModelProgress(store, lastActive.labId)
        .completedSteps;
      // Point at the step the learner left, unless that step is
      // already complete, for example after going back to review,
      // when the first incomplete step is the honest next step.
      const nextStep = completed.includes(lastActive.step)
        ? (nextIncompleteStep(store, lastActive.labId) ?? lastActive.step)
        : lastActive.step;
      return { labId: lastActive.labId, nextStep };
    }
  }
  for (const labId of ALL_LAB_IDS) {
    const count = completedStepCount(store, labId);
    if (count > 0 && count < STEP_ORDER.length) {
      const nextStep = nextIncompleteStep(store, labId);
      if (nextStep) {
        return { labId, nextStep };
      }
    }
  }
  return null;
}
