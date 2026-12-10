/**
 * Linear Regression model module, Phase 0 Step 0.3.
 *
 * Reference implementation of the shared model module interface. It fits
 * y = mx + c by full-batch gradient descent on mean squared error (MSE),
 * written in plain TypeScript with no black-box library.
 *
 * Update rules, with n points and learning rate a:
 *   gradientM = (-2 / n) * sum(x * (y - prediction))
 *   gradientC = (-2 / n) * sum(y - prediction)
 *   m = m - a * gradientM
 *   c = c - a * gradientC
 */

import type {
  Dataset,
  ModelModule,
  ModelState,
  TrainStepOptions,
  TrainStepResult,
} from "./types";

export interface LinearRegressionParameters {
  /** Slope m in y = mx + c. */
  slope: number;
  /** Intercept c in y = mx + c. */
  intercept: number;
}

export type LinearRegressionState = ModelState<LinearRegressionParameters>;

const DEFAULT_PARAMETERS: LinearRegressionParameters = {
  slope: 0,
  intercept: 0,
};

export function createLinearRegressionState(
  initialParameters: Partial<LinearRegressionParameters> = {},
): LinearRegressionState {
  return {
    parameters: { ...DEFAULT_PARAMETERS, ...initialParameters },
    step: 0,
    lossHistory: [],
  };
}

function requireTargets(dataset: Dataset): void {
  if (dataset.length === 0) {
    throw new Error("dataset must contain at least one point");
  }
  for (const point of dataset) {
    if (typeof point.y !== "number" || Number.isNaN(point.y)) {
      throw new Error("every dataset point must have a target value");
    }
    if (point.x.length !== 1) {
      throw new Error("linear regression expects one input feature per point");
    }
  }
}

function predictWith(
  parameters: LinearRegressionParameters,
  input: number[],
): number {
  return parameters.slope * input[0] + parameters.intercept;
}

function meanSquaredError(
  parameters: LinearRegressionParameters,
  dataset: Dataset,
): number {
  let total = 0;
  for (const point of dataset) {
    const error = (point.y ?? 0) - predictWith(parameters, point.x);
    total += error * error;
  }
  return total / dataset.length;
}

export const linearRegression: ModelModule<LinearRegressionParameters> = {
  id: "linear",

  createInitialState: createLinearRegressionState,

  predict(state, input) {
    return predictWith(state.parameters, input);
  },

  loss(state, dataset) {
    requireTargets(dataset);
    return meanSquaredError(state.parameters, dataset);
  },

  trainStep(
    state,
    dataset,
    options: TrainStepOptions = {},
  ): TrainStepResult<LinearRegressionParameters> {
    requireTargets(dataset);
    const learningRate = options.learningRate ?? 0.01;
    const { slope, intercept } = state.parameters;
    const n = dataset.length;

    let gradientSlope = 0;
    let gradientIntercept = 0;
    for (const point of dataset) {
      const prediction = slope * point.x[0] + intercept;
      const error = (point.y ?? 0) - prediction;
      gradientSlope += point.x[0] * error;
      gradientIntercept += error;
    }
    gradientSlope = (-2 / n) * gradientSlope;
    gradientIntercept = (-2 / n) * gradientIntercept;

    const parameters: LinearRegressionParameters = {
      slope: slope - learningRate * gradientSlope,
      intercept: intercept - learningRate * gradientIntercept,
    };
    const previousLoss = meanSquaredError(state.parameters, dataset);
    const loss = meanSquaredError(parameters, dataset);
    const nextState: LinearRegressionState = {
      parameters,
      step: state.step + 1,
      lossHistory: [...state.lossHistory, loss],
    };
    return {
      state: nextState,
      loss,
      previousLoss,
      gradients: { slope: gradientSlope, intercept: gradientIntercept },
    };
  },
};
