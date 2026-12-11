"use client";

/**
 * Bias and Variance mini-lab panels, Phase 3 Foundations.
 *
 * The third foundations mini-lab, half the size of a model lab, in
 * the same five steps. Dekho compares flexibility 1, 3, and 5 with
 * prediction dots from 8 training sets and a stacked error bar,
 * Khelo moves the flexibility slider from 1 to 5 with the stacked
 * bar and a full table, Samjho shows the decomposition formula
 * with live numbers, Train Karo steps through the 8 training sets
 * one at a time while the running decomposition settles on the
 * exact total, and Test Karo has a 4 question quiz and one
 * challenge.
 *
 * The maths is computed in src/lib/foundations/bias-variance.ts:
 * true pattern f(x) = x / 2, test input x = 0, 8 training sets of
 * 5 noisy points, and a model that averages the k nearest points.
 * Expected squared error equals bias squared plus variance plus
 * irreducible noise exactly: 7.05 at flexibility 1 (high bias,
 * low variance), lowest at flexibility 3 with 6.3333 (balanced),
 * and 8.25 at flexibility 5 (low bias, high variance). Progress
 * saves under the bias-variance lab id in the shared progress
 * store, beside the model labs.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { chartFitStyle } from "./chart-fit";

import { HistoryStrip } from "./HistoryStrip";
import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Button } from "@/components/ui/Button";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { Slider } from "@/components/ui/Slider";
import type { StepId } from "@/lib/design-tokens";
import { formatHistoryNumber } from "@/lib/lab/history-strip";
import {
  BEST_FLEXIBILITY,
  BIAS_VARIANCE_CHALLENGE,
  BIAS_VARIANCE_SAMJHO_SENTENCES,
  BIAS_VARIANCE_QUIZ,
  TRAINING_SETS,
  computeDecomposition,
  decompositionTable,
  runningDecomposition,
  trueValue,
  type Decomposition,
} from "@/lib/foundations/bias-variance";
import { getLabProgress } from "@/lib/progress/progress";

const LAB_ID = "bias-variance" as const;

const DEKHO_STAGES = [
  {
    flexibility: 1,
    title: "Flexibility 1: too simple",
    text: "Averaging all 5 points is smooth, so predictions barely move between training sets. But far points sit high on the rising true line, so the mean prediction is 1.5 when the true value is 0. Steady, but systematically wrong: high bias, low variance.",
  },
  {
    flexibility: 3,
    title: "Flexibility 3: balanced",
    text: "Averaging the nearest 3 points gives up a little bias and keeps variance in check. The mean prediction is 1, predictions spread moderately, and the total expected squared error is the lowest of the five choices.",
  },
  {
    flexibility: 5,
    title: "Flexibility 5: too flexible",
    text: "Using only the nearest point keeps its full +2 or -2 noise, so predictions jump between 2.5 and -1.5 depending on the training set. The mean prediction 0.5 is closest to the true value, but the spread is huge: low bias, high variance.",
  },
] as const;

function fmt(value: number): string {
  return value.toFixed(4);
}

/** Prediction dots from the 8 training sets, true value, and mean. */
function PredictionDots({ result }: { result: Decomposition }) {
  const width = 560;
  const height = 220;
  const top = 18;
  const bottom = 34;
  const left = 44;
  const right = 16;
  const yMin = -2;
  const yMax = 4;
  const y = (value: number) =>
    top + ((yMax - value) / (yMax - yMin)) * (height - top - bottom);
  const x = (index: number) =>
    left + ((index + 0.5) / result.predictions.length) * (width - left - right);
  return (
    <div className="lab-chart-fit" style={chartFitStyle("32dvh", width, height)}>
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block h-auto w-full max-w-full rounded-lg border border-border bg-surface"
      role="img"
      aria-label={`Predictions at x = 0 from 8 training sets at flexibility ${result.flexibility}, mean prediction ${fmt(result.meanPrediction)}, true value 0`}
    >
      <line
        x1={left}
        y1={y(0)}
        x2={width - right}
        y2={y(0)}
        stroke="#4ade80"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line
        x1={left}
        y1={y(result.meanPrediction)}
        x2={width - right}
        y2={y(result.meanPrediction)}
        stroke="#fbbf24"
        strokeWidth={2}
      />
      {result.predictions.map((prediction, index) => (
        <circle
          key={index}
          cx={x(index)}
          cy={y(prediction)}
          r={7}
          fill="#38bdf8"
          stroke="#0a0f1e"
          strokeWidth={2}
        />
      ))}
      <text x={left} y={y(0) - 6} fontSize={12} fill="#4ade80">
        true value 0
      </text>
      <text
        x={width - right}
        y={y(result.meanPrediction) - 6}
        fontSize={12}
        fill="#fbbf24"
        textAnchor="end"
      >
        {`mean prediction ${result.meanPrediction.toFixed(2)}`}
      </text>
      <text
        x={(left + width - right) / 2}
        y={height - 8}
        fontSize={12}
        fill="#a8b6c8"
        textAnchor="middle"
      >
        one dot per training set, prediction at x = 0
      </text>
    </svg>
      </div>
  );
}

