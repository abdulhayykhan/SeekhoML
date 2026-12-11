/**
 * Overfitting vs Underfitting mini-lab maths and content, Phase 3
 * Foundations.
 *
 * One complexity control: the degree of a polynomial fitted by least
 * squares to 8 train points, then scored on 7 held out test points
 * that sit between the train points. Every number below is computed
 * from those points, nothing is drawn by hand.
 *
 * Train MSE falls at every degree, from 5.6875 at degree 0 to
 * exactly 0 at degree 7, because a degree 7 polynomial has 8
 * coefficients for 8 train points and passes through all of them.
 * Test MSE makes a U: 3.5625 at degree 0, 3.5648 at degree 1,
 * lowest at degree 2 with 0.0179, then rising at every higher
 * degree to 1.1021 at degree 7. Degree 0 and 1 cannot bend, so
 * they underfit. Degree 2 matches the curve shape, so it is the
 * good fit. Degree 3 and above start fitting the noise in the
 * train points, and degree 7 memorises them, so they overfit.
 */

import type { Challenge, QuizQuestion } from "../content/model-content";

export interface FitPoint {
  x: number;
  y: number;
}

export const TRAIN_POINTS: readonly FitPoint[] = [
  { x: 0, y: 8 },
  { x: 1, y: 3 },
  { x: 2, y: 3 },
  { x: 3, y: 1 },
  { x: 4, y: 1 },
  { x: 5, y: 3 },
  { x: 6, y: 4 },
  { x: 7, y: 7 },
];

export const TEST_POINTS: readonly FitPoint[] = [
  { x: 0.5, y: 5.5 },
  { x: 1.5, y: 3 },
  { x: 2.5, y: 1.5 },
  { x: 3.5, y: 1 },
  { x: 4.5, y: 1.5 },
  { x: 5.5, y: 3 },
  { x: 6.5, y: 5.5 },
];

export const DEGREE_STOPS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

export type FitZone = "underfitting" | "good fit" | "overfitting";

export interface FitResult {
  degree: number;
  /** Polynomial coefficients, lowest power first: c0 + c1 x + ... */
  coefficients: number[];
  trainSse: number;
  testSse: number;
  trainMse: number;
  testMse: number;
  zone: FitZone;
}

export function zoneForDegree(degree: number): FitZone {
  if (degree <= 1) {
    return "underfitting";
  }
  if (degree === 2) {
    return "good fit";
  }
  return "overfitting";
}

/** Evaluate a polynomial with coefficients lowest power first. */
export function predictWith(coefficients: readonly number[], x: number): number {
  let result = 0;
  for (let power = coefficients.length - 1; power >= 0; power -= 1) {
    result = result * x + coefficients[power];
  }
  return result;
}

/**
 * Least squares polynomial fit through Householder QR of the
 * Vandermonde matrix. QR keeps the degree 7 fit accurate enough
 * that its train MSE is zero to numerical precision, where solving
 * the normal equations directly would lose digits.
 */
