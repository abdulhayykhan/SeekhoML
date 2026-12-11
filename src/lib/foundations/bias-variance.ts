/**
 * Bias and Variance mini-lab maths and content, Phase 3 Foundations.
 *
 * One true pattern, f(x) = x / 2, and one fixed test input, x = 0,
 * where the true value is 0. There are 8 possible training sets.
 * Each set has points at x = 1, 2, 3, 4, 5, and each point is the
 * true value plus noise of +2 or -2. The noise patterns are
 * balanced at every x and orthogonal between positions, so the
 * averages below work out exactly, with no simulation.
 *
 * The model predicts at x = 0 by averaging the y values of the k
 * nearest training points. Flexibility 1 averages all 5 points, so
 * it is smooth and simple. Flexibility 5 uses only the nearest
 * point, so it is jumpy and flexible. Flexibility 3 averages the
 * nearest 3.
 *
 * Mean prediction by flexibility is 3/2, 5/4, 1, 3/4, 1/2, because
 * averaging points further from x = 0 pulls the prediction up the
 * rising true line. So bias squared is 9/4, 25/16, 1, 9/16, 1/4:
 * high for the simple choice, low for the flexible choice.
 * Prediction variance is 4/k for k averaged points, so 4/5, 1,
 * 4/3, 2, 4: low for the simple choice, high for the flexible
 * choice, because averaging cancels noise and a single point keeps
 * all of it. A new test observation is 0 plus noise +2 or -2, so
 * irreducible noise is 4 at every flexibility.
 *
 * Expected squared error equals bias squared plus variance plus
 * irreducible noise, exactly: 7.05 at flexibility 1, 6.5625 at
 * flexibility 2, lowest at flexibility 3 with 19/3 (6.3333),
 * 6.5625 at flexibility 4, and 8.25 at flexibility 5. The middle
 * choice wins because it gives up a little bias to cut a lot of
 * variance, without giving up so much bias that the total rises
 * again. Every number is computed from the 8 training sets below,
 * nothing is drawn by hand.
 */

import type { Challenge, QuizQuestion } from "../content/model-content";

export interface BiasVariancePoint {
  x: number;
  y: number;
}

export interface TrainingSet {
  /** Points at x = 1, 2, 3, 4, 5, true value plus noise. */
  points: BiasVariancePoint[];
  /** Noise added at each point, +2 or -2. */
  noise: number[];
}

export const TEST_X = 0;

/** The true pattern every training set is sampled from. */
export function trueValue(x: number): number {
  return x / 2;
}

/** Noise values a point or a new test observation can take. */
export const NOISE_VALUES: readonly number[] = [-2, 2];

/**
 * Irreducible noise: the variance of a new test observation around
 * the true value, ((-2)^2 + 2^2) / 2 = 4. No flexibility choice can
 * remove it.
 */
export const IRREDUCIBLE_NOISE: number =
  NOISE_VALUES.reduce((sum, value) => sum + value ** 2, 0) /
  NOISE_VALUES.length;

const NOISE_PATTERNS: readonly (readonly number[])[] = [
  [2, 2, 2, 2, 2],
  [2, 2, -2, 2, -2],
  [2, -2, 2, -2, 2],
  [2, -2, -2, -2, -2],
  [-2, 2, 2, -2, -2],
  [-2, 2, -2, -2, 2],
  [-2, -2, 2, 2, -2],
  [-2, -2, -2, 2, 2],
];

export const TRAINING_SETS: readonly TrainingSet[] = NOISE_PATTERNS.map(
  (noise) => ({
    noise: [...noise],
    points: noise.map((value, index) => {
      const x = index + 1;
      return { x, y: trueValue(x) + value };
    }),
  }),
);

export const FLEXIBILITY_STOPS: readonly number[] = [1, 2, 3, 4, 5];

export type BiasVarianceZone = "high bias" | "balanced" | "high variance";

export function zoneForFlexibility(flexibility: number): BiasVarianceZone {
  if (flexibility <= 2) {
    return "high bias";
  }
  if (flexibility === 3) {
    return "balanced";
  }
  return "high variance";
}

/** Nearest flexibility stop, so any input lands on a checked choice. */
export function snapFlexibility(flexibility: number): number {
  let best = FLEXIBILITY_STOPS[0];
  for (const stop of FLEXIBILITY_STOPS) {
    if (Math.abs(stop - flexibility) < Math.abs(best - flexibility)) {
      best = stop;
    }
  }
  return best;
}

/**
 * How many nearest points the model averages. Flexibility 1 averages
 * all 5 points, flexibility 5 uses only the nearest point.
 */
export function neighboursForFlexibility(flexibilityInput: number): number {
  return 6 - snapFlexibility(flexibilityInput);
}

/** Prediction at the test input from one training set. */
export function predictForSet(
  setIndex: number,
  flexibilityInput: number,
): number {
  const neighbours = neighboursForFlexibility(flexibilityInput);
  const set = TRAINING_SETS[setIndex];
  const sum = set.points
    .slice(0, neighbours)
    .reduce((total, point) => total + point.y, 0);
  return sum / neighbours;
}

