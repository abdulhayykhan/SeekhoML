import { describe, expect, it } from "vitest";

import type { StepId } from "../design-tokens";

import {
  PROGRESS_STORAGE_KEY,
  applyProgressUpdate,
  checkProgressStorage,
  completeStep,
  exportProgressJson,
  mergeProgressStores,
  recordLastActive,
  resetProgress,
  currentStreak,
  localDateKey,
  completedStepCount,
  emptyModelProgress,
  findContinueTarget,
  getLabProgress,
  nextIncompleteStep,
  normalizeModelProgress,
  readProgress,
  recordChallengeGivenUp,
  recordChallengePassed,
  recordQuizScore,
  updateProgress,
  writeProgress,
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
          challengesPassed: ["reach-mse-below-0-05"],
        },
      }),
    });
    expect(readProgress(storage)).toEqual({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-05"],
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
      labId: "linear",
      nextStep: "samjho",
    });
  });

  it("skips finished models and models with no progress when finding a continue target", () => {
    const store = {
      linear: {
        completedSteps: ["dekho", "khelo", "samjho", "train", "test"] as StepId[],
        bestQuizScore: 100,
        lastQuizScore: 100,
        challengesPassed: [],
      },
      knn: {
        completedSteps: ["dekho", "khelo"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(findContinueTarget(store)).toEqual({
      labId: "knn",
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
          lastQuizScore: 100,
          challengesPassed: [],
        },
      }),
    ).toBeNull();
  });
});

describe("progress writes", () => {
  it("completes a step in STEP_ORDER order and never duplicates it", () => {
    const store = {
      linear: {
        completedSteps: ["khelo"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    const next = completeStep(store, "linear", "dekho");
    expect(next.linear?.completedSteps).toEqual(["dekho", "khelo"]);
    expect(completeStep(next, "linear", "dekho").linear?.completedSteps).toEqual([
      "dekho",
      "khelo",
    ]);
    expect(store.linear.completedSteps).toEqual(["khelo"]);
  });

  it("completing a step creates the model entry when there is none", () => {
    const next = completeStep({}, "knn", "dekho", new Date(2026, 11, 11));
    expect(next).toEqual({
      knn: {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: [],
      },
      activityDates: ["2026-12-11"],
      lastActive: { labId: "knn", step: "dekho" },
    });
  });

  it("keeps the best quiz score and marks the test step complete", () => {
    const scored = recordQuizScore({}, "linear", 80);
    expect(scored.linear).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 80,
      lastQuizScore: 80,
      challengesPassed: [],
    });
    expect(recordQuizScore(scored, "linear", 60).linear?.bestQuizScore).toBe(
      80,
    );
    expect(recordQuizScore(scored, "linear", 90).linear?.bestQuizScore).toBe(
      90,
    );
  });

  it("ignores a quiz score outside 0 to 100", () => {
    expect(recordQuizScore({}, "linear", 101)).toEqual({});
    expect(recordQuizScore({}, "linear", -1)).toEqual({});
    expect(recordQuizScore({}, "linear", Number.NaN)).toEqual({});
  });

  it("records a passed challenge once and marks the test step complete", () => {
    const passed = recordChallengePassed({}, "linear", "reach-mse-below-0-05");
    expect(passed.linear).toEqual({
      completedSteps: ["test"],
      bestQuizScore: null,
      challengesPassed: ["reach-mse-below-0-05"],
    });
    expect(
      recordChallengePassed(passed, "linear", "reach-mse-below-0-05").linear
        ?.challengesPassed,
    ).toEqual(["reach-mse-below-0-05"]);
  });

  it("ignores an empty challenge id", () => {
    expect(recordChallengePassed({}, "linear", "   ")).toEqual({});
    expect(recordChallengePassed({}, "linear", "")).toEqual({});
  });

  it("writes the store as JSON under the locked key", () => {
    const storage = memoryStorage();
    const store = {
      linear: {
        completedSteps: ["dekho"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(writeProgress(store, storage)).toBe(true);
    expect(readProgress(storage)).toEqual(store);
  });

  it("writeProgress returns false instead of throwing when storage fails", () => {
    const store = {
      linear: {
        completedSteps: ["dekho"] as StepId[],
        bestQuizScore: null,
        challengesPassed: [],
      },
    };
    expect(writeProgress(store, null)).toBe(false);
    const throwing = memoryStorage();
    throwing.setItem = () => {
      throw new Error("quota exceeded");
    };
    expect(writeProgress(store, throwing)).toBe(false);
  });

  it("updateProgress reads, updates, writes, and returns the new store", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    });
    const next = updateProgress("linear", (model) => ({
      ...model,
      bestQuizScore: 75,
    }), storage);
    expect(next.linear?.bestQuizScore).toBe(75);
    expect(next.linear?.completedSteps).toEqual(["dekho"]);
    expect(readProgress(storage)).toEqual(next);
  });

  it("updateProgress keeps working in memory when the write fails", () => {
    const next = updateProgress("linear", (model) => ({
      ...model,
      bestQuizScore: 75,
    }), null);
    expect(next.linear?.bestQuizScore).toBe(75);
  });
});

describe("foundation progress", () => {
  it("reads old model-only v1 data exactly as before", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo"],
          bestQuizScore: 80,
          challengesPassed: ["reach-mse-below-0-05"],
        },
        knn: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
      }),
    });
    const store = readProgress(storage);
    expect(store.linear?.completedSteps).toEqual(["dekho", "khelo"]);
    expect(store.linear?.bestQuizScore).toBe(80);
    expect(findContinueTarget(store)).toEqual({
      labId: "linear",
      nextStep: "samjho",
    });
    expect(getLabProgress(store, "train-test-split")).toEqual(
      emptyModelProgress(),
    );
  });

  it("saves and reads foundation progress beside model progress", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    });
    let store = readProgress(storage);
    store = completeStep(store, "train-test-split", "dekho");
    store = recordQuizScore(store, "train-test-split", 75);
    store = recordChallengePassed(
      store,
      "train-test-split",
      "set-test-share-to-20-percent",
    );
    expect(writeProgress(store, storage)).toBe(true);
    const reread = readProgress(storage);
    expect(reread.linear?.completedSteps).toEqual(["dekho"]);
    expect(reread["train-test-split"]).toEqual({
      completedSteps: ["dekho", "test"],
      bestQuizScore: 75,
      lastQuizScore: 75,
      challengesPassed: ["set-test-share-to-20-percent"],
    });
    // Continue where you left off follows the last active lab,
    // foundations included, instead of models only.
    expect(findContinueTarget(reread)).toEqual({
      labId: "train-test-split",
      nextStep: "khelo",
    });
  });

  it("ignores unknown foundation-like ids", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        "not-a-lab": {
          completedSteps: ["dekho"],
          bestQuizScore: 100,
          lastQuizScore: 100,
          challengesPassed: [],
        },
      }),
    });
    expect(readProgress(storage)).toEqual({});
  });
});

