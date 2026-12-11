/**
 * How to Read a Loss Curve mini-lab maths and content, Phase 3
 * Foundations.
 *
 * Four curve shapes over epochs 0 to 10, each generated from an
 * explicit formula, never drawn by hand:
 *
 * Falling well: train 0.10 + 1.90 x 0.70^e and validation
 * 0.12 + 1.88 x 0.72^e. Both start at 2 and fall every epoch, to
 * train 0.1537 and validation 0.1904 at epoch 10. Train falls by
 * about 92.32 percent.
 *
 * Flat or plateau: train 1.18 + 0.02 x 0.90^e and validation
 * 1.20 + 0.02 x 0.90^e. Train moves only from 1.20 to 1.1870 in
 * 10 epochs, a fall of about 1.09 percent, and no single epoch
 * moves either loss by even 0.01.
 *
 * Rising or diverging: train 0.50 x 1.35^e and validation
 * 0.55 x 1.35^e. Each epoch multiplies the loss by exactly 1.35,
 * so train reaches 10.0533 at epoch 10, a rise of about 1910.66
 * percent.
 *
 * Train falling, validation rising (overfitting signal): train
 * 0.08 + 1.92 x 0.75^e falls every epoch, from 2 to 0.1881, while
 * validation 0.50 + 0.06 x (e - 5)^2 falls from 2 to its lowest
 * value 0.50 at epoch 5, then rises back to 2 at epoch 10. That
 * is a rise of 1.50, or 300 percent, from the minimum, while
 * train keeps falling. The right move is to stop near epoch 5.
 */

import type { Challenge, QuizQuestion } from "../content/model-content";

export type CurveId = "falling" | "plateau" | "diverging" | "overfitting";

export const CURVE_IDS: readonly CurveId[] = [
  "falling",
  "plateau",
  "diverging",
  "overfitting",
];

export const MAX_EPOCH = 10;

export interface CurveInfo {
  id: CurveId;
  title: string;
  /** Plain formula for the train loss, with e for the epoch. */
  trainFormula: string;
  /** Plain formula for the validation loss, with e for the epoch. */
  validationFormula: string;
  /** One line visual reading of the shape. */
  reading: string;
}

export const CURVES: readonly CurveInfo[] = [
  {
    id: "falling",
    title: "Falling well",
    trainFormula: "0.10 + 1.90 x 0.70^e",
    validationFormula: "0.12 + 1.88 x 0.72^e",
    reading:
      "Train and validation loss both fall every epoch and stay close. The model is learning a pattern that also works on new data.",
  },
  {
    id: "plateau",
    title: "Flat or plateau",
    trainFormula: "1.18 + 0.02 x 0.90^e",
    validationFormula: "1.20 + 0.02 x 0.90^e",
    reading:
      "Both losses barely move. In 10 epochs train loss falls by only about 1.09 percent, so almost no learning is happening.",
  },
  {
    id: "diverging",
    title: "Rising or diverging",
    trainFormula: "0.50 x 1.35^e",
    validationFormula: "0.55 x 1.35^e",
    reading:
      "Both losses rise every epoch, each one multiplied by 1.35. Training is making the model worse, not better.",
  },
  {
    id: "overfitting",
    title: "Train falling, validation rising",
    trainFormula: "0.08 + 1.92 x 0.75^e",
    validationFormula: "0.50 + 0.06 x (e - 5)^2",
    reading:
      "Train loss keeps falling, but validation loss bottoms out at epoch 5 and then rises. That gap opening up is the overfitting signal.",
  },
];

export function curveInfo(id: CurveId): CurveInfo {
  return CURVES.find((curve) => curve.id === id) ?? CURVES[0];
}

function trainLossAt(id: CurveId, epoch: number): number {
  switch (id) {
    case "falling":
      return 0.1 + 1.9 * 0.7 ** epoch;
    case "plateau":
      return 1.18 + 0.02 * 0.9 ** epoch;
    case "diverging":
      return 0.5 * 1.35 ** epoch;
    case "overfitting":
      return 0.08 + 1.92 * 0.75 ** epoch;
  }
}

function validationLossAt(id: CurveId, epoch: number): number {
  switch (id) {
    case "falling":
      return 0.12 + 1.88 * 0.72 ** epoch;
    case "plateau":
      return 1.2 + 0.02 * 0.9 ** epoch;
    case "diverging":
      return 0.55 * 1.35 ** epoch;
    case "overfitting":
      return 0.5 + 0.06 * (epoch - 5) ** 2;
  }
}