function fitPolynomial(degree: number): number[] {
  const rows = TRAIN_POINTS.length;
  const cols = degree + 1;
  // Working copy of the Vandermonde matrix, one row per train point.
  const a: number[][] = TRAIN_POINTS.map((point) =>
    Array.from({ length: cols }, (_, power) => point.x ** power),
  );
  const b: number[] = TRAIN_POINTS.map((point) => point.y);

  for (let col = 0; col < cols; col += 1) {
    // Householder reflector that zeroes a[col+1..][col].
    let norm = 0;
    for (let row = col; row < rows; row += 1) {
      norm += a[row][col] ** 2;
    }
    norm = Math.sqrt(norm);
    if (norm === 0) {
      continue;
    }
    const sign = a[col][col] >= 0 ? 1 : -1;
    const v: number[] = [];
    for (let row = col; row < rows; row += 1) {
      v.push(a[row][col]);
    }
    v[0] += sign * norm;
    let vNorm = 0;
    for (const value of v) {
      vNorm += value ** 2;
    }
    vNorm = Math.sqrt(vNorm);
    if (vNorm === 0) {
      continue;
    }
    for (let index = 0; index < v.length; index += 1) {
      v[index] /= vNorm;
    }
    // Apply the reflector to the remaining columns and to b.
    for (let target = col; target < cols; target += 1) {
      let dot = 0;
      for (let row = col; row < rows; row += 1) {
        dot += v[row - col] * a[row][target];
      }
      for (let row = col; row < rows; row += 1) {
        a[row][target] -= 2 * dot * v[row - col];
      }
    }
    let dotB = 0;
    for (let row = col; row < rows; row += 1) {
      dotB += v[row - col] * b[row];
    }
    for (let row = col; row < rows; row += 1) {
      b[row] -= 2 * dotB * v[row - col];
    }
  }

  // Back substitution on the upper triangular system.
  const coefficients = new Array<number>(cols).fill(0);
  for (let row = cols - 1; row >= 0; row -= 1) {
    let sum = b[row];
    for (let col = row + 1; col < cols; col += 1) {
      sum -= a[row][col] * coefficients[col];
    }
    coefficients[row] = sum / a[row][row];
  }
  return coefficients;
}

/** Nearest degree stop, so any input lands on a checked fit. */
export function snapDegree(degree: number): number {
  let best = DEGREE_STOPS[0];
  for (const stop of DEGREE_STOPS) {
    if (Math.abs(stop - degree) < Math.abs(best - degree)) {
      best = stop;
    }
  }
  return best;
}

function squaredErrorSum(
  coefficients: readonly number[],
  points: readonly FitPoint[],
): number {
  return points.reduce(
    (sum, point) => sum + (predictWith(coefficients, point.x) - point.y) ** 2,
    0,
  );
}

export function computeFit(degreeInput: number): FitResult {
  const degree = snapDegree(degreeInput);
  const coefficients = fitPolynomial(degree);
  const trainSse = squaredErrorSum(coefficients, TRAIN_POINTS);
  const testSse = squaredErrorSum(coefficients, TEST_POINTS);
  return {
    degree,
    coefficients,
    trainSse,
    testSse,
    trainMse: trainSse / TRAIN_POINTS.length,
    testMse: testSse / TEST_POINTS.length,
    zone: zoneForDegree(degree),
  };
}

/** The fit at every degree stop, in degree order. */
export function fitTable(): FitResult[] {
  return DEGREE_STOPS.map((degree) => computeFit(degree));
}

/** The degree with the lowest test MSE, computed from the table. */
const FIT_TABLE = fitTable();
export const BEST_DEGREE: number = FIT_TABLE.reduce(
  (best, fit) => (fit.testMse < best.testMse ? fit : best),
  FIT_TABLE[0],
).degree;