export interface Decomposition {
  flexibility: number;
  /** Nearest points averaged to predict at the test input. */
  neighbours: number;
  /** Prediction from each training set used, in set order. */
  predictions: number[];
  /** Training sets used: 8 for the full decomposition. */
  setCount: number;
  meanPrediction: number;
  /** Mean prediction minus the true value at the test input. */
  bias: number;
  biasSquared: number;
  /** Population variance of the predictions across training sets. */
  variance: number;
  /** Irreducible noise, the same at every flexibility. */
  noise: number;
  /** Bias squared plus variance plus noise. */
  total: number;
  /** Expected squared error, equal to total by the decomposition. */
  expectedSquaredError: number;
  zone: BiasVarianceZone;
}

function decompose(
  flexibilityInput: number,
  setCountInput: number,
): Decomposition {
  const flexibility = snapFlexibility(flexibilityInput);
  const setCount = Math.min(
    TRAINING_SETS.length,
    Math.max(1, Math.round(setCountInput)),
  );
  const predictions = Array.from({ length: setCount }, (_, index) =>
    predictForSet(index, flexibility),
  );
  const meanPrediction =
    predictions.reduce((sum, value) => sum + value, 0) / setCount;
  const bias = meanPrediction - trueValue(TEST_X);
  const biasSquared = bias ** 2;
  const variance =
    predictions.reduce((sum, value) => sum + (value - meanPrediction) ** 2, 0) /
    setCount;
  const total = biasSquared + variance + IRREDUCIBLE_NOISE;
  return {
    flexibility,
    neighbours: neighboursForFlexibility(flexibility),
    predictions,
    setCount,
    meanPrediction,
    bias,
    biasSquared,
    variance,
    noise: IRREDUCIBLE_NOISE,
    total,
    expectedSquaredError: total,
    zone: zoneForFlexibility(flexibility),
  };
}

/** Full decomposition over all 8 training sets. */
export function computeDecomposition(
  flexibilityInput: number,
): Decomposition {
  return decompose(flexibilityInput, TRAINING_SETS.length);
}

/**
 * Running decomposition over the first setCount training sets, for
 * the Train Karo step. The identity total = bias squared + variance
 * + noise holds for every running subset, and at 8 sets it is the
 * full decomposition.
 */
export function runningDecomposition(
  flexibilityInput: number,
  setCount: number,
): Decomposition {
  return decompose(flexibilityInput, setCount);
}

/** The decomposition at every flexibility stop, in order. */
export function decompositionTable(): Decomposition[] {
  return FLEXIBILITY_STOPS.map((flexibility) =>
    computeDecomposition(flexibility),
  );
}

/** The flexibility with the lowest total, computed from the table. */
const DECOMPOSITION_TABLE = decompositionTable();
export const BEST_FLEXIBILITY: number = DECOMPOSITION_TABLE.reduce(
  (best, entry) => (entry.total < best.total ? entry : best),
  DECOMPOSITION_TABLE[0],
).flexibility;