/** Nearest whole epoch inside 0 to 10, so any input lands on a checked point. */
export function snapEpoch(epoch: number): number {
  return Math.min(MAX_EPOCH, Math.max(0, Math.round(epoch)));
}

export interface CurvePoint {
  epoch: number;
  trainLoss: number;
  validationLoss: number;
  /** Train loss minus the previous epoch, null at epoch 0. */
  trainChange: number | null;
  /** Validation loss minus the previous epoch, null at epoch 0. */
  validationChange: number | null;
  /** Validation loss minus train loss. */
  gap: number;
}

export function curvePoint(id: CurveId, epochInput: number): CurvePoint {
  const epoch = snapEpoch(epochInput);
  const trainLoss = trainLossAt(id, epoch);
  const validationLoss = validationLossAt(id, epoch);
  return {
    epoch,
    trainLoss,
    validationLoss,
    trainChange:
      epoch === 0 ? null : trainLoss - trainLossAt(id, epoch - 1),
    validationChange:
      epoch === 0
        ? null
        : validationLoss - validationLossAt(id, epoch - 1),
    gap: validationLoss - trainLoss,
  };
}

export function curveSeries(id: CurveId): CurvePoint[] {
  return Array.from({ length: MAX_EPOCH + 1 }, (_, epoch) =>
    curvePoint(id, epoch),
  );
}

/** Percentage change from one value to another, signed. */
export function percentChange(from: number, to: number): number {
  return ((to - from) / from) * 100;
}

/** Epoch with the lowest validation loss, and that loss. */
export function bestValidation(id: CurveId): { epoch: number; loss: number } {
  return curveSeries(id).reduce((best, point) =>
    point.validationLoss < best.loss
      ? { epoch: point.epoch, loss: point.validationLoss }
      : best,
  { epoch: 0, loss: validationLossAt(id, 0) });
}

export interface CurveSummary {
  id: CurveId;
  startTrainLoss: number;
  endTrainLoss: number;
  startValidationLoss: number;
  endValidationLoss: number;
  trainChangeTotal: number;
  trainPercentChange: number;
  validationPercentChange: number;
  bestValidationEpoch: number;
  bestValidationLoss: number;
  /** End validation loss minus the lowest validation loss. */
  validationRiseFromBest: number;
  validationRiseFromBestPercent: number;
}

export function curveSummary(id: CurveId): CurveSummary {
  const start = curvePoint(id, 0);
  const end = curvePoint(id, MAX_EPOCH);
  const best = bestValidation(id);
  return {
    id,
    startTrainLoss: start.trainLoss,
    endTrainLoss: end.trainLoss,
    startValidationLoss: start.validationLoss,
    endValidationLoss: end.validationLoss,
    trainChangeTotal: end.trainLoss - start.trainLoss,
    trainPercentChange: percentChange(start.trainLoss, end.trainLoss),
    validationPercentChange: percentChange(
      start.validationLoss,
      end.validationLoss,
    ),
    bestValidationEpoch: best.epoch,
    bestValidationLoss: best.loss,
    validationRiseFromBest: end.validationLoss - best.loss,
    validationRiseFromBestPercent: percentChange(
      best.loss,
      end.validationLoss,
    ),
  };
}

export interface Diagnosis {
  headline: string;
  explanation: string;
  nextAction: string;
}

/**
 * Plain English diagnosis for one curve at one epoch, with what to
 * change next. The overfitting curve changes its diagnosis at the
 * validation minimum: still improving before epoch 5, lowest
 * validation loss at epoch 5, overfitting signal after it.
 */
