/**
 * Shared model module interface, Phase 0 Step 0.3.
 *
 * Every model in SeekhoML is a pure TypeScript module with the same shape.
 * The lab shell only talks to a model through this interface, so a new model
 * is added by adding one module, never by changing the shell. All maths runs
 * in the browser, with no black-box library.
 */

export type ModelId =
  | "linear"
  | "logistic"
  | "decision-tree"
  | "knn"
  | "kmeans";

export const MODEL_IDS: readonly ModelId[] = [
  "linear",
  "logistic",
  "decision-tree",
  "knn",
  "kmeans",
];

/** One training example. x holds the input features, y the target value. */
export interface DatasetPoint {
  x: number[];
  y?: number;
}

export type Dataset = DatasetPoint[];

/**
 * The full state of a model at one training step. Parameters hold the
 * learned values, step counts completed trainStep calls, and lossHistory
 * records the loss after every step, in order, for the loss chart.
 */
export interface ModelState<Params> {
  parameters: Params;
  step: number;
  lossHistory: number[];
}

/** Options for one training step. Models ignore options they do not use. */
export interface TrainStepOptions {
  learningRate?: number;
}

/**
 * The result of one training step. loss is the loss of the returned state,
 * previousLoss is the loss of the state before the step, and gradients holds
 * the gradients used for the update, keyed by parameter name, when the
 * model computes gradients.
 */
export interface TrainStepResult<Params> {
  state: ModelState<Params>;
  loss: number;
  previousLoss: number;
  gradients?: Record<string, number>;
}

/**
 * The interface every model module must implement.
 *
 * - createInitialState returns the starting parameters, step 0, and an
 *   empty loss history.
 * - trainStep returns a new state, never mutating the state it was given.
 *   Models with no training phase, such as KNN, return the same parameters
 *   with the current loss.
 * - predict returns one prediction for one input.
 * - loss returns the mean loss of the state on the given dataset, computed
 *   from the same predictions predict returns, so the chart, the formula,
 *   and the loss value can never disagree.
 */
export interface ModelModule<Params, Input = number[], Output = number> {
  id: ModelId;
  createInitialState: (
    initialParameters?: Partial<Params>,
  ) => ModelState<Params>;
  trainStep: (
    state: ModelState<Params>,
    dataset: Dataset,
    options?: TrainStepOptions,
  ) => TrainStepResult<Params>;
  predict: (state: ModelState<Params>, input: Input) => Output;
  loss: (state: ModelState<Params>, dataset: Dataset) => number;
}
