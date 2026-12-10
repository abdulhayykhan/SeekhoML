import { describe, expect, it } from "vitest";

import {
  FIRST_LINE,
  SHRINK_STEPS,
  dekhoVisualState,
  interpolateLine,
  leastSquaresLine,
  meanSquaredErrorForLine,
  type DekhoPoint,
} from "./dekho";

export const LAB_POINTS: DekhoPoint[] = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

describe("Dekho line maths", () => {
  it("fits the least squares line through the lab points", () => {
    const fitted = leastSquaresLine(LAB_POINTS);

    expect(fitted.slope).toBeCloseTo(1.9886, 3);
    expect(fitted.intercept).toBeCloseTo(0.9952, 3);
  });

  it("computes the first line MSE from the real points", () => {
    expect(meanSquaredErrorForLine(LAB_POINTS, FIRST_LINE)).toBeCloseTo(
      14.89,
      2,
    );
  });

  it("computes the fitted line MSE from the real points", () => {
    const fitted = leastSquaresLine(LAB_POINTS);

    expect(meanSquaredErrorForLine(LAB_POINTS, fitted)).toBeCloseTo(
      0.02184,
      4,
    );
  });

  it("interpolates from the first line to the fitted line", () => {
    const fitted = leastSquaresLine(LAB_POINTS);

    expect(interpolateLine(FIRST_LINE, fitted, 0)).toEqual(FIRST_LINE);
    expect(interpolateLine(FIRST_LINE, fitted, 1)).toEqual(fitted);
    const halfway = interpolateLine(FIRST_LINE, fitted, 0.5);
    expect(halfway.slope).toBeCloseTo((FIRST_LINE.slope + fitted.slope) / 2, 6);
    expect(halfway.intercept).toBeCloseTo(
      (FIRST_LINE.intercept + fitted.intercept) / 2,
      6,
    );
  });

  it("lowers the MSE at every shrink step", () => {
    const fitted = leastSquaresLine(LAB_POINTS);
    const errors: number[] = [];
    for (let step = 0; step <= SHRINK_STEPS; step += 1) {
      const line = interpolateLine(
        FIRST_LINE,
        fitted,
        step / SHRINK_STEPS,
      );
      errors.push(meanSquaredErrorForLine(LAB_POINTS, line));
    }

    for (let index = 1; index < errors.length; index += 1) {
      expect(errors[index]).toBeLessThan(errors[index - 1]);
    }
    expect(errors[0]).toBeCloseTo(14.89, 2);
    expect(errors[errors.length - 1]).toBeCloseTo(0.02184, 4);
  });
});

describe("dekhoVisualState", () => {
  it("shows only the points in the points stage, with no line and no MSE", () => {
    const state = dekhoVisualState(LAB_POINTS, "points", 0);

    expect(state.showPoints).toBe(true);
    expect(state.showLine).toBe(false);
    expect(state.showErrors).toBe(false);
    expect(state.line).toBeNull();
    expect(state.mse).toBeNull();
  });

  it("shows the first line without errors in the first-line stage", () => {
    const state = dekhoVisualState(LAB_POINTS, "first-line", 0);

    expect(state.showPoints).toBe(true);
    expect(state.showLine).toBe(true);
    expect(state.showErrors).toBe(false);
    expect(state.line).toEqual(FIRST_LINE);
    expect(state.mse).toBeCloseTo(14.89, 2);
  });

  it("shows the same first line with errors in the errors stage", () => {
    const state = dekhoVisualState(LAB_POINTS, "errors", 0);

    expect(state.showLine).toBe(true);
    expect(state.showErrors).toBe(true);
    expect(state.line).toEqual(FIRST_LINE);
    expect(state.mse).toBeCloseTo(14.89, 2);
  });

  it("moves the line from the first line to the fitted line in the errors-shrink stage", () => {
    const start = dekhoVisualState(LAB_POINTS, "errors-shrink", 0);
    const fitted = leastSquaresLine(LAB_POINTS);
    const end = dekhoVisualState(LAB_POINTS, "errors-shrink", 1);

    expect(start.showErrors).toBe(true);
    expect(start.line).toEqual(FIRST_LINE);
    expect(start.mse).toBeCloseTo(14.89, 2);
    expect(end.line?.slope).toBeCloseTo(fitted.slope, 6);
    expect(end.line?.intercept).toBeCloseTo(fitted.intercept, 6);
    expect(end.mse).toBeCloseTo(0.02184, 4);
  });
});