describe("activity dates and streak, Phase 5 Step 5.5", () => {
  const day = (date: number) => new Date(2026, 11, date);

  it("formats a local calendar date key with padded month and day", () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(localDateKey(new Date(2026, 11, 11, 0, 1))).toBe("2026-12-11");
    expect(localDateKey(new Date(Number.NaN))).toBeNull();
  });

  it("stamps activity through every shared progress write function", () => {
    let store = completeStep({}, "linear", "dekho", day(9));
    store = recordQuizScore(store, "linear", 80, day(10));
    store = recordChallengePassed(store, "linear", "reach-mse-below-0-05", day(11));
    expect(store.activityDates).toEqual(["2026-12-09", "2026-12-10", "2026-12-11"]);
    expect(store.linear).toEqual({
      completedSteps: ["dekho", "test"],
      bestQuizScore: 80,
      lastQuizScore: 80,
      challengesPassed: ["reach-mse-below-0-05"],
    });
  });

  it("counts duplicate same-day activity once", () => {
    let store = completeStep({}, "linear", "dekho", day(11));
    store = completeStep(store, "knn", "dekho", day(11));
    store = recordQuizScore(store, "linear", 50, day(11));
    expect(store.activityDates).toEqual(["2026-12-11"]);
    expect(currentStreak(store.activityDates, day(11))).toBe(1);
  });

  it("does not stamp activity for an invalid quiz score or empty challenge", () => {
    expect(recordQuizScore({}, "linear", 101, day(11))).toEqual({});
    expect(recordChallengePassed({}, "linear", "  ", day(11))).toEqual({});
  });

  it("counts a streak ending today and one ending yesterday", () => {
    const dates = ["2026-12-09", "2026-12-10", "2026-12-11"];
    expect(currentStreak(dates, day(11))).toBe(3);
    expect(currentStreak(dates, day(12))).toBe(3);
    expect(currentStreak(dates, day(13))).toBe(0);
  });

  it("stops the streak at a gap and ignores duplicates and future dates", () => {
    const dates = ["2026-12-07", "2026-12-09", "2026-12-10", "2026-12-10", "2026-12-20"];
    expect(currentStreak(dates, day(11))).toBe(2);
    expect(currentStreak(["2026-12-20"], day(11))).toBe(0);
    expect(currentStreak([], day(11))).toBe(0);
    expect(currentStreak(undefined, day(11))).toBe(0);
  });

  it("counts across a month boundary", () => {
    const dates = ["2026-11-29", "2026-11-30", "2026-12-01"];
    expect(currentStreak(dates, new Date(2026, 11, 1))).toBe(3);
  });

  it("reads old saved progress with no dates without losing anything", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo"],
          bestQuizScore: 80,
          challengesPassed: ["reach-mse-below-0-05"],
        },
      }),
    });
    const store = readProgress(storage);
    expect(store).toEqual({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-05"],
      },
    });
    expect(currentStreak(store.activityDates, day(11))).toBe(0);
    const next = completeStep(store, "linear", "samjho", day(11));
    expect(next.linear).toEqual({
      completedSteps: ["dekho", "khelo", "samjho"],
      bestQuizScore: 80,
      challengesPassed: ["reach-mse-below-0-05"],
    });
    expect(next.activityDates).toEqual(["2026-12-11"]);
  });

  it("normalizes corrupt activity dates and keeps the lab progress", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: 80,
          challengesPassed: ["reach-mse-below-0-05"],
        },
        activityDates: ["2026-12-11", "not-a-date", "2026-02-30", 7, "2026-12-10", "2026-12-11"],
      }),
    });
    const store = readProgress(storage);
    expect(store.activityDates).toEqual(["2026-12-10", "2026-12-11"]);
    expect(store.linear?.bestQuizScore).toBe(80);
    const corrupt = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
        activityDates: "yesterday",
      }),
    });
    expect(readProgress(corrupt).activityDates).toBeUndefined();
    expect(readProgress(corrupt).linear?.completedSteps).toEqual(["dekho"]);
  });

  it("preserves activity dates through a write and read round trip", () => {
    const storage = memoryStorage();
    const store = completeStep({}, "linear", "dekho", day(11));
    expect(writeProgress(store, storage)).toBe(true);
    expect(readProgress(storage)).toEqual(store);
  });
});

