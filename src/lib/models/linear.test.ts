import { describe, expect, it } from "vitest";

import linearContent from "../../../content/models/linear.json";
import { parseModelContent } from "../content/model-content";
import {
  createLinearRegressionState,
  linearRegression,
  type LinearRegressionParameters,
} from "./linear";
import type { Dataset, ModelModule } from "./types";

// A perfect line, y = 2x + 1, so the correct answer is known exactly.
const PERFECT_LINE: Dataset = [
  { x: [0], y: 1 },
  { x: [1], y: 3 },
  { x: [2], y: 5 },
  { x: [3], y: 7 },
];

// The six points of the Linear Regression lab. Their least squares fit
// has MSE 0.02184, so a challenge target below that can never pass.
const LAB_POINTS: Dataset = [
  { x: [0], y: 1 },
  { x: [1], y: 2.8 },
  { x: [2], y: 5.2 },
  { x: [3], y: 6.9 },
  { x: [4], y: 9.1 },
  { x: [5], y: 10.8 },
];

describe("linear regression model module", () => {
  it("implements the shared model module interface", () => {
    const model: ModelModule<LinearRegressionParameters> = linearRegression;
    expect(model.id).toBe("linear");
    expect(typeof model.createInitialState).toBe("function");
    expect(typeof model.trainStep).toBe("function");
    expect(typeof model.predict).toBe("function");
    expect(typeof model.loss).toBe("function");
    expect(model.createInitialState().parameters).toEqual({
      slope: 0,
      intercept: 0,
    });
  });

  it("predicts y = mx + c for a known slope and intercept", () => {
    const state = createLinearRegressionState({ slope: 2, intercept: 1 });
    expect(linearRegression.predict(state, [0])).toBe(1);
    expect(linearRegression.predict(state, [3])).toBe(7);
    expect(linearRegression.predict(state, [10])).toBe(21);
  });

  it("has zero loss on data that lies exactly on its line", () => {
    const state = createLinearRegressionState({ slope: 2, intercept: 1 });
    expect(linearRegression.loss(state, PERFECT_LINE)).toBe(0);
  });

  it("computes MSE from the same predictions as predict", () => {
    const state = createLinearRegressionState({ slope: 1, intercept: 0 });
    const expected =
      PERFECT_LINE.reduce((sum, point) => {
        const error = (point.y ?? 0) - linearRegression.predict(state, point.x);
        return sum + error * error;
      }, 0) / PERFECT_LINE.length;
    expect(linearRegression.loss(state, PERFECT_LINE)).toBeCloseTo(
      expected,
      10,
    );
    expect(expected).toBeCloseTo(7.5, 10);
  });

  it("lowers loss after one gradient descent step on simple data", () => {
    const state = createLinearRegressionState({ slope: 0, intercept: 0 });
    const before = linearRegression.loss(state, PERFECT_LINE);
    expect(before).toBeCloseTo(21, 10);

    const result = linearRegression.trainStep(state, PERFECT_LINE, {
      learningRate: 0.01,
    });

    expect(result.previousLoss).toBeCloseTo(21, 10);
    expect(result.loss).toBeLessThan(before);
    expect(result.loss).toBeCloseTo(17.61835, 4);
    expect(result.state.step).toBe(1);
    expect(result.state.parameters.slope).toBeCloseTo(0.17, 10);
    expect(result.state.parameters.intercept).toBeCloseTo(0.08, 10);
    expect(result.state.lossHistory).toEqual([result.loss]);
    expect(linearRegression.loss(result.state, PERFECT_LINE)).toBeCloseTo(
      result.loss,
      10,
    );
  });

  it("does not mutate the state passed to trainStep", () => {
    const state = createLinearRegressionState({ slope: 0, intercept: 0 });
    linearRegression.trainStep(state, PERFECT_LINE, { learningRate: 0.01 });
    expect(state.parameters).toEqual({ slope: 0, intercept: 0 });
    expect(state.step).toBe(0);
    expect(state.lossHistory).toEqual([]);
  });

  it("shows divergence when the learning rate is far too high", () => {
    const state = createLinearRegressionState({ slope: 0, intercept: 0 });
    const result = linearRegression.trainStep(state, PERFECT_LINE, {
      learningRate: 1,
    });
    expect(result.loss).toBeGreaterThan(result.previousLoss);
    expect(result.loss).toBeCloseTo(1151.5, 4);
  });

  it("rejects an empty dataset for loss and trainStep", () => {
    const state = createLinearRegressionState();
    expect(() => linearRegression.loss(state, [])).toThrow(
      "dataset must contain at least one point",
    );
    expect(() => linearRegression.trainStep(state, [])).toThrow(
      "dataset must contain at least one point",
    );
  });

  it("rejects a point with no target value", () => {
    const state = createLinearRegressionState();
    expect(() => linearRegression.loss(state, [{ x: [1] }])).toThrow(
      "every dataset point must have a target value",
    );
  });

  it("agrees with the sample content file on the formula and defaults", () => {
    const content = parseModelContent(linearContent);
    expect(content.id).toBe("linear");
    expect(content.samjho.formula.plain).toBe("y = m * x + c");
    expect(content.train.defaultLearningRate).toBe(0.01);
    expect(content.train.lossName).toBe("MSE");
  });

  it("reaches MSE below 0.05 within 100 steps at learning rate 0.01 on the lab points", () => {
    let state = createLinearRegressionState();
    for (let step = 0; step < 100; step += 1) {
      state = linearRegression.trainStep(state, LAB_POINTS, {
        learningRate: 0.01,
      }).state;
      if (linearRegression.loss(state, LAB_POINTS) < 0.05) {
        break;
      }
    }
    expect(linearRegression.loss(state, LAB_POINTS)).toBeLessThan(0.05);
    expect(state.step).toBeLessThanOrEqual(100);
  });

  it("approaches a least squares floor below 0.05 on the lab points", () => {
    let state = createLinearRegressionState();
    for (let step = 0; step < 1000; step += 1) {
      state = linearRegression.trainStep(state, LAB_POINTS, {
        learningRate: 0.01,
      }).state;
    }
    expect(linearRegression.loss(state, LAB_POINTS)).toBeLessThan(0.025);
  });

  it("sets the lab MSE challenge target to a reachable 0.05", () => {
    const content = parseModelContent(linearContent);
    const challenge = content.challenges.find(
      (item) => item.id === "reach-mse-below-0-05",
    );
    expect(challenge).toBeDefined();
    expect(challenge?.target).toBe(0.05);
    let state = createLinearRegressionState();
    for (let step = 0; step < (challenge?.maxSteps ?? 100); step += 1) {
      state = linearRegression.trainStep(state, LAB_POINTS, {
        learningRate: 0.01,
      }).state;
    }
    expect(linearRegression.loss(state, LAB_POINTS)).toBeLessThan(0.05);
  });
});
