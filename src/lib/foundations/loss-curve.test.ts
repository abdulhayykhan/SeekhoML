import { describe, expect, it } from "vitest";

import { runChallengeCheck } from "../challenges/challenge-checks";
import {
  CURVE_IDS,
  LOSS_CURVE_CHALLENGE,
  LOSS_CURVE_QUIZ,
  MAX_EPOCH,
  bestValidation,
  challengeValue,
  curvePoint,
  curveSeries,
  curveSummary,
  diagnose,
  percentChange,
} from "./loss-curve";

/**
 * Expected values worked out independently from the formulas.
 * Epochs run 0 to 10. Falling: train 0.10 + 1.90 x 0.70^e and
 * validation 0.12 + 1.88 x 0.72^e, so both start at 2 and epoch 10
 * is train 0.1537 and validation 0.1904. Plateau: train
 * 1.18 + 0.02 x 0.90^e and validation 1.20 + 0.02 x 0.90^e, so
 * train moves only from 1.20 to 1.1870, a fall of about 1.09
 * percent. Diverging: train 0.50 x 1.35^e and validation
 * 0.55 x 1.35^e, so train reaches 10.0533 at epoch 10, a rise of
 * about 1910.66 percent. Overfitting: train 0.08 + 1.92 x 0.75^e
 * falls from 2 to 0.1881, while validation 0.50 + 0.06 x (e - 5)^2
 * is 2 at epoch 0, lowest at epoch 5 with 0.50, and back to 2 at
 * epoch 10, a rise of 1.50 or 300 percent from its minimum.
 */
