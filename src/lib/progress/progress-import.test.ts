import { describe, expect, it } from "vitest";

import {
  exportProgressJson,
  parseProgressImport,
  type ProgressStore,
} from "./progress";

const STORE: ProgressStore = {
  linear: {
    completedSteps: ["dekho", "khelo"],
    bestQuizScore: 75,
    lastQuizScore: 75,
    challengesPassed: ["reach-mse-below-0-05"],
    trainedState: { loss: 0.04, stepCount: 12, slope: 1, intercept: 0 },
  },
  "loss-curve": {
    completedSteps: ["dekho"],
    bestQuizScore: null,
    challengesPassed: [],
    trainedState: { loss: 0.5, stepCount: 3, value: 5, curve: "overfitting" },
  },
  activityDates: ["2026-12-10", "2026-12-11"],
  lastActive: { labId: "linear", step: "khelo" },
};

describe("progress import parsing, audit group 7", () => {
  it("round-trips a valid export exactly", () => {
    const result = parseProgressImport(exportProgressJson(STORE));
    expect(result).toEqual({ ok: true, store: STORE, droppedKeys: [] });
  });

  it("accepts an empty export as empty progress", () => {
    expect(parseProgressImport("{}")).toEqual({
      ok: true,
      store: {},
      droppedKeys: [],
    });
  });

  it("rejects corrupt JSON with a clear error", () => {
    const result = parseProgressImport("{not json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not valid JSON/i);
    }
  });

  it("rejects unknown shapes instead of guessing", () => {
    for (const text of ["[]", '"linear"', "42", "null", '{"foo": 1}']) {
      const result = parseProgressImport(text);
      expect(result.ok).toBe(false);
    }
  });

  it("rejects a lab entry with corrupt fields", () => {
    const bad = JSON.stringify({
      linear: {
        completedSteps: ["dekho", "bogus-step"],
        bestQuizScore: 75,
        challengesPassed: [],
      },
    });
    expect(parseProgressImport(bad).ok).toBe(false);
    const badScore = JSON.stringify({
      linear: { completedSteps: [], bestQuizScore: 140, challengesPassed: [] },
    });
    expect(parseProgressImport(badScore).ok).toBe(false);
    const badDates = JSON.stringify({ activityDates: ["2026-02-30"] });
    expect(parseProgressImport(badDates).ok).toBe(false);
    const badSnapshot = JSON.stringify({
      linear: {
        completedSteps: [],
        bestQuizScore: null,
        challengesPassed: [],
        trainedState: { loss: -1, stepCount: 2 },
      },
    });
    expect(parseProgressImport(badSnapshot).ok).toBe(false);
  });

  it("drops unknown lab ids and reports them, keeping known progress", () => {
    const text = JSON.stringify({
      linear: STORE.linear,
      "not-a-lab": { completedSteps: ["dekho"] },
    });
    const result = parseProgressImport(text);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.droppedKeys).toEqual(["not-a-lab"]);
      expect(result.store.linear).toEqual(STORE.linear);
      expect(result.store).not.toHaveProperty("not-a-lab");
    }
  });
});
