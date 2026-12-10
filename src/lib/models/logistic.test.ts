import { describe, expect, it } from "vitest";

import logisticContent from "../../../content/models/logistic.json";
import { parseModelContent } from "../content/model-content";
import {
  createLogisticRegressionState,
  decisionBoundary,
  logisticRegression,
  sigmoid,
  type LogisticRegressionParameters,
} from "./logistic";
import type { Dataset, ModelModule } from "./types";

// The eight points of the Logistic Regression lab: class 0 for x
// below 4, class 1 for x from 4 on, so the boundary sits between
// 3 and 4.
const LAB_POINTS: Dataset = [
  { x: [0], y: 0 },
  { x: [1], y: 0 },
  { x: [2], y: 0 },
  { x: [3], y: 0 },
  { x: [4], y: 1 },
  { x: [5], y: 1 },
  { x: [6], y: 1 },
  { x: [7], y: 1 },
];

describe("logistic regression model module", () => {
  it("implements the shared model module interface", () => {
    const model: ModelModule<LogisticRegressionParameters> =
      logisticRegression;
    expect(model.id).toBe("logistic");
    expect(typeof model.createInitialState).toBe("function");
    expect(typeof model.trainStep).toBe("function");
    expect(typeof model.predict).toBe("function");
    expect(typeof model.loss).toBe("function");
    expect(model.createInitialState().parameters).toEqual({
      weight: 0,
      bias: 0,
    });
  });

  it("computes the sigmoid for known scores", () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(1)).toBeCloseTo(0.7311, 4);
    expect(sigmoid(-1)).toBeCloseTo(0.2689, 4);
    expect(sigmoid(2)).toBeCloseTo(0.8808, 4);
    expect(sigmoid(-2)).toBeCloseTo(0.1192, 4);
  });

  it("predicts a probability from w, b, and x", () => {
    const state = createLogisticRegressionState({ weight: 1, bias: -3.5 });
    expect(logisticRegression.predict(state, [4])).toBeCloseTo(0.6225, 4);
    expect(logisticRegression.predict(state, [3])).toBeCloseTo(0.3775, 4);
    expect(logisticRegression.predict(state, [3.5])).toBe(0.5);
  });

  it("reports the decision boundary where p is 0.5", () => {
    expect(
      decisionBoundary({ weight: 1, bias: -3.5 }),
    ).toBeCloseTo(3.5, 10);
    expect(decisionBoundary({ weight: 0, bias: 0 })).toBeNull();
  });

  it("has log loss 0.69315 at w = 0, b = 0", () => {
    const state = createLogisticRegressionState({ weight: 0, bias: 0 });
    expect(logisticRegression.loss(state, LAB_POINTS)).toBeCloseTo(
      0.69315,
      4,
    );
  });

  it("computes log loss from the same predictions as predict", () => {
    const state = createLogisticRegressionState({ weight: 1, bias: -3.5 });
    const expected =
      LAB_POINTS.reduce((sum, point) => {
        const p = logisticRegression.predict(state, point.x);
        const y = point.y ?? 0;
        return sum - (y * Math.log(p) + (1 - y) * Math.log(1 - p));
      }, 0) / LAB_POINTS.length;
    expect(logisticRegression.loss(state, LAB_POINTS)).toBeCloseTo(
      expected,
      10,
    );
    expect(expected).toBeCloseTo(0.196, 3);
  });

  it("lowers loss after one gradient descent step at learning rate 0.5", () => {
    const state = createLogisticRegressionState({ weight: 0, bias: 0 });
    const before = logisticRegression.loss(state, LAB_POINTS);
    expect(before).toBeCloseTo(0.69315, 4);

    const result = logisticRegression.trainStep(state, LAB_POINTS, {
      learningRate: 0.5,
    });

    expect(result.previousLoss).toBeCloseTo(0.69315, 4);
    expect(result.loss).toBeLessThan(before);
    expect(result.loss).toBeCloseTo(0.62076, 4);
    expect(result.gradients?.weight).toBeCloseTo(-1, 10);
    expect(result.gradients?.bias).toBeCloseTo(0, 10);
    expect(result.state.step).toBe(1);
    expect(result.state.parameters.weight).toBeCloseTo(0.5, 10);
    expect(result.state.parameters.bias).toBeCloseTo(0, 10);
    expect(result.state.lossHistory).toEqual([result.loss]);
    expect(logisticRegression.loss(result.state, LAB_POINTS)).toBeCloseTo(
      result.loss,
      10,
    );
  });

  it("does not mutate the state passed to trainStep", () => {
    const state = createLogisticRegressionState({ weight: 0, bias: 0 });
    logisticRegression.trainStep(state, LAB_POINTS, { learningRate: 0.5 });
    expect(state.parameters).toEqual({ weight: 0, bias: 0 });
    expect(state.step).toBe(0);
    expect(state.lossHistory).toEqual([]);
  });

  it("shows the loss growing when the learning rate is 2", () => {
    const state = createLogisticRegressionState({ weight: 0, bias: 0 });
    const result = logisticRegression.trainStep(state, LAB_POINTS, {
      learningRate: 2,
    });
    expect(result.loss).toBeGreaterThan(result.previousLoss);
    expect(result.loss).toBeCloseTo(1.6051, 4);
    expect(result.state.parameters.weight).toBeCloseTo(2, 10);
  });

  it("rejects an empty dataset for loss and trainStep", () => {
    const state = createLogisticRegressionState();
    expect(() => logisticRegression.loss(state, [])).toThrow(
      "dataset must contain at least one point",
    );
    expect(() => logisticRegression.trainStep(state, [])).toThrow(
      "dataset must contain at least one point",
    );
  });

  it("rejects a point with no target value or a non-binary class", () => {
    const state = createLogisticRegressionState();
    expect(() => logisticRegression.loss(state, [{ x: [1] }])).toThrow(
      "every dataset point must have a target value",
    );
    expect(() =>
      logisticRegression.loss(state, [{ x: [1], y: 2 }]),
    ).toThrow("logistic regression expects class 0 or 1");
  });

  it("agrees with the sample content file on the formula and defaults", () => {
    const content = parseModelContent(logisticContent);
    expect(content.id).toBe("logistic");
    expect(content.samjho.formula.plain).toBe(
      "p = 1 / (1 + exp(-(w * x + b)))",
    );
    expect(content.train.defaultLearningRate).toBe(0.5);
    expect(content.train.lossName).toBe("Log loss");
  });

  it("reaches log loss below 0.20 within 100 steps at learning rate 0.5 on the lab points", () => {
    let state = createLogisticRegressionState();
    for (let step = 0; step < 100; step += 1) {
      state = logisticRegression.trainStep(state, LAB_POINTS, {
        learningRate: 0.5,
      }).state;
      if (logisticRegression.loss(state, LAB_POINTS) < 0.2) {
        break;
      }
    }
    expect(logisticRegression.loss(state, LAB_POINTS)).toBeLessThan(0.2);
    expect(state.step).toBe(69);
  });

  it("sets the lab log loss challenge target to a reachable 0.20", () => {
    const content = parseModelContent(logisticContent);
    const challenge = content.challenges.find(
      (item) => item.id === "reach-log-loss-below-0-20",
    );
    expect(challenge).toBeDefined();
    expect(challenge?.target).toBe(0.2);
    let state = createLogisticRegressionState();
    for (let step = 0; step < (challenge?.maxSteps ?? 100); step += 1) {
      state = logisticRegression.trainStep(state, LAB_POINTS, {
        learningRate: 0.5,
      }).state;
    }
    expect(logisticRegression.loss(state, LAB_POINTS)).toBeLessThan(0.2);
  });
});