export const OVERFITTING_QUIZ: QuizQuestion[] = [
  {
    id: "underfit-sign",
    topic: "Underfitting",
    question:
      "A degree 1 line has train MSE 5.6845 and test MSE 3.5648. Both errors are high. What is this called?",
    options: ["Overfitting", "Underfitting", "A good fit", "Memorisation"],
    correctOptionIndex: 1,
    explanation:
      "A straight line cannot bend to follow the curve, so it misses the pattern on train and test data alike. That is underfitting.",
    optionFeedback: [
      "Overfitting shows low train error with high test error. Here both are high, which means the line is too simple: underfitting.",
      "Right: a degree 1 line cannot bend with the curve, so it misses the pattern on train and test data alike. That is underfitting.",
      "A good fit needs low error, and 5.6845 train MSE with 3.5648 test MSE is high on both sides. The model is underfitting.",
      "Memorisation drives train error toward 0, the opposite of this 5.6845. High error everywhere means the model is too simple.",
    ],
  },
  {
    id: "overfit-sign",
    topic: "Overfitting",
    question:
      "A degree 7 curve has train MSE 0.0000 and test MSE 1.1021. What has happened?",
    options: [
      "It learned the true pattern perfectly",
      "The test points are wrong",
      "It memorised the train points, noise included, so new points suffer",
      "It underfits the train data",
    ],
    correctOptionIndex: 2,
    explanation:
      "Eight coefficients for eight train points pass through every one of them, noise included. The curve wiggles between them, so held out points land far from it.",
    optionFeedback: [
      "A perfect pattern would also score well on test points, but test MSE is 1.1021. The curve memorised noise, not the pattern.",
      "The test points are the honest witnesses here. Train MSE 0 with test MSE 1.1021 means the curve fitted noise between train points.",
      "Right: eight coefficients pass through all eight train points, noise included, so the curve wiggles and held-out points land far from it.",
      "Underfitting leaves high train error, but train MSE here is 0.0000. The problem is too much flexibility, not too little.",
    ],
  },
  {
    id: "best-degree",
    topic: "Choosing complexity",
    question:
      "Test MSE by degree: degree 1 is 3.5648, degree 2 is 0.0179, degree 7 is 1.1021. Which degree should you keep?",
    options: ["Degree 1", "Degree 2", "Degree 7", "The one with train MSE 0"],
    correctOptionIndex: 1,
    explanation:
      "Keep the complexity with the lowest error on held out data. Degree 2 has test MSE 0.0179, far below degree 1 and degree 7.",
    optionFeedback: [
      "Degree 1 has the worst test MSE listed, 3.5648. Keeping it means keeping the underfit line over a far better option.",
      "Right: degree 2 has the lowest test MSE, 0.0179, far below degree 1 at 3.5648 and degree 7 at 1.1021.",
      "Degree 7 test MSE is 1.1021, much worse than degree 2 at 0.0179. Its perfect train score is memorisation, not quality.",
      "Train MSE 0 is the overfitting trap: it picks degree 7, whose test MSE is 1.1021. Judge by held-out error and keep degree 2.",
    ],
  },
  {
    id: "train-error-trap",
    topic: "Train error trap",
    question:
      "As degree rises from 0 to 7, train MSE falls at every step. Why does that not mean degree 7 is best?",
    options: [
      "Train MSE is computed wrong at high degree",
      "More coefficients can always fit the train points closer, including their noise",
      "Test MSE always rises with complexity",
      "Degree 7 has too few coefficients",
    ],
    correctOptionIndex: 1,
    explanation:
      "Extra coefficients can only help on the points used for fitting. Past degree 2 they fit noise, so test MSE rises while train MSE keeps falling.",
    optionFeedback: [
      "Train MSE is computed the same way at every degree. It falls because extra coefficients fit the fitting points closer, noise included.",
      "Right: more coefficients can always hug the train points tighter, so train MSE falls. That can happen while the model fits noise and test MSE rises.",
      "Test MSE does not always rise: it falls sharply to degree 2 before rising. That U shape is why degree 2, not degree 7, is best.",
      "Degree 7 has eight coefficients for eight train points, the most of any option here. Too many coefficients, not too few, is the problem.",
    ],
  },
];

export const OVERFITTING_CHALLENGE: Challenge = {
  id: "choose-degree-with-lowest-test-error",
  title: "Choose the degree with the lowest test error",
  description:
    "Use the Polynomial degree slider in the Khelo step to choose the degree with the lowest test MSE on the 7 held out points. Checked value: the polynomial degree only. Then check here.",
  target: 2,
  targetLabel: "the degree with the lowest test MSE",
  solutionTargetLabel: "degree exactly 2 (test MSE 0.0179, the lowest)",
  maxSteps: 7,
  check: "checkValueEqualsTarget",
  hint: "Compare the test MSE column in the Khelo step. Look between the underfitting and overfitting zones for the lowest value.",
};

/** Samjho sentences, each at most 20 words, audit group 5. */
export const OVERFITTING_SAMJHO_SENTENCES: readonly string[] = [
  "Underfitting means train and test error are both high.",
  "The model is too simple.",
  "A good fit has test error at its lowest.",
  "The model matches the pattern.",
  "Overfitting means train error keeps falling.",
  "At the same time, test error rises.",
  "The model memorises noise.",
  "Here y-hat means the predicted y value.",
];