describe("loss curve maths", () => {
  it("has four curves over epochs 0 to 10", () => {
    expect(CURVE_IDS).toEqual([
      "falling",
      "plateau",
      "diverging",
      "overfitting",
    ]);
    expect(MAX_EPOCH).toBe(10);
    for (const id of CURVE_IDS) {
      expect(curveSeries(id).map((point) => point.epoch)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
      ]);
    }
  });

  it("falling well: exact values and both losses fall every epoch", () => {
    expect(curvePoint("falling", 0).trainLoss).toBeCloseTo(2, 10);
    expect(curvePoint("falling", 0).validationLoss).toBeCloseTo(2, 10);
    expect(curvePoint("falling", 1).trainLoss).toBeCloseTo(1.43, 10);
    expect(curvePoint("falling", 1).validationLoss).toBeCloseTo(1.4736, 10);
    expect(curvePoint("falling", 5).trainLoss).toBeCloseTo(0.419333, 10);
    expect(curvePoint("falling", 10).trainLoss).toBeCloseTo(
      0.1536702973,
      10,
    );
    expect(curvePoint("falling", 10).validationLoss).toBeCloseTo(
      0.1903854374,
      10,
    );
    const series = curveSeries("falling");
    for (let index = 1; index < series.length; index += 1) {
      expect(series[index].trainLoss).toBeLessThan(series[index - 1].trainLoss);
      expect(series[index].validationLoss).toBeLessThan(
        series[index - 1].validationLoss,
      );
      expect(series[index].trainChange).toBeCloseTo(
        series[index].trainLoss - series[index - 1].trainLoss,
        12,
      );
    }
    expect(series[0].trainChange).toBeNull();
    expect(series[0].validationChange).toBeNull();
    const summary = curveSummary("falling");
    expect(summary.trainPercentChange).toBeCloseTo(-92.31648513, 8);
    expect(summary.validationPercentChange).toBeCloseTo(-90.48072813, 8);
    expect(summary.bestValidationEpoch).toBe(10);
  });

  it("plateau: exact values and only a tiny fall in 10 epochs", () => {
    expect(curvePoint("plateau", 0).trainLoss).toBeCloseTo(1.2, 10);
    expect(curvePoint("plateau", 0).validationLoss).toBeCloseTo(1.22, 10);
    expect(curvePoint("plateau", 1).trainLoss).toBeCloseTo(1.198, 10);
    expect(curvePoint("plateau", 5).trainLoss).toBeCloseTo(1.1918098, 10);
    expect(curvePoint("plateau", 10).trainLoss).toBeCloseTo(
      1.1869735688,
      10,
    );
    expect(curvePoint("plateau", 10).validationLoss).toBeCloseTo(
      1.2069735688,
      10,
    );
    const series = curveSeries("plateau");
    for (let index = 1; index < series.length; index += 1) {
      expect(series[index].trainLoss).toBeLessThan(series[index - 1].trainLoss);
      // No single epoch moves either loss by even 0.01.
      expect(Math.abs(series[index].trainChange ?? 0)).toBeLessThan(0.01);
      expect(Math.abs(series[index].validationChange ?? 0)).toBeLessThan(0.01);
    }
    const summary = curveSummary("plateau");
    expect(summary.trainChangeTotal).toBeCloseTo(-0.0130264312, 10);
    expect(summary.trainPercentChange).toBeCloseTo(-1.08553593, 8);
    expect(summary.validationPercentChange).toBeCloseTo(-1.06774026, 8);
  });

  it("diverging: exact values and both losses rise every epoch", () => {
    expect(curvePoint("diverging", 0).trainLoss).toBeCloseTo(0.5, 10);
    expect(curvePoint("diverging", 0).validationLoss).toBeCloseTo(0.55, 10);
    expect(curvePoint("diverging", 1).trainLoss).toBeCloseTo(0.675, 10);
    expect(curvePoint("diverging", 5).trainLoss).toBeCloseTo(
      2.2420167188,
      10,
    );
    expect(curvePoint("diverging", 10).trainLoss).toBeCloseTo(
      10.0532779343,
      10,
    );
    expect(curvePoint("diverging", 10).validationLoss).toBeCloseTo(
      11.0586057277,
      10,
    );
    const series = curveSeries("diverging");
    for (let index = 1; index < series.length; index += 1) {
      expect(series[index].trainLoss).toBeGreaterThan(
        series[index - 1].trainLoss,
      );
      expect(series[index].validationLoss).toBeGreaterThan(
        series[index - 1].validationLoss,
      );
      // Each epoch multiplies the loss by exactly 1.35.
      expect(series[index].trainLoss / series[index - 1].trainLoss).toBeCloseTo(
        1.35,
        12,
      );
    }
    const summary = curveSummary("diverging");
    expect(summary.trainPercentChange).toBeCloseTo(1910.65558686, 8);
    expect(summary.bestValidationEpoch).toBe(0);
    expect(summary.bestValidationLoss).toBeCloseTo(0.55, 10);
  });

  it("overfitting: train falls while validation bottoms at epoch 5 then rises", () => {
    expect(curvePoint("overfitting", 0).trainLoss).toBeCloseTo(2, 10);
    expect(curvePoint("overfitting", 0).validationLoss).toBeCloseTo(2, 10);
    expect(curvePoint("overfitting", 1).trainLoss).toBeCloseTo(1.52, 10);
    expect(curvePoint("overfitting", 1).validationLoss).toBeCloseTo(1.46, 10);
    expect(curvePoint("overfitting", 5).trainLoss).toBeCloseTo(0.535625, 10);
    expect(curvePoint("overfitting", 5).validationLoss).toBeCloseTo(0.5, 10);
    expect(curvePoint("overfitting", 9).validationLoss).toBeCloseTo(1.46, 10);
    expect(curvePoint("overfitting", 10).trainLoss).toBeCloseTo(
      0.1881219482,
      10,
    );
    expect(curvePoint("overfitting", 10).validationLoss).toBeCloseTo(2, 10);
    expect(curvePoint("overfitting", 10).gap).toBeCloseTo(1.8118780518, 10);
    const series = curveSeries("overfitting");
    for (let index = 1; index < series.length; index += 1) {
      expect(series[index].trainLoss).toBeLessThan(series[index - 1].trainLoss);
    }
    for (let epoch = 1; epoch <= 5; epoch += 1) {
      expect(series[epoch].validationLoss).toBeLessThan(
        series[epoch - 1].validationLoss,
      );
    }
    for (let epoch = 6; epoch <= 10; epoch += 1) {
      expect(series[epoch].validationLoss).toBeGreaterThan(
        series[epoch - 1].validationLoss,
      );
    }
    expect(bestValidation("overfitting")).toEqual({ epoch: 5, loss: 0.5 });
    const summary = curveSummary("overfitting");
    expect(summary.trainPercentChange).toBeCloseTo(-90.59390259, 8);
    expect(summary.validationRiseFromBest).toBeCloseTo(1.5, 10);
    expect(summary.validationRiseFromBestPercent).toBeCloseTo(300, 10);
    // The change into epoch 6 is the first validation rise: 0.56 - 0.50.
    expect(curvePoint("overfitting", 6).validationChange).toBeCloseTo(0.06, 10);
    expect(curvePoint("overfitting", 10).validationChange).toBeCloseTo(0.54, 10);
    expect(curvePoint("overfitting", 10).trainChange).toBeCloseTo(
      -0.0360406494,
      10,
    );
  });

  it("percent change and epoch clamping are exact", () => {
    expect(percentChange(2, 0.5)).toBe(-75);
    expect(percentChange(0.5, 2)).toBe(300);
    expect(curvePoint("falling", -3).epoch).toBe(0);
    expect(curvePoint("falling", 99).epoch).toBe(10);
    expect(curvePoint("falling", 4.6).epoch).toBe(5);
  });

  it("diagnosis names the shape and what to change next", () => {
    expect(diagnose("falling", 10).headline).toMatch(/falling well/i);
    expect(diagnose("falling", 10).nextAction).toMatch(/keep/i);
    expect(diagnose("plateau", 10).headline).toMatch(/flat|plateau/i);
    expect(diagnose("plateau", 10).nextAction).toMatch(/learning rate/i);
    expect(diagnose("diverging", 10).headline).toMatch(/rising|diverging/i);
    expect(diagnose("diverging", 10).nextAction).toMatch(
      /lower the learning rate/i,
    );
    expect(diagnose("overfitting", 3).headline).toMatch(/still improving/i);
    expect(diagnose("overfitting", 5).headline).toMatch(/lowest validation/i);
    expect(diagnose("overfitting", 5).nextAction).toMatch(/stop/i);
    expect(diagnose("overfitting", 10).headline).toMatch(/overfitting/i);
    expect(diagnose("overfitting", 10).nextAction).toMatch(/stop.*epoch 5/i);
  });

  it("quiz has 4 questions with valid answers", () => {
    expect(LOSS_CURVE_QUIZ).toHaveLength(4);
    for (const question of LOSS_CURVE_QUIZ) {
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThan(question.options.length);
      expect(question.explanation.length).toBeGreaterThan(0);
    }
  });

  it("challenge passes only at epoch 5 on the overfitting curve", () => {
    expect(LOSS_CURVE_CHALLENGE.target).toBe(5);
    expect(challengeValue("overfitting", 5)).toBe(5);
    expect(challengeValue("overfitting", 4)).toBe(4);
    expect(challengeValue("falling", 5)).toBe(-1);
    const check = (curve: Parameters<typeof challengeValue>[0], epoch: number) =>
      runChallengeCheck(LOSS_CURVE_CHALLENGE, {
        loss: curvePoint(curve, epoch).validationLoss,
        value: challengeValue(curve, epoch),
        stepCount: epoch,
      }).passed;
    expect(check("overfitting", 5)).toBe(true);
    expect(check("overfitting", 4)).toBe(false);
    expect(check("overfitting", 6)).toBe(false);
    expect(check("overfitting", 10)).toBe(false);
    expect(check("falling", 5)).toBe(false);
    expect(check("plateau", 5)).toBe(false);
    expect(check("diverging", 5)).toBe(false);
  });
});
