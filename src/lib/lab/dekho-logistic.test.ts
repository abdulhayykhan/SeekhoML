import { describe, expect, it } from "vitest";

import {
  FIRST_BOUNDARY,
  FITTED_BOUNDARY,
  SHRINK_STEPS,
  formatBoundary,
  logLossForBoundary,
  logisticDekhoVisualState,
  sigmoidCurve,
} from "./dekho-logistic";
import { interpolateLine, type DekhoPoint } from "./dekho";

export const LAB_POINTS: DekhoPoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 6, y: 1 },
  { x: 7, y: 1 },
];

describe("logistic Dekho boundary maths", () => {
  it("has the first boundary at x = 2 and the fitted boundary at x = 3.5", () => {
    expect(FIRST_BOUNDARY).toEqual({ slope: 1, intercept: -2 });
    expect(FITTED_BOUNDARY).toEqual({ slope: 1, intercept: -3.5 });
    expect(formatBoundary(FIRST_BOUNDARY)).toBe(
      "w = 1.00, b = -2.00, boundary x = 2.00",
    );
    expect(formatBoundary(FITTED_BOUNDARY)).toBe(
      "w = 1.00, b = -3.50, boundary x = 3.50",
    );
  });

  it("computes the first boundary log loss from the real points", () => {
    expect(logLossForBoundary(LAB_POINTS, FIRST_BOUNDARY)).toBeCloseTo(
      0.3309,
      4,
    );
  });

  it("computes the fitted boundary log loss from the real points", () => {
    expect(logLossForBoundary(LAB_POINTS, FITTED_BOUNDARY)).toBeCloseTo(
      0.196,
      3,
    );
  });

  it("draws the sigmoid curve through p = 0.5 at the boundary", () => {
    const curve = sigmoidCurve(FITTED_BOUNDARY);
    expect(curve(3.5)).toBe(0.5);
    expect(curve(4)).toBeCloseTo(0.6225, 4);
    expect(curve(3)).toBeCloseTo(0.3775, 4);
  });

  it("lowers the log loss at every shrink step", () => {
    const losses: number[] = [];
    for (let step = 0; step <= SHRINK_STEPS; step += 1) {
      const line = interpolateLine(
        FIRST_BOUNDARY,
        FITTED_BOUNDARY,
        step / SHRINK_STEPS,
      );
      losses.push(logLossForBoundary(LAB_POINTS, line));
    }
    for (let index = 1; index < losses.length; index += 1) {
      expect(losses[index]).toBeLessThan(losses[index - 1]);
    }
    expect(losses[0]).toBeCloseTo(0.3309, 4);
    expect(losses[losses.length - 1]).toBeCloseTo(0.196, 3);
  });
});

describe("logisticDekhoVisualState", () => {
  it("shows only the points in the points stage, with no line and no loss", () => {
    const state = logisticDekhoVisualState(LAB_POINTS, "points", 0);

    expect(state.showPoints).toBe(true);
    expect(state.showLine).toBe(false);
    expect(state.showErrors).toBe(false);
    expect(state.line).toBeNull();
    expect(state.mse).toBeNull();
  });

  it("shows the first boundary without errors in the first-line stage", () => {
    const state = logisticDekhoVisualState(LAB_POINTS, "first-line", 0);

    expect(state.showPoints).toBe(true);
    expect(state.showLine).toBe(true);
    expect(state.showErrors).toBe(false);
    expect(state.line).toEqual(FIRST_BOUNDARY);
    expect(state.mse).toBeCloseTo(0.3309, 4);
  });

  it("shows the same first boundary with errors in the errors stage", () => {
    const state = logisticDekhoVisualState(LAB_POINTS, "errors", 0);

    expect(state.showLine).toBe(true);
    expect(state.showErrors).toBe(true);
    expect(state.line).toEqual(FIRST_BOUNDARY);
    expect(state.mse).toBeCloseTo(0.3309, 4);
  });

  it("moves the boundary from the first boundary to the fitted boundary in the errors-shrink stage", () => {
    const start = logisticDekhoVisualState(LAB_POINTS, "errors-shrink", 0);
    const end = logisticDekhoVisualState(LAB_POINTS, "errors-shrink", 1);

    expect(start.showErrors).toBe(true);
    expect(start.line).toEqual(FIRST_BOUNDARY);
    expect(start.mse).toBeCloseTo(0.3309, 4);
    expect(end.line?.slope).toBeCloseTo(FITTED_BOUNDARY.slope, 6);
    expect(end.line?.intercept).toBeCloseTo(FITTED_BOUNDARY.intercept, 6);
    expect(end.mse).toBeCloseTo(0.196, 3);
  });
});
