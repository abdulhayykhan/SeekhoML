"use client";

/**
 * Logistic Regression lab panels, Phase 3.
 *
 * Client component that owns the shared local state for the lab: the
 * draggable points, the weight and bias, the threshold, and the
 * training state. It follows the Linear Regression lab template:
 * Dekho uses the shared DekhoPlayer with the logistic visual state,
 * a sigmoid curve, and a log loss label, Khelo uses the shared
 * ScatterPlot with the sigmoid curve as the line and vertical error
 * lines from each point to its probability, Samjho uses FormulaPanel
 * with live values plus a per-point breakdown table, live gradients,
 * and a one-step preview, and Train uses TrainControls plus
 * LossChart driven by the logistic model module, with a step-by-step
 * mechanics view, a plain English loss status, and a divergence
 * warning. QuizEngine and ChallengePanel are the Test Karo step: the
 * first challenge reads only the trained loss, which is null before
 * any training step, and the hidden challenge reads the hidden log
 * loss of the Khelo boundary, computed in
 * src/lib/challenges/hidden-dataset-logistic.ts, never the visible
 * loss.
 *
 * Progress saving: the lab owns the saved progress for the Logistic
 * Regression model. Leaving a step through Next, finishing the quiz,
 * and passing a challenge all write to localStorage through the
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
import { computeHiddenLogLoss } from "@/lib/challenges/hidden-dataset-logistic";
import type { StepId } from "@/lib/design-tokens";
import {
  formatBoundary,
  logisticDekhoVisualState,
  sigmoidCurve,
} from "@/lib/lab/dekho-logistic";
import { runCompare } from "@/lib/lab/compare";
import {
  gradientHistoryRows,
  type GradientHistoryEntry,
} from "@/lib/lab/history-strip";
import { logisticCostExplorer } from "@/lib/lab/cost-explorer";
import { computeLogisticSamjhoNumbers } from "@/lib/lab/samjho-logistic";
import {
  TRAIN_STEP_CAP,
  describeLossStatus,
  runGradientDescentToEnd,
  type TrainMechanics as TrainMechanicsData,
} from "@/lib/lab/train";
import { computeLogisticTrainMechanics } from "@/lib/lab/train-logistic";
import { getModelProgress } from "@/lib/progress/progress";
import { bestPossibleLogLoss } from "@/lib/lab/train-goal";
import {
  createLogisticRegressionState,
  decisionBoundary,
  logisticRegression,
  sigmoid,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";
import type { ModelId } from "@/lib/models/types";

import { formatNumber, stepCountLabel } from "@/lib/lab/format-number";
import logisticContentJson from "../../../content/models/logistic.json";

// Parsed once at module scope, audit group 6: the content JSON is
// static, so re-parsing it on every render was wasted work.
const content = parseModelContent(logisticContentJson);

const COMPARE_PRESETS = [0.01, 0.1, 0.5, 2];

const INITIAL_POINTS: ScatterPoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 6, y: 1 },
  { x: 7, y: 1 },
];

function logLossForPoints(
  points: ScatterPoint[],
  weight: number,
  bias: number,
): number {
  if (points.length === 0) {
    return 0;
  }
  // The same log loss maths as the shared logistic model module, so
  // the Khelo readout can never disagree with Samjho, Train, or Test.
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  return logisticRegression.loss(
    createLogisticRegressionState({ weight, bias }),
    dataset,
  );
}

/** Snap a dragged point to a class: below 0.5 is class 0, else class 1. */
function snapPoint(point: ScatterPoint): ScatterPoint {
  return {
    x: Math.round(point.x * 100) / 100,
    y: point.y < 0.5 ? 0 : 1,
  };
}

