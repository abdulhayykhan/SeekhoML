/**
 * Progress reading and writing for the home page and labs, Phase 1.
 *
 * Steps 1.1 to 1.4 only read progress. Step 1.5 adds the write logic:
 * completing a step, recording the best quiz score, and recording passed
 * challenges. Every function tolerates missing or corrupt data and never
 * throws for a storage failure, so the home page and labs never break on
 * bad data or an unavailable localStorage.
 */

import { STEP_ORDER, type StepId } from "../design-tokens";
import { MODEL_IDS, type ModelId } from "../models/types";

export const PROGRESS_STORAGE_KEY = "seekhoml-progress-v1";

/** Progress saved for one model. */
export interface ModelProgress {
  completedSteps: StepId[];
  bestQuizScore: number | null;
  challengesPassed: string[];
}

/** Saved progress, keyed by model id. Models with no entry have no progress. */
export type ProgressStore = Partial<Record<ModelId, ModelProgress>>;

export function emptyModelProgress(): ModelProgress {
  return { completedSteps: [], bestQuizScore: null, challengesPassed: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
  const challengesPassed: string[] = [];
  if (Array.isArray(value.challengesPassed)) {
    for (const challenge of value.challengesPassed) {
      if (
        typeof challenge === "string" &&
        challenge.trim().length > 0 &&
        !challengesPassed.includes(challenge)
      ) {
        challengesPassed.push(challenge);
      }
    }
  }
  return { completedSteps, bestQuizScore, challengesPassed };
}

/**
 * Read saved progress from storage. Returns an empty store when storage
 * is unavailable, when nothing is saved, or when the saved JSON is corrupt.
 * Unknown model ids are ignored.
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
  for (const modelId of MODEL_IDS) {
    if (modelId in parsed) {
      result[modelId] = normalizeModelProgress(parsed[modelId]);
    }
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
  modelId: ModelId,
  step: StepId,
): ProgressStore {
  const model = getModelProgress(store, modelId);
  const completedSteps = STEP_ORDER.filter(
    (candidate) =>
      candidate === step || model.completedSteps.includes(candidate),
  );
  return {
    ...store,
    [modelId]: { ...model, completedSteps },
  };
}

/**
 * Return a new store with a quiz percentage recorded for a model. Only
 * the best score is kept, and finishing a quiz marks the test step
 * complete. A percentage outside 0 to 100 leaves the store unchanged.
 * The input store is not changed.
 */
export function recordQuizScore(
  store: ProgressStore,
  modelId: ModelId,
  percentage: number,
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
  const withTest = completeStep(store, modelId, "test");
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
  modelId: ModelId,
  challengeId: string,
): ProgressStore {
  const trimmed = challengeId.trim();
  if (trimmed.length === 0) {
    return store;
  }
  const model = getModelProgress(store, modelId);
  if (model.challengesPassed.includes(trimmed)) {
    return store;
  }
  const withTest = completeStep(store, modelId, "test");
  return {
    ...withTest,
    [modelId]: {
      ...withTest[modelId]!,
      challengesPassed: [...model.challengesPassed, trimmed],
    },
  };
}

/**
 * Read the saved store, apply an update to one model, and write the
 * result back. Returns the new store. The update still returns in
 * memory when the write fails, so the lab keeps working when storage
 * is blocked.
 */
export function updateProgress(
  modelId: ModelId,
  update: (model: ModelProgress) => ModelProgress,
  storage?: Storage | null,
): ProgressStore {
  const current = readProgress(storage);
  const next: ProgressStore = {
    ...current,
    [modelId]: update(getModelProgress(current, modelId)),
  };
  writeProgress(next, storage);
  return next;
}

export function getModelProgress(
  store: ProgressStore,
  modelId: ModelId,
): ModelProgress {
  return store[modelId] ?? emptyModelProgress();
}

export function completedStepCount(
  store: ProgressStore,
  modelId: ModelId,
): number {
  return getModelProgress(store, modelId).completedSteps.length;
}

/** First step not yet completed for a model, or null when all five are done. */
export function nextIncompleteStep(
  store: ProgressStore,
  modelId: ModelId,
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
