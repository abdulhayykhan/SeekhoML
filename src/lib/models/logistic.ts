/**
 * Logistic Regression model module, Phase 3.
 *
 * Implementation of the shared model module interface. It separates two
 * classes with one feature x, using the sigmoid of the score
 * z = w * x + b, trained by full-batch gradient descent on log loss,
 * written in plain TypeScript with no black-box library.
 *
 *   p = sigmoid(z) = 1 / (1 + exp(-z))
 *   class = 1 when p >= 0.5, else 0
 *   log loss = -(1 / n) * sum(y * ln(p) + (1 - y) * ln(1 - p))
 *   gradientW = (1 / n) * sum((p - y) * x)
 *   gradientB = (1 / n) * sum(p - y)
 *   w = w - learningRate * gradientW
 *   b = b - learningRate * gradientB
 *
 * The lab dataset is eight points, x from 0 to 7, with class 0 for
 * x below 4 and class 1 for x from 4 on, so the boundary sits between
 * 3 and 4. The loss is computed from the same predictions predict
 * returns, with each probability clamped only to keep log away from
 * zero, so the chart, the formula, and the loss value can never
 * disagree in any range the lab can reach.
 */

import type {
  Dataset,
  ModelModule,
  ModelState,
  TrainStepOptions,
  TrainStepResult,
} from "./types";

export interface LogisticRegressionParameters {
  /** Weight w in z = w * x + b. */
  weight: number;
  /** Bias b in z = w * x + b. */
  bias: number;
}

export type LogisticRegressionState = ModelState<LogisticRegressionParameters>;

const DEFAULT_PARAMETERS: LogisticRegressionParameters = {
  weight: 0,
  bias: 0,
};

/** The sigmoid, computed in a form that stays finite for large |z|. */
export function sigmoid(z: number): number {
  if (z >= 0) {
    return 1 / (1 + Math.exp(-z));
  }
  const expZ = Math.exp(z);
  return expZ / (1 + expZ);
}

/**
 * The decision boundary at a threshold: the x where p equals the
 * threshold, or null when w is 0 or the threshold is outside (0, 1).
 * At the usual threshold 0.5 this is -b / w. Audit group 5 (B8):
 * with w = 1, b = -4.5, threshold 0.60, the boundary is about 4.91,
 * not the p = 0.5 boundary at 4.50.
 */
export function decisionBoundary(
  parameters: LogisticRegressionParameters,
  threshold = 0.5,
): number | null {
  if (
    parameters.weight === 0 ||
    threshold <= 0 ||
    threshold >= 1
  ) {
    return null;
  }
  const logit = Math.log(threshold / (1 - threshold));
  return (logit - parameters.bias) / parameters.weight;
}

export function createLogisticRegressionState(
  initialParameters: Partial<LogisticRegressionParameters> = {},
): LogisticRegressionState {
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
    if (point.y !== 0 && point.y !== 1) {
      throw new Error("logistic regression expects class 0 or 1");
    }
    if (point.x.length !== 1) {
      throw new Error(
        "logistic regression expects one input feature per point",
      );
    }
  }
}

function predictWith(
  parameters: LogisticRegressionParameters,
  input: number[],
): number {
  return sigmoid(parameters.weight * input[0] + parameters.bias);
}

function logLoss(
  parameters: LogisticRegressionParameters,
  dataset: Dataset,
): number {
  let total = 0;
  for (const point of dataset) {
    const p = predictWith(parameters, point.x);
    const clamped = Math.min(1 - 1e-15, Math.max(1e-15, p));
    const y = point.y ?? 0;
    total += -(y * Math.log(clamped) + (1 - y) * Math.log(1 - clamped));
  }
  return total / dataset.length;
}

export const logisticRegression: ModelModule<LogisticRegressionParameters> = {
  id: "logistic",

  createInitialState: createLogisticRegressionState,

  predict(state, input) {
    return predictWith(state.parameters, input);
  },

  loss(state, dataset) {
    requireTargets(dataset);
    return logLoss(state.parameters, dataset);
  },

  trainStep(
    state,
    dataset,
    options: TrainStepOptions = {},
  ): TrainStepResult<LogisticRegressionParameters> {
    requireTargets(dataset);
    const learningRate = options.learningRate ?? 0.5;
    const { weight, bias } = state.parameters;
    const n = dataset.length;

    let gradientWeight = 0;
    let gradientBias = 0;
    for (const point of dataset) {
      const p = predictWith(state.parameters, point.x);
      const error = p - (point.y ?? 0);
      gradientWeight += error * point.x[0];
      gradientBias += error;
    }
    gradientWeight /= n;
    gradientBias /= n;

    const parameters: LogisticRegressionParameters = {
      weight: weight - learningRate * gradientWeight,
      bias: bias - learningRate * gradientBias,
    };
    const previousLoss = logLoss(state.parameters, dataset);
    const loss = logLoss(parameters, dataset);
    const nextState: LogisticRegressionState = {
      parameters,
      step: state.step + 1,
      lossHistory: [...state.lossHistory, loss],
    };
    return {
      state: nextState,
      loss,
      previousLoss,
      gradients: { weight: gradientWeight, bias: gradientBias },
    };
  },
};
