import { describe, expect, it } from "vitest";

import { bestLossPoint, describeLossCurveStatus } from "./loss-status";

describe("bestLossPoint", () => {
  it("returns null for an empty history", () => {
    expect(bestLossPoint([])).toBeNull();
  });

  it("finds the minimum and labels it with the real step, not the index", () => {
    // History starts at step 1, so index 1 is step 2. The minimum of
    // 4, 1, 2, 1 is 1 and its first occurrence is step 2.
    expect(bestLossPoint([4, 1, 2, 1], 1)).toEqual({
      index: 1,
      step: 2,
      value: 1,
    });
  });

  it("supports a history that starts at step 0, like epochs or degrees", () => {
    // Minimum of 3.5648, 0.0179, 1.1021 is 0.0179 at degree 1 here.
    expect(bestLossPoint([3.5648, 0.0179, 1.1021], 0)).toEqual({
      index: 1,
      step: 1,
      value: 0.0179,
    });
  });
});

describe("describeLossCurveStatus", () => {
  it("is honest when nothing has run yet", () => {
    const status = describeLossCurveStatus([], { lossLabel: "MSE" });
    expect(status.kind).toBe("none");
    expect(status.text).toMatch(/No MSE history yet/);
  });

  it("does not claim a trend from a single point", () => {
    const status = describeLossCurveStatus([30.4005], {
      lossLabel: "MSE",
    });
    expect(status.kind).toBe("one");
    expect(status.text).toMatch(/step 1/);
    expect(status.text).toMatch(/30\.4005/);
    expect(status.text).toMatch(/cannot show a trend/);
  });

  it("says falling well when the last step improves by more than 1 percent", () => {
    // 30.4005 to 22.5 is a fall of 7.9005, about 26 percent.
    const status = describeLossCurveStatus([47.16, 30.4005, 22.5], {
      lossLabel: "MSE",
    });
    expect(status.kind).toBe("falling");
    expect(status.text).toMatch(/MSE is falling well/);
    expect(status.text).toMatch(/30\.4005/);
    expect(status.text).toMatch(/22\.5000/);
  });

  it("says falling slowly, not well, for a small improvement", () => {
    // 1.0 to 0.995 is a 0.5 percent improvement: real, but small.
    const status = describeLossCurveStatus([1.0, 0.995], {
      lossLabel: "Log loss",
    });
    expect(status.kind).toBe("falling");
    expect(status.text).toMatch(/falling slowly/);
    expect(status.text).not.toMatch(/falling well/);
  });

  it("says stopped improving when the last step barely moves", () => {
    // 1.0 to 0.9995 is a 0.05 percent improvement, under the
    // 0.1 percent threshold, so it counts as stopped.
    const status = describeLossCurveStatus([1.0, 0.9995]);
    expect(status.kind).toBe("stalled");
    expect(status.text).toMatch(/Loss has stopped improving/);
  });

  it("says stopped improving when the value is exactly unchanged", () => {
    const status = describeLossCurveStatus([11, 11], { lossLabel: "WCSS" });
    expect(status.kind).toBe("stalled");
    expect(status.text).toMatch(/WCSS has stopped improving/);
  });

  it("says diverging when the last step grows the loss", () => {
    const status = describeLossCurveStatus([47.16, 16539.23], {
      lossLabel: "MSE",
    });
    expect(status.kind).toBe("diverging");
    expect(status.text).toMatch(/MSE is diverging/);
    expect(status.text).toMatch(/47\.1600/);
  });

  it("treats a rise from zero as diverging, not a divide by zero", () => {
    const status = describeLossCurveStatus([0, 0.5], {
      lossLabel: "Classification error",
    });
    expect(status.kind).toBe("diverging");
    expect(status.text).not.toMatch(/NaN|Infinity/);
  });

  it("reports reaching zero as converged, since loss cannot fall further", () => {
    const status = describeLossCurveStatus([0.2, 0], {
      lossLabel: "Classification error",
    });
    expect(status.kind).toBe("converged");
    expect(status.text).toMatch(/reached zero/);
  });

  it("uses the caller step label and first step in the text", () => {
    const status = describeLossCurveStatus([2, 1.4], {
      lossLabel: "Train loss",
      stepLabel: "epoch",
      firstStep: 0,
    });
    expect(status.text).toMatch(/epoch 0/);
    expect(status.text).toMatch(/epoch 1/);
  });

  it("lets a caller use honest rising wording instead of diverging", () => {
    const status = describeLossCurveStatus([0.0179, 0.5], {
      lossLabel: "Test MSE",
      stepLabel: "degree",
      firstStep: 0,
      phrases: { rising: "is rising again, the overfitting signal" },
    });
    expect(status.kind).toBe("diverging");
    expect(status.text).toMatch(/Test MSE is rising again/);
    expect(status.text).not.toMatch(/diverging/);
  });
});
