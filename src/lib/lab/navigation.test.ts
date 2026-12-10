import { describe, expect, it } from "vitest";

import {
  furthestVisitedAfter,
  isStepReachable,
  labStepHref,
  nextStep,
  parseStepParam,
  previousStep,
  reachableSteps,
} from "./navigation";

describe("lab navigation helpers", () => {
  it("parses a valid step param and rejects anything else", () => {
    expect(parseStepParam("dekho")).toBe("dekho");
    expect(parseStepParam("test")).toBe("test");
    expect(parseStepParam(undefined)).toBeNull();
    expect(parseStepParam("")).toBeNull();
    expect(parseStepParam("bogus")).toBeNull();
    expect(parseStepParam(["dekho"])).toBeNull();
  });

  it("moves to the next and previous step in the locked order", () => {
    expect(nextStep("dekho")).toBe("khelo");
    expect(nextStep("khelo")).toBe("samjho");
    expect(nextStep("samjho")).toBe("train");
    expect(nextStep("train")).toBe("test");
    expect(nextStep("test")).toBeNull();
    expect(previousStep("dekho")).toBeNull();
    expect(previousStep("khelo")).toBe("dekho");
    expect(previousStep("test")).toBe("train");
  });

  it("only reaches steps up to the furthest visited step", () => {
    expect(reachableSteps("dekho")).toEqual(["dekho"]);
    expect(reachableSteps("samjho")).toEqual(["dekho", "khelo", "samjho"]);
    expect(reachableSteps("test")).toEqual([
      "dekho",
      "khelo",
      "samjho",
      "train",
      "test",
    ]);
    expect(isStepReachable("khelo", "samjho")).toBe(true);
    expect(isStepReachable("samjho", "samjho")).toBe(true);
    expect(isStepReachable("train", "samjho")).toBe(false);
    expect(isStepReachable("test", "dekho")).toBe(false);
  });

  it("advances the furthest visited step but never moves it back", () => {
    expect(furthestVisitedAfter("khelo", "dekho")).toBe("khelo");
    expect(furthestVisitedAfter("dekho", "samjho")).toBe("samjho");
    expect(furthestVisitedAfter("test", "test")).toBe("test");
  });

  it("builds a lab step link with the step as a search param", () => {
    expect(labStepHref("linear", "samjho")).toBe("/models/linear?step=samjho");
    expect(labStepHref("linear", "dekho")).toBe("/models/linear?step=dekho");
  });
});