export function LogisticLab({ initialStep }: { initialStep: StepId }) {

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
  } = useLabProgress("logistic");

  const [points, setPoints] = useState<ScatterPoint[]>(INITIAL_POINTS);
  const [weight, setWeight] = useState(0);
  const [bias, setBias] = useState(0);
  const [threshold, setThreshold] = useState(0.5);

  const [trainState, setTrainState] = useState(() =>
    createLogisticRegressionState({ weight: 0, bias: 0 }),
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

  // Audit B3: restore the saved trained state once progress loads.
  useEffect(() => {
    // Restore in a timer callback, like the progress load itself,
    // so state is set from the external store, not during render.
    const timer = window.setTimeout(() => {
    const snapshot = getModelProgress(progress, "logistic").trainedState;
    if (!snapshot || restoredRef.current || trainStateRef.current.step > 0) {
      return;
    }
    restoredRef.current = true;
    if (snapshot.weight !== undefined) setWeight(snapshot.weight);
    if (snapshot.bias !== undefined) setBias(snapshot.bias);
    const restoredState = {
      ...createLogisticRegressionState({
        weight: snapshot.trainedWeight ?? 0,
        bias: snapshot.trainedBias ?? 0,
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
    nextWeight: number,
    nextBias: number,
  ) {
    handleTrainedState({
      loss:
        state.lossHistory.length > 0
          ? state.lossHistory[state.lossHistory.length - 1]
          : null,
      stepCount: state.step,
      weight: nextWeight,
      bias: nextBias,
      trainedWeight: state.parameters.weight,
      trainedBias: state.parameters.bias,
    });
  }

  const logLoss = logLossForPoints(points, weight, bias);
  const samjho = computeLogisticSamjhoNumbers(
    points,
    weight,
    bias,
    learningRate,
    threshold,
  );
  const dataset: Dataset = useMemo(
    () => points.map((point) => ({ x: [point.x], y: point.y })),
    [points],
  );
  const boundary = decisionBoundary({ weight, bias });
  const thresholdBoundary = decisionBoundary({ weight, bias }, threshold);

  function movePoint(index: number, point: ScatterPoint) {
    setPoints((previous) =>
      previous.map((item, i) => (i === index ? snapPoint(point) : item)),
    );
  }

  function addPoint(point: ScatterPoint) {
    setPoints((previous) => [...previous, snapPoint(point)]);
  }

  function resetPoints() {
    setPoints(INITIAL_POINTS);
  }

  function resetAll() {
    setPoints(INITIAL_POINTS);
    setWeight(0);
    setBias(0);
    setThreshold(0.5);
    saveSnapshot(trainStateRef.current, 0, 0);
  }

  // Audit B2: moved points can overlap the classes so no boundary
  // reaches the log loss goal. Warn with the exact floor.
  const bestLogLoss = bestPossibleLogLoss(points);
  const goalImpossible = bestLogLoss >= 0.2;
  function resetPointsAndTraining() {
    setPoints(INITIAL_POINTS);
    resetTraining();
  }

  function trainOneStep() {
    const previous = trainStateRef.current;
    if (previous.step >= TRAIN_STEP_CAP || divergedRef.current) {
      setPlaying(false);
      return;
    }
    const result = logisticRegression.trainStep(previous, dataset, {
      learningRate,
    });
    trainStateRef.current = result.state;
    setTrainState(result.state);
    saveSnapshot(result.state, weight, bias);
    setHistoryEntries((entries) => [
      ...entries,
      {
        step: result.state.step,
        before: [previous.parameters.weight, previous.parameters.bias],
        after: [result.state.parameters.weight, result.state.parameters.bias],
        lossBefore: result.previousLoss,
        lossAfter: result.loss,
      },
    ]);
    setLastMechanics(
      computeLogisticTrainMechanics(previous, result, points, learningRate),
    );
    // A step that grows the loss has overshot the best boundary, so
    // Play stops by itself instead of running away.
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
      logisticRegression.trainStep(state, dataset, { learningRate }),
    );
    trainStateRef.current = run.state;
    setTrainState(run.state);
    saveSnapshot(run.state, weight, bias);
    setHistoryEntries((entries) => [
      ...entries,
      ...run.history.map(({ before, result }) => ({
        step: result.state.step,
        before: [before.parameters.weight, before.parameters.bias] as [
          number,
          number,
        ],
        after: [
          result.state.parameters.weight,
          result.state.parameters.bias,
        ] as [number, number],
        lossBefore: result.previousLoss,
        lossAfter: result.loss,
      })),
    ]);
    if (run.lastBefore && run.lastResult) {
      setLastMechanics(
        computeLogisticTrainMechanics(
          run.lastBefore,
          run.lastResult,
          points,
          learningRate,
        ),
      );
    }
    divergedRef.current = run.diverged;
  }

  function resetTraining() {
    setPlaying(false);
    divergedRef.current = false;
    const initial = createLogisticRegressionState({ weight: 0, bias: 0 });
    trainStateRef.current = initial;
    setTrainState(initial);
    setRestored(false);
    saveSnapshot(initial, weight, bias);
    setLastMechanics(null);
    setHistoryEntries([]);
  }

  function handleLearningRateChange(value: number) {
    // A new learning rate is a new attempt, so a past divergence no
    // longer blocks training.
    divergedRef.current = false;
    setLearningRate(value);
  }

  // Hidden log loss, Phase 3: the log loss of the Khelo boundary on
  // the hidden dataset, computed through the logistic model module in
  // hidden-dataset-logistic.ts. It is always computed from the weight
  // and bias sliders, never from the visible loss or the trained
  // boundary, so training on the visible points cannot pass the hidden
  // challenge by accident.
  const hiddenLoss = computeHiddenLogLoss(weight, bias);

  const trainedLoss =
    trainState.lossHistory.length > 0
      ? trainState.lossHistory[trainState.lossHistory.length - 1]
      : null;
  const trainStatus =
    trainState.step === 0
      ? "Step 0. Press Step or Play to run the first training step."
      : `Step ${trainState.step}, log loss ${trainedLoss?.toFixed(4)}. ` +
        `Weight ${trainState.parameters.weight.toFixed(2)}, ` +
        `bias ${trainState.parameters.bias.toFixed(2)}.`;

  // The loss status reads the loss before training plus the loss after
  // every step, so it can say whether the loss is falling, has stopped
  // improving, or is growing.
  const initialLoss =
    dataset.length === 0
      ? 0
      : logisticRegression.loss(
          createLogisticRegressionState({ weight: 0, bias: 0 }),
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
      ? computeLogisticTrainMechanics(
          trainState,
          logisticRegression.trainStep(trainState, dataset, {
            learningRate,
          }),
          points,
          learningRate,
        )
      : null;
  const shownMechanics = lastMechanics ?? previewMechanics;

  // Stable compare props, so the memoized sandbox does not
  // re-render on every main training step.
  const compareRunKey = useMemo(
    () => points.map((point) => `${point.x},${point.y}`).join("|"),
    [points],
  );
  const runCompareMode = useCallback(
    (rateA: number, rateB: number) => {
      const initial = createLogisticRegressionState({ weight: 0, bias: 0 });
      return runCompare({
        initialState: initial,
        initialLoss: logisticRegression.loss(initial, dataset),
        trainStep: (state, rate) =>
          logisticRegression.trainStep(state, dataset, { learningRate: rate }),
        learningRates: [rateA, rateB],
        cap: TRAIN_STEP_CAP,
      });
    },
    [dataset],
  );

  const costExplorerData = useMemo(
    () =>
      logisticCostExplorer(
        points,
        trainState.parameters.weight,
        trainState.parameters.bias,
      ),
    [points, trainState.parameters],
  );

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <DekhoPlayer
        title={content.dekho.title}
        stages={content.dekho.stages}
        points={INITIAL_POINTS}
        xDomain={[-0.5, 8.5]}
        yDomain={[-0.15, 1.15]}
        pointClasses={INITIAL_POINTS.map((point) => point.y)}
        lossLabel="Log loss"
        visualState={logisticDekhoVisualState}
        curve={sigmoidCurve}
        formatLine={formatBoundary}
      />
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.khelo.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Drag a point to move it, or drag it across the middle to flip
          its class, and tap empty space to add a point. Move the
          boundary with the sliders and watch the log loss change as
          the curve fits the two classes better or worse.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 8.5]}
            yDomain={[-0.15, 1.15]}
            pointClasses={points.map((point) => point.y)}
            line={(x) => sigmoid(weight * x + bias)}
            showErrors
            onPointMove={movePoint}
            onPointAdd={addPoint}
            ariaLabel="Training points"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="Weight w"
            min={-5}
            max={5}
            step={0.1}
            value={weight}
            accent="khelo"
            onChange={(value) => {
              setWeight(value);
              saveSnapshot(trainStateRef.current, value, bias);
            }}
          />
          <Slider
            label="Bias b"
            min={-5}
            max={5}
            step={0.1}
            value={bias}
            accent="khelo"
            onChange={(value) => {
              setBias(value);
              saveSnapshot(trainStateRef.current, weight, value);
            }}
          />
        </div>
        <div className="mt-2 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Threshold"
            min={0.1}
            max={0.9}
            step={0.05}
            value={threshold}
            accent="khelo"
            onChange={setThreshold}
          />
        </div>
        <KheloResetControls onResetPoints={resetPoints} onResetAll={resetAll} />
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current log loss: ${logLoss.toFixed(2)}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Accuracy at threshold ${threshold.toFixed(2)}: ${Math.round(samjho.accuracy * 100)}% (${samjho.rows.filter((row) => row.predictedClass === row.y).length} of ${samjho.rows.length} correct)`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {thresholdBoundary === null || boundary === null
            ? "Decision boundary: none yet, because w is 0 and every probability is 0.5."
            : `Decision boundary at threshold ${threshold.toFixed(2)}: x = ${thresholdBoundary.toFixed(2)} (p = 0.5 boundary: x = ${boundary.toFixed(2)})`}
        </p>
        <KheloGuide
          terms={[
            {
              term: "Weight w",
              meaning: "how strongly x pushes the probability up or down.",
            },
            {
              term: "Bias b",
              meaning: "where the boundary sits before x has any effect.",
            },
            {
              term: "Threshold",
              meaning:
                "the cut off probability. At or above it, the model predicts class 1.",
            },
            {
              term: "Class",
              meaning: "the label the model must predict, 0 or 1 here.",
            },
            {
              term: "Log loss",
              meaning: "how wrong the probabilities are. Lower is better.",
            },
          ]}
          carryOver="Points you move or add are used again in Samjho and Train Karo. Your weight and bias are used in Samjho and in the hidden challenge in Test Karo. Training itself starts from w = 0, b = 0, not from your Khelo boundary. The threshold only changes which class is predicted, not the training."
        />
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.samjho.title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Weight w" min={-5} max={5} step={0.1} value={weight} accent="samjho" onChange={(value) => { setWeight(value); saveSnapshot(trainStateRef.current, value, bias); }} /><Slider label="Bias b" min={-5} max={5} step={0.1} value={bias} accent="samjho" onChange={(value) => { setBias(value); saveSnapshot(trainStateRef.current, weight, value); }} /><Slider label="Threshold" min={0.1} max={0.9} step={0.05} value={threshold} accent="samjho" onChange={setThreshold} />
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
              { key: "w", label: "Weight", value: weight },
              { key: "b", label: "Bias", value: bias },
            ]}
          />
          <FormulaPanel
            latex={content.samjho.lossFormula.latex}
            plain={content.samjho.lossFormula.plain}
            liveValues={[
              { key: "logloss", label: "Log loss", value: logLoss },
            ]}
          />
        </div>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Your boundary, point by point
        </h3>
        <div className="mt-2 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Logistic regression data table, scrollable">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th scope="col" className="px-3 py-2 font-medium">
                  x
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Class y
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Score z
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Probability p
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Predicted class
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Log loss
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
                  <td className="px-3 py-2">{row.y}</td>
                  <td className="px-3 py-2">{row.score.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    {row.probability.toFixed(2)}
                  </td>
                  <td className="px-3 py-2">{row.predictedClass}</td>
                  <td className="px-3 py-2">{row.logLoss.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-mono font-semibold text-foreground">
                <td colSpan={5} className="px-3 py-2">
                  Total
                </td>
                <td className="px-3 py-2">
                  {samjho.logLossTotal.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`Add the log loss of every point, then divide by the number of points. That average is the log loss: ${samjho.logLossTotal.toFixed(2)} / ${samjho.rows.length} = ${samjho.logLoss.toFixed(2)}.`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          How the boundary moves next
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          The gradient says which way to move w and b, and how strongly.
          Training moves against it.
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Gradient for w: ${samjho.gradientWeight.toFixed(2)}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Gradient for b: ${samjho.gradientBias.toFixed(2)}`}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`After one step at learning rate ${formatNumber(learningRate)}: w = ${samjho.nextWeight.toFixed(4)}, b = ${samjho.nextBias.toFixed(4)}.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Train the boundary</h2>
        <TrainGoal
          goalMet={trainedLoss !== null && trainedLoss < 0.2}
          goal={`Bring the log loss below 0.20 within 100 steps on the current ${points.length} points. Press Step to train one step at a time, or Play to run.`}
          warning={
            goalImpossible
              ? `This goal cannot be reached on the current points: the classes overlap, so the best possible log loss is ${bestLogLoss.toFixed(2)} and no boundary gets below 0.20. Reset the points, or go back to Khelo and move them apart.`
              : undefined
          }
          onResetPoints={resetPointsAndTraining}
          method={content.train.method}
          lossName={content.train.lossName}
          detail={`It starts at w = 0, b = 0 with a learning rate of ${content.train.defaultLearningRate}. The learning rate is the size of each step.`}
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
            learningRateStep={0.01}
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
            high, so the step overshot the best boundary. Training
            stopped. Lower the learning rate and press Reset to start to
            try again.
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
              variant="logistic"
            />
          </details>
        ) : null}
        <div className="mt-3">
          <LossChart
            lossHistory={trainState.lossHistory}
            currentStep={trainState.step}
            status={trainStatus}
            lossLabel="Log loss"
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last training steps of this run, with the exact weight and bias change and log loss change each step made"
            stepLabel="Step"
            parameterLabel="Weight and bias"
            parameterChangeLabel="Parameter change"
            lossLabel="Log loss"
            rows={gradientHistoryRows(historyEntries, ["w", "b"])}
            totalRows={historyEntries.length}
            emptyText="No training steps yet. Press Step or Play and the last five steps will appear here."
          />
        </div>
        <div className="mt-3">
          <CostExplorer data={costExplorerData} />
        </div>
        <div className="mt-3">
          <CompareMode
            lossLabel="log loss"
            startLabel="w = 0, b = 0"
            learningRateMin={content.train.learningRateMin}
            learningRateMax={content.train.learningRateMax}
            learningRateStep={0.01}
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
          {`Answer ${content.quiz.length} quiz questions, then check the ${content.challenges.length} challenges. The first and third challenges use your trained loss, and the hidden challenge uses the hidden loss of your Khelo boundary. Train first if you have no loss yet.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {trainedLoss === null
            ? "No trained loss yet. Train in the Train step to get one."
            : `Current loss (log loss): ${trainedLoss.toFixed(4)} after ${stepCountLabel(trainState.step)} of training.`}
        </p>
        {restored ? (
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Your trained loss and Khelo boundary were restored from
            your last visit. Points you moved and the step by step
            history are session only and start fresh.
          </p>
        ) : null}
        <div className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-3">
          <p className="font-mono text-sm text-foreground">
            {`Hidden dataset loss (log loss): ${hiddenLoss.toFixed(4)}`}
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">
            The hidden points stay hidden. This is a blind search:
            move the weight and bias here, or in Khelo, and use only
            this loss as feedback. Lower is closer to the hidden
            pattern.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Slider
              label="Weight w"
              min={-5}
              max={5}
              step={0.1}
              value={weight}
              accent="test"
              onChange={(value) => {
                setWeight(value);
                saveSnapshot(trainStateRef.current, value, bias);
              }}
            />
            <Slider
              label="Bias b"
              min={-5}
              max={5}
              step={0.1}
              value={bias}
              accent="test"
              onChange={(value) => {
                setBias(value);
                saveSnapshot(trainStateRef.current, weight, value);
              }}
            />
          </div>
        </div>
        <div className="mt-3">
          <QuizEngine
            questions={content.quiz}
            bestScore={getModelProgress(progress, "logistic").bestQuizScore}
            lastScore={getModelProgress(progress, "logistic").lastQuizScore ?? null}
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
              getModelProgress(progress, "logistic").challengesPassed
            }
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getModelProgress(progress, "logistic").challengesGivenUp ?? []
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
      completedSteps={getModelProgress(progress, "logistic").completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