describe("given-up challenges, audit fix pass group 1", () => {
  it("old data with no given-up list reads exactly as before", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: 80,
          challengesPassed: ["reach-mse-below-0-05"],
        },
      }),
    });
    expect(readProgress(storage).linear).toEqual({
      completedSteps: ["dekho"],
      bestQuizScore: 80,
      challengesPassed: ["reach-mse-below-0-05"],
    });
  });

  it("records a give-up once and completes the test step", () => {
    const once = recordChallengeGivenUp({}, "linear", "fit-hidden-dataset");
    const twice = recordChallengeGivenUp(once, "linear", "fit-hidden-dataset");
    expect(twice.linear?.challengesGivenUp).toEqual(["fit-hidden-dataset"]);
    expect(twice.linear?.completedSteps).toEqual(["test"]);
    expect(twice.linear?.challengesPassed).toEqual([]);
    expect(recordChallengeGivenUp({}, "linear", "  ")).toEqual({});
  });

  it("survives a write and read round trip, and a later pass clears it", () => {
    const storage = memoryStorage();
    const givenUp = recordChallengeGivenUp({}, "linear", "fit-hidden-dataset");
    expect(writeProgress(givenUp, storage)).toBe(true);
    expect(readProgress(storage).linear?.challengesGivenUp).toEqual([
      "fit-hidden-dataset",
    ]);
    const passed = recordChallengePassed(
      givenUp,
      "linear",
      "fit-hidden-dataset",
    );
    expect(passed.linear?.challengesPassed).toEqual(["fit-hidden-dataset"]);
    expect(passed.linear?.challengesGivenUp ?? []).toEqual([]);
    // Giving up on an already passed challenge changes nothing.
    const again = recordChallengeGivenUp(passed, "linear", "fit-hidden-dataset");
    expect(again.linear?.challengesGivenUp ?? []).toEqual([]);
  });

  it("drops corrupt given-up ids and ids that are also passed", () => {
    expect(
      normalizeModelProgress({
        completedSteps: [],
        bestQuizScore: null,
        challengesPassed: ["a"],
        challengesGivenUp: ["a", "b", "b", "", 7],
      }).challengesGivenUp,
    ).toEqual(["b"]);
    expect(
      normalizeModelProgress({
        completedSteps: [],
        bestQuizScore: null,
        challengesPassed: [],
        challengesGivenUp: "nope",
      }).challengesGivenUp,
    ).toBeUndefined();
  });
});