export function diagnose(id: CurveId, epochInput: number): Diagnosis {
  const epoch = snapEpoch(epochInput);
  switch (id) {
    case "falling":
      return {
        headline: "Falling well: train and validation both going down",
        explanation:
          "Both losses fall every epoch and stay close, from 2.0000 at epoch 0 towards train 0.1537 and validation 0.1904 at epoch 10. The model is learning something real.",
        nextAction:
          "Keep training while validation loss still falls, and stop when it flattens out.",
      };
    case "plateau":
      return {
        headline: "Flat or plateau: almost no learning",
        explanation:
          "Train loss moves only from 1.2000 to 1.1870 in 10 epochs, about 1.09 percent. Steps this small mean the model is barely changing, or it is stuck.",
        nextAction:
          "Raise the learning rate, check the data and labels, and try a model that can fit the pattern better.",
      };
    case "diverging":
      return {
        headline: "Rising or diverging: training is making it worse",
        explanation:
          "Each epoch multiplies the loss by 1.35, so train loss climbs from 0.5000 to 10.0533 by epoch 10. The steps are overshooting so badly that the model runs away.",
        nextAction:
          "Lower the learning rate, often by a lot, then restart training from the beginning.",
      };
    case "overfitting":
      if (epoch < 5) {
        return {
          headline: "Still improving: both losses falling so far",
          explanation:
            "Train and validation loss are both falling, so training is still helping on new data. Validation loss reaches its lowest value, 0.5000, at epoch 5.",
          nextAction:
            "Keep going for now, but watch validation loss each epoch and be ready to stop.",
        };
      }
      if (epoch === 5) {
        return {
          headline: "Lowest validation loss: this is the stopping point",
          explanation:
            "At epoch 5 validation loss is 0.5000, the lowest of all 11 epochs, while train loss is 0.5356. After this epoch validation loss only rises.",
          nextAction:
            "Stop here and keep the epoch 5 model. More epochs only memorise the training data.",
        };
      }
      return {
        headline: "Overfitting signal: validation rising while train falls",
        explanation:
          "Train loss keeps falling, to 0.1881. But validation loss rises from 0.5000 at epoch 5 to 2.0000 at epoch 10. That is a rise of 300 percent. The model is memorising training data and getting worse on new data.",
        nextAction:
          "Stop training and go back to epoch 5, then try more data, a simpler model, or regularisation.",
      };
  }
}

/**
 * Value the challenge checker reads. Only the epoch chosen on the
 * overfitting curve counts, so epoch 5 on another curve cannot
 * pass the lowest validation loss challenge.
 */
export function challengeValue(id: CurveId, epochInput: number): number {
  return id === "overfitting" ? snapEpoch(epochInput) : -1;
}