export const BIAS_VARIANCE_QUIZ: QuizQuestion[] = [
  {
    id: "simple-high-bias",
    topic: "Bias",
    question:
      "Flexibility 1 averages all 5 points. Its mean prediction is 1.5 when the true value is 0, so bias squared is 2.25, but variance is only 0.8. Why is bias high and variance low?",
    options: [
      "Averaging far points pulls the prediction up the rising true line, and averaging cancels much of the noise",
      "The training sets are too small to learn from",
      "Noise is larger at flexibility 1 than at other flexibilities",
      "The model memorises each training set",
    ],
    correctOptionIndex: 0,
    explanation:
      "Points at x = 4 and x = 5 sit high on the true line y = x / 2. Including them pulls the mean prediction to 1.5. Averaging 5 noisy points cancels noise, so predictions barely move between training sets: variance 0.8.",
    optionFeedback: [
      "Right: averaging all 5 points pulls in the high points at x = 4 and x = 5. That lifts the mean prediction to 1.5. Averaging also cancels noise, so variance stays low at 0.8.",
      "The training sets are the same size at every flexibility. What changes is how many points get averaged, and averaging all 5 causes the bias.",
      "The noise level is fixed by the data, plus or minus 2, at every flexibility. Averaging 5 points cancels much of it, which lowers variance.",
      "Memorising is the flexibility 5 behaviour, using one point. Flexibility 1 does the opposite, averaging everything and barely moving.",
    ],
  },
  {
    id: "flexible-high-variance",
    topic: "Variance",
    question:
      "Flexibility 5 uses only the nearest point. Its predictions across the 8 training sets are 2.5 four times and -1.5 four times. What does that show?",
    options: [
      "High bias, because the mean prediction is 0.5",
      "Low variance, because there are only two different predictions",
      "High variance: the prediction jumps with the noise in one point, variance 4",
      "Irreducible noise has been removed",
    ],
    correctOptionIndex: 2,
    explanation:
      "One point keeps all of its +2 or -2 noise, so the prediction swings between 2.5 and -1.5 depending on the training set. That spread around the mean 0.5 is variance 4, the highest of any flexibility here.",
    optionFeedback: [
      "The mean prediction 0.5 against a true value of 0 gives modest bias. The headline here is the swing between 2.5 and -1.5, which is variance.",
      "Two values can still mean huge variance when they are far apart: 2.5 and -1.5 sit 4 apart, giving variance 4.",
      "Right: one nearest point keeps all of its plus or minus 2 noise. Predictions jump between 2.5 and -1.5 across training sets. Variance is 4.",
      "Irreducible noise is still fully present; it is what makes the single point jump. Nothing here removes it.",
    ],
  },
  {
    id: "decomposition-noise",
    topic: "Decomposition",
    question:
      "At flexibility 3, bias squared is 1, variance is 1.3333, and irreducible noise is 4. What is the expected squared error, and can a better flexibility remove the 4?",
    options: [
      "2.3333, and yes, flexibility 5 removes the noise",
      "6.3333, and no, the noise in a new observation stays whatever the model does",
      "6.3333, and yes, averaging more points removes it",
      "4, because bias and variance cancel out",
    ],
    correctOptionIndex: 1,
    explanation:
      "Expected squared error is bias squared plus variance plus noise: 1 + 1.3333 + 4 = 6.3333. The 4 comes from noise in the new test observation itself, so no model choice can remove it. It is the floor under every total here.",
    optionFeedback: [
      "2.3333 adds bias squared and variance but drops the noise term. The total is 1 + 1.3333 + 4 = 6.3333, and flexibility 5 cannot remove observation noise.",
      "Right: expected squared error is 1 + 1.3333 + 4 = 6.3333. The 4 is noise in the new observation itself. No flexibility can remove it.",
      "The total 6.3333 is right, but the second half is not: averaging more points changes variance, while noise in a new observation stays at 4.",
      "Bias and variance do not cancel; both are squared or spread terms that add. With noise the total is 1 + 1.3333 + 4 = 6.3333.",
    ],
  },
  {
    id: "middle-wins",
    topic: "Trade-off",
    question:
      "Totals by flexibility: 1 is 7.05, 3 is 6.3333, 5 is 8.25. Flexibility 5 has the lowest bias squared, 0.25. Why is flexibility 3 still the best choice?",
    options: [
      "Bias does not matter, only variance matters",
      "Flexibility 3 has the lowest bias squared and the lowest variance",
      "The total is what counts: flexibility 5 trades a small bias gain for a large variance rise",
      "Middle choices are always best in machine learning",
    ],
    correctOptionIndex: 2,
    explanation:
      "Going from flexibility 3 to 5 cuts bias squared from 1 to 0.25, a gain of 0.75. But it raises variance from 1.3333 to 4, a loss of 2.6667. The total rises from 6.3333 to 8.25, so the balanced choice wins.",
    optionFeedback: [
      "Bias matters and sits inside the total: flexibility 1 loses largely because its bias squared is 2.25. The total of all three terms decides.",
      "Flexibility 3 has neither the lowest bias squared, which is 0.25 at flexibility 5, nor the lowest variance. It wins on the total, 6.3333.",
      "Right: moving to flexibility 5 cuts bias squared by 0.75 but raises variance by 2.6667, so the total climbs from 6.3333 to 8.25.",
      "Middle is not a law; it wins here only because the numbers say so, total 6.3333 against 7.05 and 8.25. A different dataset could favour an end.",
    ],
  },
];

export const BIAS_VARIANCE_CHALLENGE: Challenge = {
  id: "choose-flexibility-with-lowest-total-error",
  title: "Choose the flexibility with the lowest total error",
  description:
    "Use the Flexibility slider in the Khelo step to choose the flexibility with the lowest total expected squared error across the 8 training sets. Checked value: the flexibility only. Then check here.",
  target: 3,
  targetLabel: "the flexibility with the lowest total error",
  solutionTargetLabel:
    "flexibility exactly 3 (average nearest 3, total 6.3333, the lowest)",
  maxSteps: 8,
  check: "checkValueEqualsTarget",
  hint: "Compare the total column in the Khelo step. Look between the high bias and high variance choices for the lowest total.",
};

/** Samjho sentences, each at most 20 words, audit group 5. */
export const BIAS_VARIANCE_SAMJHO_SENTENCES: readonly string[] = [
  "Bias is how far the mean prediction sits from truth.",
  "Too simple means high bias.",
  "Variance is how much predictions jump between training sets.",
  "Too flexible means high variance.",
  "Irreducible noise is noise in the new observation itself.",
  "No model can remove it.",
  "Here E means the average over many training sets.",
  "Sigma squared means the variance of that irreducible noise.",
  "Here y-hat means the predicted y value.",
];
