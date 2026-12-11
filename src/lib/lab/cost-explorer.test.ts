import { describe, expect, it } from "vitest";

import {
  gridBestOnSlice,
  isSeparableByX,
  leastSquaresLine,
  linearCostExplorer,
  logisticCostExplorer,
  sampleCostSlice,
} from "./cost-explorer";

const LINEAR_POINTS = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

const LOGISTIC_POINTS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 6, y: 1 },
  { x: 7, y: 1 },
];

describe("cost explorer maths", () => {
  it("finds the least squares line for the default linear points", () => {
    // Independent arithmetic: mean x is 2.5, mean y is 6.1333, the
    // slope is 34.8 / 17.5, and the intercept is mean y minus slope
    // times mean x.
    const best = leastSquaresLine(LINEAR_POINTS);
    expect(best).not.toBeNull();
    expect(best?.slope).toBeCloseTo(1.9885714285714289, 12);
    expect(best?.intercept).toBeCloseTo(0.9952380952380935, 12);
    expect(best?.loss).toBeCloseTo(0.021841269841269818, 12);
  });

  it("returns no least squares line when every x is the same", () => {
    expect(
      leastSquaresLine([
        { x: 2, y: 1 },
        { x: 2, y: 3 },
      ]),
    ).toBeNull();
  });

  it("reads linear slice losses from the shared model loss", () => {
    const data = linearCostExplorer(LINEAR_POINTS, 0, 0);
    expect(data.currentLoss).toBeCloseTo(47.156666666666666, 12);
    const slope = data.parameters[0];
    const intercept = data.parameters[1];
    // Holding c at 0, m = 2 gives squared errors totalling 5.74
    // over 6 points. Holding m at 0, c = 1 gives 217.34 over 6.
    expect(slope.lossAt(2)).toBeCloseTo(5.74 / 6, 10);
    expect(intercept.lossAt(1)).toBeCloseTo(217.34 / 6, 10);
    // The slope slice minimum at c = 0 is sum(x*y) / sum(x*x),
    // which is 124.3 / 55 = 2.26 exactly for these points.
    expect(slope.best?.value).toBeCloseTo(2.26, 12);
    expect(slope.best?.loss).toBeCloseTo(slope.lossAt(2.26), 12);
    // The intercept slice minimum at m = 0 is mean y.
    expect(intercept.best?.value).toBeCloseTo(35.8 / 6, 12);
    expect(data.note).toContain("MSE = 0.0218");
    expect(data.note).toContain("least squares");
  });

  it("marks the trained linear values as current, not the Khelo values", () => {
    const data = linearCostExplorer(LINEAR_POINTS, 2, 1);
    expect(data.currentLoss).toBeCloseTo(0.023333333333333286, 12);
    expect(data.currentSummary).toContain("m = 2.00");
    expect(data.currentSummary).toContain("c = 1.00");
    expect(data.parameters[0].current).toBe(2);
    expect(data.parameters[1].current).toBe(1);
  });

  it("reads logistic slice losses from the shared model loss", () => {
    const data = logisticCostExplorer(LOGISTIC_POINTS, 0, 0);
    // At w = 0 and b = 0 every probability is 0.5, so log loss is
    // log(2).
    expect(data.currentLoss).toBeCloseTo(Math.log(2), 12);
    const weight = data.parameters[0];
    const bias = data.parameters[1];
    expect(weight.lossAt(1)).toBeCloseTo(
      logisticCostExplorer(LOGISTIC_POINTS, 1, 0).currentLoss,
      12,
    );
    expect(bias.lossAt(-3.5)).toBeCloseTo(
      logisticCostExplorer(LOGISTIC_POINTS, 0, -3.5).currentLoss,
      12,
    );
    const known = logisticCostExplorer(LOGISTIC_POINTS, 1, -3.5);
    expect(known.currentLoss).toBeCloseTo(0.1960326036820073, 12);
  });

  it("labels the logistic slice best as a grid result, not an exact optimum", () => {
    const data = logisticCostExplorer(LOGISTIC_POINTS, 0, 0);
    for (const parameter of data.parameters) {
      expect(parameter.best?.label).toContain("grid");
      expect(parameter.best?.loss).toBeCloseTo(
        parameter.lossAt(parameter.best?.value ?? 0),
        12,
      );
      expect(parameter.min).toBeLessThanOrEqual(parameter.current);
      expect(parameter.max).toBeGreaterThanOrEqual(parameter.current);
    }
    // The default points separate perfectly, so no finite best
    // weight and bias exist.
    expect(data.note).toContain("no finite best");
  });

  it("detects separability in both directions and overlap", () => {
    expect(isSeparableByX(LOGISTIC_POINTS)).toBe(true);
    expect(
      isSeparableByX([
        { x: 0, y: 1 },
        { x: 1, y: 1 },
        { x: 2, y: 0 },
      ]),
    ).toBe(true);
    expect(
      isSeparableByX([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 2, y: 0 },
      ]),
    ).toBe(false);
    const overlapping = logisticCostExplorer(
      [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 2, y: 0 },
        { x: 3, y: 1 },
      ],
      0,
      0,
    );
    expect(overlapping.note).not.toContain("no finite best");
    expect(overlapping.note).toContain("lowest point found on this slice");
  });

  it("samples a slice evenly and finds a grid best", () => {
    const samples = sampleCostSlice((value) => (value - 1) ** 2, -1, 3, 5);
    expect(samples.map((sample) => sample.value)).toEqual([-1, 0, 1, 2, 3]);
    expect(samples.map((sample) => sample.loss)).toEqual([4, 1, 0, 1, 4]);
    const best = gridBestOnSlice((value) => (value - 1) ** 2, -1, 3, 40);
    expect(best.value).toBeCloseTo(1, 12);
    expect(best.loss).toBeCloseTo(0, 12);
  });

  it("updates when the points change", () => {
    const moved = LINEAR_POINTS.map((point, index) =>
      index === 5 ? { x: 5, y: 2 } : point,
    );
    const before = linearCostExplorer(LINEAR_POINTS, 2, 1);
    const after = linearCostExplorer(moved, 2, 1);
    expect(after.currentLoss).not.toBeCloseTo(before.currentLoss, 6);
    expect(after.note).not.toContain("MSE = 0.0218");
  });
});