export const LOSS_CURVE_QUIZ: QuizQuestion[] = [
  {
    id: "falling-well",
    topic: "Healthy curve",
    question:
      "Train loss falls from 2.0000 to 0.1537 and validation loss falls from 2.0000 to 0.1904 over 10 epochs, staying close together. What does this curve tell you?",
    options: [
      "The model is overfitting the training data",
      "Training is working: the model is learning a pattern that also helps on new data",
      "The learning rate is far too high",
      "Nothing is being learned",
    ],
    correctOptionIndex: 1,
    explanation:
      "Both losses fall every epoch and the gap stays small, so what the model learns on training data carries over to validation data. Keep training while validation loss still falls.",
    optionFeedback: [
      "Overfitting needs validation loss rising while train loss falls. Here validation falls to 0.1904 alongside train loss, so the model is generalising.",
      "Right: both losses fall together and stay close, 0.1537 train and 0.1904 validation, so the learned pattern carries to new data.",
      "A learning rate far too high makes loss rise or bounce, not fall smoothly for 10 epochs. This curve is healthy training.",
      "Plenty is being learned: train loss drops from 2.0000 to 0.1537 and validation follows it down. A flat curve would mean nothing learned.",
    ],
  },
  {
    id: "plateau",
    topic: "Plateau",
    question:
      "Train loss moves from 1.2000 to only 1.1870 in 10 epochs, a fall of about 1.09 percent, and validation loss is just as flat. What should you try first?",
    options: [
      "Stop, because the model has finished learning",
      "Lower the learning rate so the steps get even smaller",
      "Raise the learning rate and check the data, because almost no learning is happening",
      "Train for 1000 more epochs at the same settings",
    ],
    correctOptionIndex: 2,
    explanation:
      "A flat curve means the model is barely changing. Steps that tiny mean something is stuck. The learning rate may be too small, or the data may hold no pattern. Raise the learning rate and check the data first.",
    optionFeedback: [
      "A finished model would sit at a low loss, not stuck near 1.1870. Barely moving from 1.2000 means learning is failing, not complete.",
      "Lowering the rate shrinks steps that are already too small to matter. The fix runs the other way: raise the learning rate.",
      "Right: a fall of about 1.09 percent in 10 epochs means almost no learning, so raise the learning rate and check the data first.",
      "More epochs at a rate this small just extends the flat line. Fix the step size and check the data before spending 1000 epochs.",
    ],
  },
  {
    id: "diverging",
    topic: "Diverging",
    question:
      "Train loss is multiplied by 1.35 every epoch, climbing from 0.5000 to 10.0533 by epoch 10, and validation loss climbs with it. What is wrong and what fixes it?",
    options: [
      "Overfitting, fixed by stopping at the validation minimum",
      "Underfitting, fixed by a bigger model",
      "The curve is healthy, because a rising loss means more learning",
      "Training is diverging, most likely a learning rate that is too high, so lower it and restart",
    ],
    correctOptionIndex: 3,
    explanation:
      "A loss that rises every epoch means each update overshoots and makes the model worse. The usual cause is a learning rate that is too high. Lower it, often by a lot, and restart.",
    optionFeedback: [
      "Overfitting splits the curves, train down and validation up. Here both climb together, multiplied by 1.35 each epoch, which is divergence.",
      "Underfitting leaves loss high and flat, not exploding from 0.5000 to 10.0533. A bigger model does not fix steps that overshoot.",
      "Rising loss means each update makes the model worse, the opposite of learning. Healthy training brings loss down.",
      "Right: loss multiplied by 1.35 every epoch means updates overshoot and diverge, usually from a learning rate that is too high. Lower it and restart.",
    ],
  },
  {
    id: "overfitting-signal",
    topic: "Overfitting signal",
    question:
      "Train loss falls every epoch, to 0.1881 at epoch 10. Validation loss falls to 0.5000 at epoch 5, then rises back to 2.0000. Which epoch model should you keep, and why?",
    options: [
      "Epoch 10, because train loss is lowest there",
      "Epoch 5, because validation loss is lowest there and later epochs only memorise training data",
      "Epoch 0, because both losses start equal there",
      "It does not matter, because train loss is the score that counts",
    ],
    correctOptionIndex: 1,
    explanation:
      "Validation loss measures new data, so its minimum at epoch 5, 0.5000, is the best model. After that, train loss keeps falling while validation loss rises by 300 percent to 2.0000: the classic overfitting signal. Stop at epoch 5.",
    optionFeedback: [
      "Epoch 10 has the lowest train loss but validation loss back at 2.0000. Picking by train loss keeps the most memorised model.",
      "Right: validation loss bottoms at 0.5000 at epoch 5, and after that the model only memorises training data, so keep the epoch 5 model.",
      "Epoch 0 is the untrained start, where both losses are at their worst. Equal losses there mean no learning yet, not a good model.",
      "Train loss is the score that flatters memorisation. Validation loss measures new data, and it is lowest at epoch 5.",
    ],
  },
];

export const LOSS_CURVE_CHALLENGE: Challenge = {
  id: "choose-epoch-with-lowest-validation-loss",
  title: "Choose the epoch with the lowest validation loss",
  description:
    "In the Khelo step, choose the Train falling, validation rising curve and scrub the Epoch slider to the epoch where validation loss is lowest. Checked values: the curve and epoch only. Then check here.",
  target: 5,
  targetLabel: "the epoch with the lowest validation loss on that curve",
  solutionTargetLabel: "epoch exactly 5 on the overfitting curve (validation loss 0.5000, the lowest)",
  maxSteps: 10,
  check: "checkValueEqualsTarget",
  hint: "Scrub the Epoch slider on the Train falling, validation rising curve and watch validation loss. Find where it stops falling and starts rising.",
};

/** Samjho sentences, each at most 20 words, audit group 5. */
export const LOSS_CURVE_SAMJHO_SENTENCES: readonly string[] = [
  "One epoch is one full pass through the training data.",
  "Loss is an average error, and lower is better.",
  "Its direction over epochs tells you what to do next.",
  "Train loss can fall just by memorising.",
  "Validation loss uses held out data.",
  "Held out data is data the model never trained on.",
  "So validation loss is the honest check.",
  "The change from the previous epoch shows direction now.",
  "Negative is falling, and positive is rising.",
  "At epoch 0 there is no previous epoch yet.",
  "A growing gap between losses is the overfitting signal.",
];