describe("audit fix pass group 2 progress rules", () => {
  const day = (date: number) => new Date(2026, 11, date);
  const partial = (steps: StepId[]) => ({
    completedSteps: steps,
    bestQuizScore: null,
    challengesPassed: [],
  });

  it("clicking through to Test alone does not complete it or stamp activity", () => {
    const store = { linear: partial(["dekho", "khelo", "samjho", "train"]) };
    const next = completeStep(store, "linear", "test", day(11));
    expect(next.linear?.completedSteps).toEqual([
      "dekho",
      "khelo",
      "samjho",
      "train",
    ]);
    expect(next.activityDates).toBeUndefined();
    expect(currentStreak(next.activityDates, day(11))).toBe(0);
  });

  it("submitting the quiz completes Test and stamps activity", () => {
    const next = recordQuizScore(
      { linear: partial(["dekho", "khelo", "samjho", "train"]) },
      "linear",
      50,
      day(11),
    );
    expect(next.linear?.completedSteps).toContain("test");
    expect(next.activityDates).toEqual(["2026-12-11"]);
    expect(next.lastActive).toEqual({ labId: "linear", step: "test" });
  });

  it("a challenge pass or give-up completes Test", () => {
    const passed = recordChallengePassed(
      {},
      "knn",
      "classify-test-point-at-k3",
      day(11),
    );
    expect(passed.knn?.completedSteps).toEqual(["test"]);
    const givenUp = recordChallengeGivenUp(
      {},
      "knn",
      "classify-test-point-at-k3",
      day(11),
    );
    expect(givenUp.knn?.completedSteps).toEqual(["test"]);
    expect(givenUp.activityDates).toEqual(["2026-12-11"]);
  });

  it("old saved completed Test steps stay completed with no quiz evidence", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo", "samjho", "train", "test"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    });
    const store = readProgress(storage);
    expect(store.linear?.completedSteps).toContain("test");
    const next = completeStep(store, "linear", "test", day(11));
    expect(next.linear?.completedSteps).toContain("test");
    expect(writeProgress(next, storage)).toBe(true);
    expect(readProgress(storage).linear?.completedSteps).toContain("test");
  });

  it("finds a continue target for foundations-only partial progress", () => {
    expect(
      findContinueTarget({ "bias-variance": partial(["dekho", "khelo"]) }),
    ).toEqual({ labId: "bias-variance", nextStep: "samjho" });
  });

  it("prefers the last active lab over map order", () => {
    const store = {
      linear: partial(["dekho"]),
      knn: partial(["dekho", "khelo"]),
      lastActive: { labId: "knn" as const, step: "samjho" as StepId },
    };
    expect(findContinueTarget(store)).toEqual({
      labId: "knn",
      nextStep: "samjho",
    });
  });

  it("falls through when the last active lab is complete, and returns null when all labs are complete", () => {
    const allSteps: StepId[] = ["dekho", "khelo", "samjho", "train", "test"];
    const store = {
      linear: partial(allSteps),
      "loss-curve": partial(["dekho"]),
      lastActive: { labId: "linear" as const, step: "test" as StepId },
    };
    expect(findContinueTarget(store)).toEqual({
      labId: "loss-curve",
      nextStep: "khelo",
    });
    expect(
      findContinueTarget({
        linear: partial(allSteps),
        lastActive: { labId: "linear" as const, step: "test" as StepId },
      }),
    ).toBeNull();
  });

  it("recordLastActive is additive, preserves other data, and stamps no activity", () => {
    const store = {
      linear: partial(["dekho"]),
      activityDates: ["2026-12-10"],
    };
    const next = recordLastActive(store, "loss-curve", "khelo");
    expect(next.lastActive).toEqual({ labId: "loss-curve", step: "khelo" });
    expect(next.linear).toEqual(store.linear);
    expect(next.activityDates).toEqual(["2026-12-10"]);
    const storage = memoryStorage();
    expect(writeProgress(next, storage)).toBe(true);
    expect(readProgress(storage)).toEqual(next);
  });

  it("drops a corrupt lastActive on read and keeps old data readable", () => {
    const storage = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: partial(["dekho"]),
        lastActive: { labId: "not-a-lab", step: "dekho" },
      }),
    });
    const store = readProgress(storage);
    expect(store.lastActive).toBeUndefined();
    expect(store.linear?.completedSteps).toEqual(["dekho"]);
    const badStep = memoryStorage({
      [PROGRESS_STORAGE_KEY]: JSON.stringify({
        linear: partial(["dekho"]),
        lastActive: { labId: "linear", step: "bogus" },
      }),
    });
    expect(readProgress(badStep).lastActive).toBeUndefined();
  });

  it("mergeProgressStores unions steps, scores, challenges, and dates", () => {
    const merged = mergeProgressStores(
      {
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: 60,
          challengesPassed: [],
          challengesGivenUp: ["fit-hidden-dataset"],
        },
        activityDates: ["2026-12-10"],
      },
      {
        linear: {
          completedSteps: ["khelo"],
          bestQuizScore: 80,
          challengesPassed: ["fit-hidden-dataset"],
        },
        knn: partial(["dekho"]),
        activityDates: ["2026-12-11"],
        lastActive: { labId: "knn", step: "khelo" },
      },
    );
    expect(merged.linear?.completedSteps).toEqual(["dekho", "khelo"]);
    expect(merged.linear?.bestQuizScore).toBe(80);
    expect(merged.linear?.challengesPassed).toEqual(["fit-hidden-dataset"]);
    expect(merged.linear?.challengesGivenUp ?? []).toEqual([]);
    expect(merged.knn?.completedSteps).toEqual(["dekho"]);
    expect(merged.activityDates).toEqual(["2026-12-10", "2026-12-11"]);
    expect(merged.lastActive).toEqual({ labId: "knn", step: "khelo" });
  });

  it("applyProgressUpdate preserves an external write made after a snapshot", () => {
    const storage = memoryStorage();
    const snapshot = readProgress(storage);
    expect(snapshot).toEqual({});
    // Another tab writes while this tab holds its mount snapshot.
    writeProgress({ knn: partial(["dekho", "khelo"]) }, storage);
    const result = applyProgressUpdate(
      (store) => completeStep(store, "linear", "dekho", day(11)),
      storage,
    );
    expect(result.saved).toBe(true);
    expect(result.store.knn?.completedSteps).toEqual(["dekho", "khelo"]);
    expect(result.store.linear?.completedSteps).toEqual(["dekho"]);
    expect(readProgress(storage).knn?.completedSteps).toEqual([
      "dekho",
      "khelo",
    ]);
  });

  it("applyProgressUpdate reports a failed write instead of throwing", () => {
    const throwing = memoryStorage();
    throwing.setItem = () => {
      throw new Error("quota exceeded");
    };
    const result = applyProgressUpdate(
      (store) => completeStep(store, "linear", "dekho", day(11)),
      throwing,
    );
    expect(result.saved).toBe(false);
    expect(result.store.linear?.completedSteps).toEqual(["dekho"]);
    expect(checkProgressStorage(throwing)).toBe(false);
    const untouched = memoryStorage();
    expect(checkProgressStorage(untouched)).toBe(true);
    expect(untouched.getItem(PROGRESS_STORAGE_KEY)).toBeNull();
    expect(untouched.length).toBe(0);
    expect(checkProgressStorage(null)).toBe(false);
  });

  it("resetProgress clears the store and exportProgressJson keeps its shape", () => {
    const storage = memoryStorage();
    const store = completeStep({}, "linear", "dekho", day(11));
    writeProgress(store, storage);
    const exported = JSON.parse(exportProgressJson(readProgress(storage)));
    expect(exported).toEqual(store);
    expect(resetProgress(storage)).toBe(true);
    expect(readProgress(storage)).toEqual({});
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();
    const throwing = memoryStorage();
    throwing.removeItem = () => {
      throw new Error("blocked");
    };
    expect(resetProgress(throwing)).toBe(false);
  });
});
