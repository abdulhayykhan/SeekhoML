"use client";

/**
 * Linear Regression lab panels, Phase 1 Step 1.3.
 *
 * Client component that owns the shared local state for the lab: the
 * draggable points, the slope and intercept, and the training state.
 * Dekho uses DekhoPlayer, Phase 2 Step 2.2, Khelo uses the shared
 * ScatterPlot with vertical error lines, Phase 2 Step 2.3, Samjho uses
 * FormulaPanel with live values plus a per-point breakdown table, live
 * gradients, and a one-step preview, Phase 2 Step 2.4, and Train uses
 * TrainControls plus LossChart driven by the existing linear model
 * module, with a step-by-step mechanics view, a plain English loss
 * status, and a divergence warning, Phase 2 Step 2.5. The Khelo panel
 * is a complete playground: drag and add points, slope and intercept
 * sliders, an outlier toggle that shows the MSE with and without the
 * outlier, and a Reset points control. QuizEngine and ChallengePanel
 * are Step 1.4. Test Karo, Phase 2 Step 2.6: the hidden challenge
 * reads the hidden loss of the Khelo line, computed in
 * src/lib/challenges/hidden-dataset.ts, never the visible loss.
 *
 * Template review, Phase 2 Step 2.7: the first challenge reads only
 * the trained loss, which is null before any training step, so fitting
 * the Khelo line by hand cannot pass it, and the Test step says there
 * is no trained loss yet instead of showing the Khelo loss as the
 * current loss. The panel also seeds its passed state from the saved
 * progress, so a passed challenge still shows Passed after the
 * learner leaves the Test step and comes back.
 *
 * Progress saving, Step 1.5: the lab owns the saved progress for the
 * Linear Regression model. Leaving a step through Next, finishing the
 * quiz, and passing a challenge all write to localStorage through the
 * progress module, so the home page model map and Continue where you
 * left off reflect the real progress after a refresh.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { DekhoPlayer } from "./DekhoPlayer";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { CompareMode } from "./CompareMode";
import { CostExplorer } from "./CostExplorer";
import { HistoryStrip } from "./HistoryStrip";
import { TrainMechanics } from "./TrainMechanics";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot, type ScatterPoint } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Slider } from "@/components/ui/Slider";
import { parseModelContent } from "@/lib/content/model-content";
import { computeHiddenLoss } from "@/lib/challenges/hidden-dataset";
import type { StepId } from "@/lib/design-tokens";
import { runCompare } from "@/lib/lab/compare";
import {
  gradientHistoryRows,
  type GradientHistoryEntry,
} from "@/lib/lab/history-strip";
import { linearCostExplorer } from "@/lib/lab/cost-explorer";
import { computeSamjhoNumbers } from "@/lib/lab/samjho";
import {
  TRAIN_STEP_CAP,
  computeTrainMechanics,
  runGradientDescentToEnd,
  describeLossStatus,
  type TrainMechanics as TrainMechanicsData,
} from "@/lib/lab/train";
import { getModelProgress } from "@/lib/progress/progress";
import { bestPossibleMse } from "@/lib/lab/train-goal";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";
import type { ModelId } from "@/lib/models/types";

import linearContentJson from "../../../content/models/linear.json";

// Parsed once at module scope, audit group 6: the content JSON is
// static, so re-parsing it on every render was wasted work.
const content = parseModelContent(linearContentJson);
import { formatNumber, stepCountLabel } from "@/lib/lab/format-number";
import { CheckboxField } from "./CheckboxField";

const INITIAL_POINTS: ScatterPoint[] = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

const OUTLIER_POINT: ScatterPoint = { x: 5.5, y: 2 };

const COMPARE_PRESETS = [0.01, 0.05, 0.5];

function meanSquaredError(
  points: ScatterPoint[],
  slope: number,
  intercept: number,
): number {
  if (points.length === 0) {
    return 0;
  }
  // The same mean squared error maths as the shared linear model
  // module, so the Khelo readout can never disagree with Samjho,
  // Train, or Test.
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  return linearRegression.loss(
    createLinearRegressionState({ slope, intercept }),
    dataset,
  );
}

export function LinearLab({ initialStep }: { initialStep: StepId }) {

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
  } = useLabProgress("linear");

  const [points, setPoints] = useState<ScatterPoint[]>(INITIAL_POINTS);
  const [slope, setSlope] = useState(0);
  const [intercept, setIntercept] = useState(0);
  const [showOutlier, setShowOutlier] = useState(false);

  const [trainState, setTrainState] = useState(() =>
    createLinearRegressionState({ slope: 0, intercept: 0 }),
  );
  // A ref mirror of the training state, kept current on every step and
  // reset. Play calls trainOneStep from a timer, so the step must read
  // the latest state even if React has not re-rendered between ticks.
  const trainStateRef = useRef(trainState);
  useEffect(() => {
    trainStateRef.current = trainState;
  }, [trainState]);
  // Set when a step grows the loss. trainOneStep refuses to run another
  // step while it is set, so Play stops by itself even if the timer
  // fires again before React re-renders. Lowering the learning rate or
  // resetting clears it, so the learner can try again.
  const divergedRef = useRef(false);
  const [lastMechanics, setLastMechanics] =
    useState<TrainMechanicsData | null>(null);
  // History strip, Phase 4 Step 4.5: every step that runs is
  // recorded exactly as trainStep produced it, including each step
  // inside Jump to End. Reset clears it. Compare mode runs fresh
  // sandbox states and never writes here.
  const [historyEntries, setHistoryEntries] = useState<
    GradientHistoryEntry[]
  >([]);
  const [learningRate, setLearningRate] = useState(
    content.train.defaultLearningRate,
  );
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);
  const [restored, setRestored] = useState(false);
  const restoredRef = useRef(false);

  // Audit B3: restore the saved trained state once progress loads,
  // so a reload or deep link to Test keeps the trained loss and
  // the Khelo line. Points and history rows stay session-only.
  useEffect(() => {
    // Restore in a timer callback, like the progress load itself,
    // so state is set from the external store, not during render.
    const timer = window.setTimeout(() => {
    const snapshot = getModelProgress(progress, "linear").trainedState;
    if (!snapshot || restoredRef.current || trainStateRef.current.step > 0) {
      return;
    }
    restoredRef.current = true;
    if (snapshot.slope !== undefined) setSlope(snapshot.slope);
    if (snapshot.intercept !== undefined) setIntercept(snapshot.intercept);
    const restoredState = {
      ...createLinearRegressionState({
        slope: snapshot.trainedSlope ?? 0,
        intercept: snapshot.trainedIntercept ?? 0,
      }),
      step: snapshot.stepCount,
      lossHistory: snapshot.loss === null ? [] : [snapshot.loss],
    };
    trainStateRef.current = restoredState;
    setTrainState(restoredState);
    setRestored(snapshot.stepCount > 0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(
    state: typeof trainState,
    nextSlope: number,
    nextIntercept: number,
  ) {
    handleTrainedState({
      loss:
        state.lossHistory.length > 0
          ? state.lossHistory[state.lossHistory.length - 1]
          : null,
      stepCount: state.step,
      slope: nextSlope,
      intercept: nextIntercept,
      trainedSlope: state.parameters.slope,
      trainedIntercept: state.parameters.intercept,
    });
  }

  const allPoints = useMemo(
    () => (showOutlier ? [...points, OUTLIER_POINT] : points),
    [points, showOutlier],
  );
  const mse = meanSquaredError(allPoints, slope, intercept);
  const mseWithoutOutlier = meanSquaredError(points, slope, intercept);
  const samjho = computeSamjhoNumbers(
    allPoints,
    slope,
    intercept,
    learningRate,
  );
  const dataset: Dataset = useMemo(
    () => allPoints.map((point) => ({ x: [point.x], y: point.y })),
    [allPoints],
  );

  function movePoint(index: number, point: ScatterPoint) {
    const rounded = {
      x: Math.round(point.x * 100) / 100,
      y: Math.round(point.y * 100) / 100,
    };
    if (showOutlier && index === points.length) {
      return;
    }
    setPoints((previous) =>
      previous.map((item, i) => (i === index ? rounded : item)),
    );
  }

  function addPoint(point: ScatterPoint) {
    setPoints((previous) => [
      ...previous,
      {
        x: Math.round(point.x * 100) / 100,
        y: Math.round(point.y * 100) / 100,
      },
    ]);
  }

  function resetPoints() {
    setPoints(INITIAL_POINTS);
  }

  function resetAll() {
    setPoints(INITIAL_POINTS);
    setShowOutlier(false);
    setSlope(0);
    setIntercept(0);
    saveSnapshot(trainStateRef.current, 0, 0);
  }

  // Audit B2: the outlier, or moved points, can make the MSE goal
  // impossible. Warn with the exact floor and offer a reset here.
  const bestMse = bestPossibleMse(allPoints);
  const goalImpossible = bestMse >= 0.05;
  function resetPointsAndTraining() {
    setPoints(INITIAL_POINTS);
    setShowOutlier(false);
    resetTraining();
  }

  function trainOneStep() {
    const previous = trainStateRef.current;
    if (previous.step >= TRAIN_STEP_CAP || divergedRef.current) {
      setPlaying(false);
      return;
    }
    const result = linearRegression.trainStep(previous, dataset, {
      learningRate,
    });
    trainStateRef.current = result.state;
    setTrainState(result.state);
    saveSnapshot(result.state, slope, intercept);
    setHistoryEntries((entries) => [
      ...entries,
      {
        step: result.state.step,
        before: [previous.parameters.slope, previous.parameters.intercept],
        after: [
          result.state.parameters.slope,
          result.state.parameters.intercept,
        ],
        lossBefore: result.previousLoss,
        lossAfter: result.loss,
      },
    ]);
    setLastMechanics(
      computeTrainMechanics(previous, result, allPoints, learningRate),
    );
    // A step that grows the loss has overshot the best line, so Play
    // stops by itself instead of running away.
    if (result.loss > result.previousLoss) {
      divergedRef.current = true;
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: run the remaining gradient steps
  // through the shared model module to the step cap, stopping early
  // if a step grows the loss, exactly as Play would.
  function jumpToEnd() {
    setPlaying(false);
    if (divergedRef.current) {
      return;
    }
    const run = runGradientDescentToEnd(trainStateRef.current, (state) =>
      linearRegression.trainStep(state, dataset, { learningRate }),
    );
    trainStateRef.current = run.state;
    setTrainState(run.state);
    saveSnapshot(run.state, slope, intercept);
    setHistoryEntries((entries) => [
      ...entries,
      ...run.history.map(({ before, result }) => ({
        step: result.state.step,
        before: [before.parameters.slope, before.parameters.intercept] as [
          number,
          number,
        ],
        after: [
          result.state.parameters.slope,
          result.state.parameters.intercept,
        ] as [number, number],
        lossBefore: result.previousLoss,
        lossAfter: result.loss,
      })),
    ]);
    if (run.lastBefore && run.lastResult) {
      setLastMechanics(
        computeTrainMechanics(
          run.lastBefore,
          run.lastResult,
          allPoints,
          learningRate,
        ),
      );
    }
    divergedRef.current = run.diverged;
  }

  function resetTraining() {
    setPlaying(false);
    divergedRef.current = false;
    const initial = createLinearRegressionState({ slope: 0, intercept: 0 });
    trainStateRef.current = initial;
    setTrainState(initial);
    setRestored(false);
    saveSnapshot(initial, slope, intercept);
    setLastMechanics(null);
    setHistoryEntries([]);
  }

  function handleLearningRateChange(value: number) {
    // A new learning rate is a new attempt, so a past divergence no
    // longer blocks training.
    divergedRef.current = false;
    setLearningRate(value);
  }

  // Hidden loss, Phase 2 Step 2.6: the MSE of the Khelo line on the
  // hidden dataset, computed through the linear model module in
  // hidden-dataset.ts. It is always computed from the slope and
  // intercept sliders, never from the visible loss or the trained
  // line, so training on the visible points cannot pass the hidden
  // challenge by accident.
  const hiddenLoss = computeHiddenLoss(slope, intercept);

  const trainedLoss =
    trainState.lossHistory.length > 0
      ? trainState.lossHistory[trainState.lossHistory.length - 1]
      : null;
  const trainStatus =
    trainState.step === 0
      ? "Step 0. Press Step or Play to run the first training step."
      : `Step ${trainState.step}, MSE ${trainedLoss?.toFixed(4)}. ` +
        `Slope ${trainState.parameters.slope.toFixed(2)}, ` +
        `intercept ${trainState.parameters.intercept.toFixed(2)}.`;

  // The loss status reads the loss before training plus the loss after
  // every step, so it can say whether the loss is falling, has stopped
  // improving, or is growing.
  const initialLoss =
    dataset.length === 0
      ? 0
      : linearRegression.loss(
          createLinearRegressionState({ slope: 0, intercept: 0 }),
          dataset,
        );
  const lossStatus = describeLossStatus([
    initialLoss,
    ...trainState.lossHistory,
  ]);
  const diverged = lossStatus.kind === "diverging";
  const reachedCap = trainState.step >= TRAIN_STEP_CAP;

  // Before any step, the mechanics view previews what the next step
  // will do, computed as a dry run through the model module without
  // changing the training state. After a step, it shows the mechanics
  // of the step that just ran.
  const previewMechanics =
    trainState.step === 0 && dataset.length > 0
      ? computeTrainMechanics(
          trainState,
          linearRegression.trainStep(trainState, dataset, { learningRate }),
          allPoints,
          learningRate,
        )
      : null;
  const shownMechanics = lastMechanics ?? previewMechanics;

  // Stable compare props, so the memoized sandbox does not
  // re-render on every main training step.
  const compareRunKey = useMemo(
    () => allPoints.map((point) => `${point.x},${point.y}`).join("|"),
    [allPoints],
  );
  const runCompareMode = useCallback(
    (rateA: number, rateB: number) => {
      const initial = createLinearRegressionState({ slope: 0, intercept: 0 });
      return runCompare({
        initialState: initial,
        initialLoss: linearRegression.loss(initial, dataset),
        trainStep: (state, rate) =>
          linearRegression.trainStep(state, dataset, { learningRate: rate }),
        learningRates: [rateA, rateB],
        cap: TRAIN_STEP_CAP,
      });
    },
    [dataset],
  );

  const costExplorerData = useMemo(
    () =>
      linearCostExplorer(
        allPoints,
        trainState.parameters.slope,
        trainState.parameters.intercept,
      ),
    [allPoints, trainState.parameters],
  );

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <DekhoPlayer
        title={content.dekho.title}
        stages={content.dekho.stages}
        points={INITIAL_POINTS}
      />
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.khelo.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Drag a point to move it, tap empty space to add a point, and move
          the line with the sliders. Watch the MSE change as the line fits
          better or worse.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={allPoints}
            xDomain={[0, 6]}
            yDomain={[0, 12]}
            line={(x) => slope * x + intercept}
            showErrors
            onPointMove={movePoint}
            onPointAdd={addPoint}
            ariaLabel="Training points"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="Slope m"
            min={-5}
            max={5}
            step={0.1}
            value={slope}
            accent="khelo"
            onChange={(value) => {
              setSlope(value);
              saveSnapshot(trainStateRef.current, value, intercept);
            }}
          />
          <Slider
            label="Intercept c"
            min={-5}
            max={5}
            step={0.1}
            value={intercept}
            accent="khelo"
            onChange={(value) => {
              setIntercept(value);
              saveSnapshot(trainStateRef.current, slope, value);
            }}
          />
        </div>
        <CheckboxField
          label="Add an outlier point"
          checked={showOutlier}
          onChange={setShowOutlier}
        />
        <KheloResetControls onResetPoints={resetPoints} onResetAll={resetAll} />
        {showOutlier ? (
          <div className="mt-3 space-y-3">
            <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
              {`MSE with outlier: ${mse.toFixed(2)}`}
            </p>
            <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
              {`MSE without outlier: ${mseWithoutOutlier.toFixed(2)}`}
            </p>
            <p className="text-base leading-7 text-muted">
              {mse > mseWithoutOutlier
                ? "For this line, the far away point raises the error. A fitted line would also be pulled towards it."
                : mse < mseWithoutOutlier
                  ? "For this line, the far away point happens to lower the average error. That does not mean it helps the fit. A fitted line would be pulled towards it."
                  : "For this line, the far away point leaves the average error unchanged. A fitted line would still be pulled towards it."}
            </p>
          </div>
        ) : (
          <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Current MSE: ${mse.toFixed(2)}`}
          </p>
        )}
        <KheloGuide
          terms={[
            { term: "Slope m", meaning: "how steep the line is." },
            {
              term: "Intercept c",
              meaning: "where the line crosses the y axis, at x = 0.",
            },
            {
              term: "Outlier",
              meaning: "a point far from the other points.",
            },
            {
              term: "MSE",
              meaning:
                "mean squared error, the average squared miss. Lower is better.",
            },
          ]}
          carryOver="Points you move or add, and the outlier if you show it, are used again in Samjho and Train Karo. Your slope and intercept are used in Samjho and in the hidden challenge in Test Karo. Training itself starts from m = 0, c = 0, not from your Khelo line."
        />
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.samjho.title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Slope m" min={-5} max={5} step={0.1} value={slope} accent="samjho" onChange={(value) => { setSlope(value); saveSnapshot(trainStateRef.current, value, intercept); }} /><Slider label="Intercept c" min={-5} max={5} step={0.1} value={intercept} accent="samjho" onChange={(value) => { setIntercept(value); saveSnapshot(trainStateRef.current, slope, value); }} />
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted sm:text-base">
          {content.samjho.sentences.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <FormulaPanel
            latex={content.samjho.formula.latex}
            plain={content.samjho.formula.plain}
            liveValues={[
              { key: "m", label: "Slope", value: slope },
              { key: "c", label: "Intercept", value: intercept },
            ]}
          />
          <FormulaPanel
            latex={content.samjho.lossFormula.latex}
            plain={content.samjho.lossFormula.plain}
            liveValues={[
              { key: "mse", label: "Mean squared error", value: mse },
            ]}
          />
        </div>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Your line, point by point
        </h3>
        <div className="mt-2 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Linear regression data table, scrollable">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th scope="col" className="px-3 py-2 font-medium">
                  x
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  y
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Prediction
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Error
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Squared error
                </th>
              </tr>
            </thead>
            <tbody>
              {samjho.rows.map((row, index) => (
                <tr
                  key={index}
                  className="border-b border-border font-mono text-foreground"
                >
                  <td className="px-3 py-2">{row.x.toFixed(2)}</td>
                  <td className="px-3 py-2">{row.y.toFixed(2)}</td>
                  <td className="px-3 py-2">{row.prediction.toFixed(2)}</td>
                  <td className="px-3 py-2">{row.error.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    {row.squaredError.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-mono font-semibold text-foreground">
                <td colSpan={4} className="px-3 py-2">
                  Total
                </td>
                <td className="px-3 py-2">
                  {samjho.squaredErrorTotal.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`MSE is the mean of the squared errors: ${samjho.squaredErrorTotal.toFixed(2)} / ${samjho.rows.length} = ${samjho.mse.toFixed(2)}.`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          How the line moves next
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          The gradient says which way to move m and c, and how strongly.
          Training moves against it.
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Gradient for m: ${samjho.gradientSlope.toFixed(2)}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Gradient for c: ${samjho.gradientIntercept.toFixed(2)}`}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`After one step at learning rate ${formatNumber(learningRate)}: m = ${samjho.nextSlope.toFixed(4)}, c = ${samjho.nextIntercept.toFixed(4)}.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Train the line</h2>
        <TrainGoal
          goalMet={trainedLoss !== null && trainedLoss < 0.05}
          goal={`Bring the MSE below 0.05 within 100 steps on the current ${allPoints.length} points${showOutlier ? ", including the outlier" : ""}. Press Step to train one step at a time, or Play to run.`}
          warning={
            goalImpossible
              ? `This goal cannot be reached on the current points${showOutlier ? ": the outlier pulls every line away" : ""}. The best possible MSE on these points is ${bestMse.toFixed(2)}, so no amount of training gets below 0.05. Reset the points, or go back to Khelo and move them.`
              : undefined
          }
          onResetPoints={resetPointsAndTraining}
          method={content.train.method}
          lossName={content.train.lossName}
          detail={`It starts at m = 0, c = 0 with a learning rate of ${content.train.defaultLearningRate}. The learning rate is the size of each step.`}
        />
        <ul className="mt-2 flex flex-wrap gap-2 text-sm leading-6 text-muted">
          {content.train.updateRules.map((rule) => (
            <li key={rule.parameter}>
              <code className="rounded bg-surface-raised px-2 py-1 font-mono text-sm text-foreground">
                {rule.plain}
              </code>
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <TrainControls
            playing={playing}
            speed={speed}
            learningRate={learningRate}
            learningRateMin={content.train.learningRateMin}
            learningRateMax={content.train.learningRateMax}
            learningRateStep={0.001}
            onStep={trainOneStep}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={resetTraining}
            onJumpToEnd={jumpToEnd}
            atStart={trainState.step === 0}
            atEnd={diverged || reachedCap}
            onSpeedChange={setSpeed}
            onLearningRateChange={handleLearningRateChange}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {lossStatus.text}
        </p>
        {diverged ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border-2 border-[#f87171] bg-[#f87171]/10 px-4 py-3 text-base leading-7 text-foreground"
          >
            The loss grew instead of shrinking. The learning rate is too
            high, so the step overshot the best line. Training stopped.
            Lower the learning rate and press Reset to start to try again.
          </p>
        ) : null}
        {reachedCap ? (
          <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 text-base leading-7 text-foreground">
            {`Reached the ${TRAIN_STEP_CAP} step limit. Press Reset to start to train again.`}
          </p>
        ) : null}
        {shownMechanics ? (
          <details className="lab-disclosure mt-2">
            <summary>Step mechanics, forward pass to update</summary>
            <TrainMechanics
              mechanics={shownMechanics}
              completed={lastMechanics !== null}
            />
          </details>
        ) : null}
        <div className="mt-3">
          <LossChart
            lossHistory={trainState.lossHistory}
            currentStep={trainState.step}
            status={trainStatus}
            lossLabel="MSE"
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last training steps of this run, with the exact slope and intercept change and MSE change each step made"
            stepLabel="Step"
            parameterLabel="Slope and intercept"
            parameterChangeLabel="Parameter change"
            lossLabel="MSE"
            rows={gradientHistoryRows(historyEntries, ["m", "c"])}
            totalRows={historyEntries.length}
            emptyText="No training steps yet. Press Step or Play and the last five steps will appear here."
          />
        </div>
        <div className="mt-3">
          <CostExplorer data={costExplorerData} />
        </div>
        <div className="mt-3">
          <CompareMode
            lossLabel="MSE"
            startLabel="m = 0, c = 0"
            learningRateMin={content.train.learningRateMin}
            learningRateMax={content.train.learningRateMax}
            learningRateStep={0.001}
            defaultRateA={0.01}
            defaultRateB={0.5}
            presets={COMPARE_PRESETS}
            cap={TRAIN_STEP_CAP}
            runKey={compareRunKey}
            onRun={runCompareMode}
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Answer ${content.quiz.length} quiz questions, then check the ${content.challenges.length} challenges. The first and third challenges use your trained loss, and the hidden challenge uses the hidden loss of your Khelo line. Train first if you have no loss yet.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {trainedLoss === null
            ? "No trained loss yet. Train in the Train step to get one."
            : `Current loss (MSE): ${trainedLoss.toFixed(4)} after ${stepCountLabel(trainState.step)} of training.`}
        </p>
        {restored ? (
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Your trained loss and Khelo line were restored from your
            last visit. Points you moved and the step by step history
            are session only and start fresh.
          </p>
        ) : null}
        <div className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-3">
          <p className="font-mono text-sm text-foreground">
            {`Hidden dataset loss (MSE): ${hiddenLoss.toFixed(4)}`}
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">
            The hidden points stay hidden. This is a blind search:
            move the slope and intercept here, or in Khelo, and use
            only this loss as feedback. Lower is closer to the hidden
            pattern.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Slider
              label="Slope m"
              min={-5}
              max={5}
              step={0.1}
              value={slope}
              accent="test"
              onChange={(value) => {
                setSlope(value);
                saveSnapshot(trainStateRef.current, value, intercept);
              }}
            />
            <Slider
              label="Intercept c"
              min={-5}
              max={5}
              step={0.1}
              value={intercept}
              accent="test"
              onChange={(value) => {
                setIntercept(value);
                saveSnapshot(trainStateRef.current, slope, value);
              }}
            />
          </div>
        </div>
        <div className="mt-3">
          <QuizEngine
            questions={content.quiz}
            bestScore={getModelProgress(progress, "linear").bestQuizScore}
            lastScore={getModelProgress(progress, "linear").lastQuizScore ?? null}
            onComplete={handleQuizComplete}
          />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={content.challenges}
            labState={{
              loss: trainedLoss,
              hiddenLoss,
              stepCount: trainState.step,
            }}
            passedChallengeIds={
              getModelProgress(progress, "linear").challengesPassed
            }
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getModelProgress(progress, "linear").challengesGivenUp ?? []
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
      modelId={content.id as ModelId}
      title={content.title}
      tagline={content.tagline}
      steps={steps}
      initialStep={initialStep}
      completedSteps={getModelProgress(progress, "linear").completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