/** Stacked bar of bias squared, variance, and noise, scaled to the worst total. */
function StackedBar({ result, maxTotal }: { result: Decomposition; maxTotal: number }) {
  const segments = [
    { label: "Bias squared", value: result.biasSquared, color: "#fb7185" },
    { label: "Variance", value: result.variance, color: "#38bdf8" },
    { label: "Irreducible noise", value: result.noise, color: "#a8b6c8" },
  ];
  return (
    <div>
      <div
        className="flex h-8 w-full overflow-hidden rounded-lg border-2 border-black"
        role="img"
        aria-label={`Stacked total ${fmt(result.total)}: bias squared ${fmt(result.biasSquared)}, variance ${fmt(result.variance)}, irreducible noise ${fmt(result.noise)}`}
      >
        {segments.map((segment) => (
          <div
            key={segment.label}
            style={{
              width: `${(segment.value / maxTotal) * 100}%`,
              backgroundColor: segment.color,
            }}
          />
        ))}
        <div
          className="bg-surface"
          style={{ width: `${((maxTotal - result.total) / maxTotal) * 100}%` }}
        />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-sm border border-black"
              style={{ backgroundColor: segment.color }}
            />
            {`${segment.label} ${fmt(segment.value)}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BiasVarianceLab({ initialStep }: { initialStep: StepId }) {
  // Progress wiring is shared by all 9 labs: read-modify-write per
  // event, so two tabs cannot erase each other. See
  // use-lab-progress.ts.
  const {
    progress,
    storageFailed,
    handleStepChange,
    handleStepComplete,
    handleQuizComplete,
    handleChallengeComplete,
    handleChallengeGivenUp,
    handleChallengeRetry,
    handleTrainedState,
  } = useLabProgress(LAB_ID);

  const [dekhoStage, setDekhoStage] = useState(1);
  const [flexibility, setFlexibility] = useState(1);
  const result = computeDecomposition(flexibility);
  const dekhoResult = computeDecomposition(DEKHO_STAGES[dekhoStage].flexibility);
  const table = decompositionTable();
  const maxTotal = Math.max(...table.map((entry) => entry.total));

  const [setsSeen, setSetsSeen] = useState(0);
  const setsSeenRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);

  // Audit group 7: the Khelo flexibility persists in the trained
  // state snapshot value field, so a reload restores the value the
  // challenge reads. Old progress has no snapshot and opens at
  // flexibility 1, exactly as before.
  const restoredRef = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshot = getLabProgress(progress, LAB_ID).trainedState;
      if (!snapshot || restoredRef.current) {
        return;
      }
      restoredRef.current = true;
      if (
        snapshot.value !== undefined &&
        Number.isInteger(snapshot.value) &&
        snapshot.value >= 1 &&
        snapshot.value <= 5
      ) {
        setFlexibility(snapshot.value);
      }
      const restoredStep = Math.min(
        TRAINING_SETS.length,
        Math.max(0, snapshot.stepCount),
      );
      setsSeenRef.current = restoredStep;
      setSetsSeen(restoredStep);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(nextFlexibility: number, nextStepCount: number) {
    handleTrainedState({
      loss: computeDecomposition(nextFlexibility).total,
      stepCount: nextStepCount,
      value: nextFlexibility,
    });
  }

  function handleFlexibilityChange(value: number) {
    setFlexibility(value);
    saveSnapshot(value, setsSeenRef.current);
  }

  function resetTrain() {
    setPlaying(false);
    setsSeenRef.current = 0;
    setSetsSeen(0);
  }

  function handleResetTrain() {
    resetTrain();
    saveSnapshot(flexibility, 0);
  }

  function trainOneStep() {
    const next = Math.min(TRAINING_SETS.length, setsSeenRef.current + 1);
    setsSeenRef.current = next;
    setSetsSeen(next);
    saveSnapshot(flexibility, next);
    if (next >= TRAINING_SETS.length) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: see all 8 training sets, so the
  // running values are the exact decomposition.
  function jumpToEnd() {
    setPlaying(false);
    setsSeenRef.current = TRAINING_SETS.length;
    setSetsSeen(TRAINING_SETS.length);
    saveSnapshot(flexibility, TRAINING_SETS.length);
  }

  const running =
    setsSeen > 0 ? runningDecomposition(flexibility, setsSeen) : null;
  const currentSet = setsSeen > 0 ? TRAINING_SETS[setsSeen - 1] : null;
  const runningHistory = Array.from({ length: setsSeen }, (_, index) =>
    runningDecomposition(flexibility, index + 1),
  );
  const runningTotals = runningHistory.map((entry) => entry.total);

  function decompositionCards(current: Decomposition) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Bias squared: ${fmt(current.biasSquared)} (mean prediction ${fmt(current.meanPrediction)}, true value 0)`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Variance: ${fmt(current.variance)} across 8 training sets`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Irreducible noise: ${fmt(current.noise)} at every flexibility`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Total expected squared error: ${fmt(current.total)}${
            current.flexibility === BEST_FLEXIBILITY ? " (lowest)" : ""
          }`}
        </p>
      </div>
    );
  }

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Steady but wrong, or jumpy but centred</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          The true pattern is f(x) = x / 2 and we predict at x = 0,
          where the true value is 0. Eight possible training sets each
          have 5 noisy points at x = 1 to 5. The model averages the
          nearest points: flexibility 1 averages all 5, flexibility 5
          uses only the nearest one. Watch the prediction dots and
          the stacked total.
        </p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Dekho stages">
          {DEKHO_STAGES.map((stage, index) => (
            <Button
              key={stage.title}
              variant={dekhoStage === index ? "primary" : "secondary"}
              accent="dekho"
              aria-pressed={dekhoStage === index}
              onClick={() => setDekhoStage(index)}
            >
              {stage.title}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {DEKHO_STAGES[dekhoStage].text}
        </p>
        <div className="mt-2">
          <PredictionDots result={dekhoResult} />
        </div>
        <div className="mt-2">
          <StackedBar result={dekhoResult} maxTotal={maxTotal} />
        </div>
        {decompositionCards(dekhoResult)}
      </div>
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Choose the flexibility</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Move the flexibility slider. Bias squared falls at every
          step and variance rises at every step, while noise stays
          fixed. The total is lowest in the middle, at flexibility 3.
        </p>
        <div className="mt-2">
          <PredictionDots result={result} />
        </div>
        <div className="mt-2 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Flexibility"
            min={1}
            max={5}
            step={1}
            value={flexibility}
            accent="khelo"
            onChange={handleFlexibilityChange}
          />
        </div>
        <KheloResetControls onResetAll={() => handleFlexibilityChange(1)} />
        <KheloGuide
          terms={[
            { term: "Bias", meaning: "Error from being too simple on average." },
            { term: "Variance", meaning: "Error from changing with each training set." },
            { term: "Flexibility", meaning: "How closely the model can follow data." },
          ]}
          carryOver="Your flexibility carries into Samjho, Train Karo, and the Test Karo challenge."
        />
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current flexibility: ${result.flexibility} (${result.zone}), averaging ${result.neighbours} nearest point${result.neighbours === 1 ? "" : "s"}`}
        </p>
        <div className="mt-2">
          <StackedBar result={result} maxTotal={maxTotal} />
        </div>
        {decompositionCards(result)}
        <div className="mt-3 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Bias and variance table, scrollable">
          <table className="w-full text-left text-sm">
            <caption className="px-4 py-3 text-left font-medium text-foreground">
              Bias squared, variance, noise, and total at every flexibility, computed from the 8 training sets
            </caption>
            <thead>
              <tr className="border-t border-border text-muted">
                <th scope="col" className="px-4 py-2 font-medium">Flexibility</th>
                <th scope="col" className="px-4 py-2 font-medium">Averages</th>
                <th scope="col" className="px-4 py-2 font-medium">Zone</th>
                <th scope="col" className="px-4 py-2 font-medium">Bias squared</th>
                <th scope="col" className="px-4 py-2 font-medium">Variance</th>
                <th scope="col" className="px-4 py-2 font-medium">Noise</th>
                <th scope="col" className="px-4 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {table.map((entry) => (
                <tr
                  key={entry.flexibility}
                  className={`border-t border-border font-mono ${
                    entry.flexibility === flexibility
                      ? "bg-surface-raised font-semibold text-foreground"
                      : "text-muted"
                  }`}
                >
                  <td className="px-4 py-2">
                    {entry.flexibility}
                    {entry.flexibility === flexibility ? " (current)" : ""}
                  </td>
                  <td className="px-4 py-2">{`${entry.neighbours} nearest`}</td>
                  <td className="px-4 py-2">{entry.zone}</td>
                  <td className="px-4 py-2">{fmt(entry.biasSquared)}</td>
                  <td className="px-4 py-2">{fmt(entry.variance)}</td>
                  <td className="px-4 py-2">{fmt(entry.noise)}</td>
                  <td className="px-4 py-2">
                    {fmt(entry.total)}
                    {entry.flexibility === BEST_FLEXIBILITY ? " (lowest)" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Bias and variance in one formula</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Flexibility" min={1} max={5} step={1} value={flexibility} accent="samjho" onChange={handleFlexibilityChange} />
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted sm:text-base">
          {BIAS_VARIANCE_SAMJHO_SENTENCES.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <FormulaPanel
            latex={"\\mathbb{E}[(y - \\hat{y})^2] = \\text{Bias}^2 + \\text{Variance} + \\sigma^2"}
            plain={`total = ${fmt(result.biasSquared)} + ${fmt(result.variance)} + ${fmt(result.noise)} = ${fmt(result.total)} at flexibility ${result.flexibility}`}
            liveValues={[
              { key: "biasSquared", label: "Bias squared", value: result.biasSquared },
              { key: "variance", label: "Variance", value: result.variance },
              { key: "noise", label: "Noise", value: result.noise },
            ]}
          />
          <FormulaPanel
            latex={"\\text{Bias} = \\mathbb{E}[\\hat{y}] - f(x), \\quad \\text{Variance} = \\mathbb{E}[(\\hat{y} - \\mathbb{E}[\\hat{y}])^2]"}
            plain={`bias = ${fmt(result.meanPrediction)} - ${fmt(trueValue(0))} = ${fmt(result.bias)} at flexibility ${result.flexibility}`}
            liveValues={[
              { key: "mean", label: "Mean prediction", value: result.meanPrediction },
              { key: "bias", label: "Bias", value: result.bias },
              { key: "total", label: "Total", value: result.total },
            ]}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`At flexibility ${result.flexibility} (${result.zone}) the model averages ${result.neighbours} nearest point${result.neighbours === 1 ? "" : "s"}. Flexibility 3 is balanced here, with total 6.3333. Flexibility 1 gives 7.0500, and flexibility 5 gives 8.2500.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">One training set at a time</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Each step draws the next of the 8 training sets and predicts at x = 0 with your flexibility ${flexibility} choice from Khelo, averaging ${result.neighbours} nearest point${result.neighbours === 1 ? "" : "s"}. The running bias squared, variance, and total settle on the exact values after all 8 sets.`}
        </p>
        <TrainGoal
          goal="Watch the running decomposition settle as training sets arrive."
          method="training sets arriving"
          lossName="expected error"
          methodLine="Each step adds a training set, and the bias, variance, and noise parts settle."
          goalMet={setsSeen >= 8}
        />
        <div className="mt-3">
          <TrainControls
            playing={playing}
            speed={speed}
            onStep={trainOneStep}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={handleResetTrain}
            onJumpToEnd={jumpToEnd}
            atStart={setsSeen === 0}
            atEnd={setsSeen >= TRAINING_SETS.length}
            onSpeedChange={setSpeed}
          />
        </div>
        {running && currentSet ? (
          <>
            <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
              {`Step ${setsSeen} of 8: training set ${setsSeen} at flexibility ${flexibility} (${result.zone}). Ringed points are the ${result.neighbours} nearest point${result.neighbours === 1 ? "" : "s"} being averaged, and the line is the true pattern f(x) = x / 2.${
                setsSeen === TRAINING_SETS.length
                  ? " All 8 sets seen, so the running values are the exact decomposition."
                  : ""
              }`}
            </p>
            <div className="mt-2">
              <ScatterPlot
                points={currentSet.points}
                xDomain={[-0.5, 5.5]}
                yDomain={[-2, 5]}
                highlightIndices={Array.from(
                  { length: result.neighbours },
                  (_, index) => index,
                )}
                line={trueValue}
                draggable={false}
                ariaLabel={`Training set ${setsSeen} points with the true pattern line`}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
                {`Prediction at x = 0 from this set: ${fmt(running.predictions[setsSeen - 1])}`}
              </p>
              <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
                {`Running mean prediction: ${fmt(running.meanPrediction)} over ${setsSeen} set${setsSeen === 1 ? "" : "s"}`}
              </p>
              <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
                {`Running bias squared: ${fmt(running.biasSquared)}, running variance: ${fmt(running.variance)}`}
              </p>
              <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
                {`Running total: ${fmt(running.total)} (bias squared + variance + noise ${fmt(running.noise)})`}
              </p>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
            Step 0 of 8: no training sets yet. Press Step or Play to
            draw the first training set.
          </p>
        )}
        <div className="mt-3">
          <LossChart
            lossHistory={runningTotals}
            currentStep={setsSeen}
            status={
              setsSeen > 0
                ? `Running total expected squared error after ${setsSeen} of 8 training sets at flexibility ${flexibility}.`
                : "Running total expected squared error will appear as training sets arrive."
            }
            lossLabel="Running total"
            stepLabel="Training set"
            bestLabel="Lowest running total so far"
            phrases={{
              falling: "is settling downward as more sets arrive",
              slowly: "is settling downward slowly as more sets arrive",
              stalled: "has stopped moving as sets arrive",
              rising: "is settling upward as more sets arrive",
            }}
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last training sets drawn at the current flexibility, with the running mean prediction and the exact running total change each set made"
            stepLabel="Training set"
            parameterLabel="Running values after this set"
            parameterChangeLabel="Mean prediction change"
            lossLabel="Running total"
            rows={runningHistory.map((entry, index) => ({
              step: index + 1,
              parameters: `prediction ${formatHistoryNumber(entry.predictions[index] ?? 0)}, running mean ${formatHistoryNumber(entry.meanPrediction)}, bias squared ${formatHistoryNumber(entry.biasSquared)}, variance ${formatHistoryNumber(entry.variance)}`,
              parameterChange:
                index === 0
                  ? "first set, running mean starts here"
                  : `running mean ${formatHistoryNumber(entry.meanPrediction - runningHistory[index - 1].meanPrediction, 4, true)}`,
              loss: entry.total,
              lossChange:
                index === 0 ? null : entry.total - runningHistory[index - 1].total,
            }))}
            emptyText="No training sets drawn yet. Press Step or Play and the last five sets will appear here."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Answer 4 quiz questions, then check the challenge. The
          challenge reads the flexibility you set in the Khelo step.
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current flexibility: ${result.flexibility} (${result.zone}). Bias squared ${fmt(result.biasSquared)}, variance ${fmt(result.variance)}, total ${fmt(result.total)}.`}
        </p>
        <div className="mt-3">
          <QuizEngine questions={BIAS_VARIANCE_QUIZ} bestScore={getLabProgress(progress, LAB_ID).bestQuizScore} lastScore={getLabProgress(progress, LAB_ID).lastQuizScore ?? null} onComplete={handleQuizComplete} />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={[BIAS_VARIANCE_CHALLENGE]}
            labState={{
              loss: result.total,
              value: result.flexibility,
              stepCount: setsSeen,
            }}
            stateSummary={`Flexibility set in Khelo: ${result.flexibility} (${result.zone}), total ${fmt(result.total)}.`}
            passedChallengeIds={getLabProgress(progress, LAB_ID).challengesPassed}
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getLabProgress(progress, LAB_ID).challengesGivenUp ?? []
            }
            onChallengeGivenUp={handleChallengeGivenUp}
            onChallengeRetry={handleChallengeRetry}
          />
        </div>
      </div>
    ),
  };

  return (
    <LabShell
      modelId={LAB_ID}
      title="Bias and Variance"
      tagline="Too simple is steady but wrong, too flexible is centred but jumpy. The best total sits in the middle."
      steps={steps}
      initialStep={initialStep}
      completedSteps={getLabProgress(progress, LAB_ID).completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
