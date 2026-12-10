import { describe, expect, it } from "vitest";

import type { StepId } from "../design-tokens";

import {
  PROGRESS_STORAGE_KEY,
  completedStepCount,
  emptyModelProgress,
  findContinueTarget,
  nextIncompleteStep,
  normalizeModelProgress,
  readProgress,
} from "./progress";

function memoryStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  } satisfies Storage;
}

describe("progress storage", () => {
  it("uses the locked storage key", () => {
    expect(PROGRESS_STORAGE_KEY).toBe("seekhoml-progress-v1");
  });

  it("returns an empty store when storage is missing", () => {
    expect(readProgress(null)).toEqual({});
    expect(readProgress(undefined)).toEqual({});
  });

  it("returns an empty store when no progress is saved", () => {
    expect(readProgress(memoryStorage())).toEqual({});
  });

  it("returns an empty store for corrupt saved data", () => {
    const corrupt = memoryStorage({
      [PROGRESS_STORAGE_KEY]: "not json {",
    });
    expect(readProgress(corrupt)).toEqual({});
  });

  it("returns an empty store when saved data is not an object", () => {
    expect(
      readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: "[1, 2]" })),
    ).toEqual({});
    expect(
      readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: '"linear"' })),
    ).toEqual({});
    expect(
      readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: "42" })),
    ).toEqual({});
  });

  it("reads saved progress for a known model", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo"],
          bestQuizScore: 80,
          challengesPassed: ["reach-mse-below-0-01"],
        },
      }),
    });
    expect(readProgress(storage)).toEqual({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-01"],
      },
    });
  });

  it("ignores unknown model ids and keeps known models", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
        unknown: { completedSteps: ["dekho"], bestQuizScore: 100, challengesPassed: [] },
      }),
    });
    expect(readProgress(storage)).toEqual({
      linear: {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: [],
      },
    });
  });

  it("normalizes a corrupt model entry instead of failing", () => {
    expect(
      normalizeModelProgress({
        completedSteps: ["dekho", "dekho", "bogus", "test"],
        bestQuizScore: "high",
        challengesPassed: ["a", 7, "", "a"],
      }),
    ).toEqual({
      completedSteps: ["dekho", "test"],
      bestQuizScore: null,
      challengesPassed: ["a"],
    });
  });

  it("normalizes missing fields to empty progress", () => {
    expect(normalizeModelProgress(null)).toEqual(emptyModelProgress());
    expect(normalizeModelProgress({})).toEqual(emptyModelProgress());
    expect(normalizeModelProgress("nope")).toEqual(emptyModelProgress());
  });

  it("rejects a best quiz score outside 0 to 100", () => {
    expect(
      normalizeModelProgress({ bestQuizScore: 101 }).bestQuizScore,
    ).toBeNull();
    expect(
      normalizeModelProgress({ bestQuizScore: -1 }).bestQuizScore,
    ).toBeNull();
    expect(normalizeModelProgress({ bestQuizScore: 100 }).bestQuizScore).toBe(
      100,
    );
  });

  it("counts completed steps and finds the next incomplete step", () => {
    const store = {
      linear: {
        completedSteps: ["dekho", "khelo"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(completedStepCount(store, "linear")).toBe(2);
    expect(nextIncompleteStep(store, "linear")).toBe("samjho");
    expect(completedStepCount(store, "knn")).toBe(0);
    expect(nextIncompleteStep(store, "knn")).toBe("dekho");
  });

  it("returns no next step when all five steps are done", () => {
    const store = {
      linear: {
        completedSteps: ["dekho", "khelo", "samjho", "train", "test"] as StepId[],
        bestQuizScore: 90,
        challengesPassed: [],
      },
    };
    expect(nextIncompleteStep(store, "linear")).toBeNull();
  });

  it("finds the first model with partial progress to continue", () => {
    const store = {
      knn: {
        completedSteps: ["dekho"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
      linear: {
        completedSteps: ["dekho", "khelo"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(findContinueTarget(store)).toEqual({
      modelId: "linear",
      nextStep: "samjho",
    });
  });

  it("skips finished models and models with no progress when finding a continue target", () => {
    const store = {
      linear: {
        completedSteps: ["dekho", "khelo", "samjho", "train", "test"] as StepId[],
        bestQuizScore: 100,
        challengesPassed: [],
      },
      knn: {
        completedSteps: ["dekho", "khelo"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(findContinueTarget(store)).toEqual({
      modelId: "knn",
      nextStep: "samjho",
    });
  });

  it("returns no continue target when nothing is partially done", () => {
    expect(findContinueTarget({})).toBeNull();
    expect(
      findContinueTarget({
        linear: {
          completedSteps: ["dekho", "khelo", "samjho", "train", "test"],
          bestQuizScore: 100,
          challengesPassed: [],
        },
      }),
    ).toBeNull();
  });
});
