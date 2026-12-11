"use client";

/**
 * TrainMechanics, Phase 2 Step 2.5.
 *
 * The step-by-step view of one gradient descent step, in the order the
 * learner follows it: forward pass, loss calculation, gradients, then
 * the parameter update. Every number comes from the model module
 * through computeTrainMechanics, so nothing here is hand typed. When
 * the mechanics describe a step that just ran, the parameter update
 * stage is highlighted and marked Just ran, because it is the stage
 * that changed m and c. When no step has run yet, the same stages show
 * what the next step will do, with no highlight.
 */

import { formatNumber } from "@/lib/lab/format-number";
import type { TrainMechanics as TrainMechanicsData } from "@/lib/lab/train";

export interface TrainMechanicsProps {
  mechanics: TrainMechanicsData;
  completed: boolean;
  /**
   * Which model the mechanics describe. "linear" is the default and
   * keeps the m, c, and MSE wording. "logistic" renders the same
   * stages with w, b, probabilities, and log loss, from the same
   * mechanics fields: the slope field holds w, the intercept field
   * holds b, each row prediction is a probability, and each row
   * squared error is that point log loss term.
   */
  variant?: "linear" | "logistic";
}

function stageClass(highlighted: boolean): string {
  return highlighted
    ? "rounded-lg border-2 border-[#fbbf24] bg-[#fbbf24]/10 px-4 py-3"
    : "rounded-lg border border-border bg-surface px-4 py-3";
}

export function TrainMechanics({
  mechanics,
  completed,
  variant = "linear",
}: TrainMechanicsProps) {
  const logistic = variant === "logistic";
  const firstParam = logistic ? "w" : "m";
  const secondParam = logistic ? "b" : "c";
  const lossName = logistic ? "Log loss" : "MSE";
  return (
    <div>
      <h3 className="text-lg font-semibold">
        {completed
          ? `Step ${mechanics.step}: what just happened`
          : "What the next step will do"}
      </h3>
      <ol
        className="mt-3 space-y-4"
        aria-label={
          completed
            ? `Training mechanics for step ${mechanics.step}`
            : "Training mechanics for the next step"
        }
      >
        <li data-testid="train-stage-forward" className={stageClass(false)}>
          <p className="font-medium text-foreground">1. Forward pass</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            {logistic
              ? `Probabilities from the boundary before the step, w = ${mechanics.beforeSlope.toFixed(2)}, b = ${mechanics.beforeIntercept.toFixed(2)}.`
              : `Predictions from the line before the step, m = ${mechanics.beforeSlope.toFixed(2)}, c = ${mechanics.beforeIntercept.toFixed(2)}.`}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th scope="col" className="px-2 py-1 font-medium">
                    x
                  </th>
                  <th scope="col" className="px-2 py-1 font-medium">
                    y
                  </th>
                  <th scope="col" className="px-2 py-1 font-medium">
                    {logistic ? "Probability" : "Prediction"}
                  </th>
                  <th scope="col" className="px-2 py-1 font-medium">
                    Error
                  </th>
                </tr>
              </thead>
              <tbody>
                {mechanics.rows.map((row, index) => (
                  <tr
                    key={index}
                    className="border-b border-border font-mono text-foreground"
                  >
                    <td className="px-2 py-1">{row.x.toFixed(2)}</td>
                    <td className="px-2 py-1">{row.y.toFixed(2)}</td>
                    <td className="px-2 py-1">
                      {row.prediction.toFixed(2)}
                    </td>
                    <td className="px-2 py-1">{row.error.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </li>
        <li data-testid="train-stage-loss" className={stageClass(false)}>
          <p className="font-medium text-foreground">2. Loss</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            {logistic
              ? `Log loss terms add up to ${mechanics.squaredErrorTotal.toFixed(2)}. The mean over ${mechanics.rows.length} points is the log loss before the step: ${mechanics.lossBefore.toFixed(2)}.`
              : `Squared errors add up to ${mechanics.squaredErrorTotal.toFixed(2)}. The mean over ${mechanics.rows.length} points is the MSE before the step: ${mechanics.lossBefore.toFixed(2)}.`}
          </p>
        </li>
        <li data-testid="train-stage-gradients" className={stageClass(false)}>
          <p className="font-medium text-foreground">3. Gradients</p>
          <p className="mt-1 font-mono text-sm text-foreground">
            {`Gradient for ${firstParam}: ${mechanics.gradientSlope.toFixed(2)}`}
          </p>
          <p className="mt-1 font-mono text-sm text-foreground">
            {`Gradient for ${secondParam}: ${mechanics.gradientIntercept.toFixed(2)}`}
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">
            The gradients point uphill, so the update moves {firstParam} and{" "}
            {secondParam} the other way.
          </p>
        </li>
        <li
          data-testid="train-stage-update"
          className={stageClass(completed)}
        >
          <p className="font-medium text-foreground">
            4. Parameter update
            {completed ? (
              <span className="ml-2 rounded-full bg-[#fbbf24] px-2 py-0.5 text-xs font-semibold text-[#0a0f1e]">
                Just ran
              </span>
            ) : null}
          </p>
          <p className="mt-1 font-mono text-sm text-foreground">
            {`${firstParam} = ${mechanics.beforeSlope.toFixed(4)} - ${formatNumber(mechanics.learningRate)} x (${mechanics.gradientSlope.toFixed(2)}) = ${mechanics.nextSlope.toFixed(4)}`}
          </p>
          <p className="mt-1 font-mono text-sm text-foreground">
            {`${secondParam} = ${mechanics.beforeIntercept.toFixed(4)} - ${formatNumber(mechanics.learningRate)} x (${mechanics.gradientIntercept.toFixed(2)}) = ${mechanics.nextIntercept.toFixed(4)}`}
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">
            {`${lossName} after the step: ${mechanics.lossAfter.toFixed(2)}.`}
          </p>
        </li>
      </ol>
    </div>
  );
}
