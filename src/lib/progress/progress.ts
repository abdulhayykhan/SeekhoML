/**
 * Progress reading for the home page, Phase 1 Step 1.1.
 *
 * Read-only in this step. The full progress write logic is Step 1.5, so
 * this module only reads and normalizes what localStorage already holds.
 * Every function tolerates missing or corrupt data and returns empty
 * progress instead of throwing, so the home page never breaks on bad data.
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
  const store =
    storage ??
    (typeof window !== "undefined" ? window.localStorage : null);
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
