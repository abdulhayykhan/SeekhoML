"use client";

/**
 * Decision Tree lab panels, Phase 3.
 *
 * Client component that owns the shared local state for the lab: the
 * training points with their classes, the feature and threshold the
 * learner picks for a manual split, the max depth, the draggable
 * test point, and the training state. It follows the K-Nearest
 * Neighbours lab template, with Decision Tree maths instead of
 * distance voting: Dekho uses the shared DekhoPlayer with the tree
 * visual state and the test point, Khelo uses the shared
 * ScatterPlot with class colours and a draggable amber test point
 * plus a TreeView of the full tree at the chosen max depth, Samjho
 * uses FormulaPanel with live values plus a candidate split table
 * sorted by information gain and the error by depth, and Train
 * uses TrainControls without a learning rate to grow the tree one
 * split at a time, with a live loss chart and a TreeView of the
 * trained tree. There is no gradient step: trainStep in the model
 * module splits the leaf with the best information gain. QuizEngine
 * and ChallengePanel are the Test Karo step: all three challenges read
 * the trained tree only, which is null before any training step,
 * and the accuracy challenge reads the held-out accuracy of the
 * trained tree, computed in
 * src/lib/challenges/held-out-decision-tree.ts, never the visible
 * loss.
 *
 * Progress saving: the lab owns the saved progress for the
 * Decision Tree model. Leaving a step through Next, finishing the
 * quiz, and passing a challenge all write to localStorage through
 * the progress module, so the home page model map and Continue
 * where you left off reflect the real progress after a refresh.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import { HistoryStrip } from "./HistoryStrip";
import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { DekhoPlayer } from "./DekhoPlayer";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { TreeView } from "./TreeView";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot, type ScatterPoint } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Slider } from "@/components/ui/Slider";
import {
  HELD_OUT_DATASET_POINTS,
  computeHeldOutAccuracy,
  computeTestPointPrediction,
} from "@/lib/challenges/held-out-decision-tree";
import { parseModelContent } from "@/lib/content/model-content";
import type { StepId } from "@/lib/design-tokens";
import {
  LAB_POINT_CLASSES,
  decisionTreeDekhoVisualState,
} from "@/lib/lab/dekho-decision-tree";
import {
  computeDecisionTreeSamjhoNumbers,
  computeManualSplit,
  type DecisionTreeLabPoint,
} from "@/lib/lab/samjho-decision-tree";
import { computeDecisionTreeTrainSteps } from "@/lib/lab/train-decision-tree";
import { formatHistoryNumber } from "@/lib/lab/history-strip";
import { stepCountLabel } from "@/lib/lab/format-number";
import {
  LAB_DATASET,
  buildTree,
  createDecisionTreeStateForDataset,
  decisionTree,
} from "@/lib/models/decision-tree";
import type { Dataset, ModelId } from "@/lib/models/types";
import {
  getModelProgress,
  type TrainedStateSnapshot,
} from "@/lib/progress/progress";

import decisionTreeContentJson from "../../../content/models/decision-tree.json";

// Parsed once at module scope, audit group 6: the content JSON is
// static, so re-parsing it on every render was wasted work.
const content = parseModelContent(decisionTreeContentJson);
import { CheckboxField } from "./CheckboxField";

const INITIAL_POINTS: DecisionTreeLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

const INITIAL_TEST_POINT: ScatterPoint = { x: 1.5, y: 4.5 };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function DecisionTreeLab({ initialStep }: { initialStep: StepId }) {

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
  } = useLabProgress("decision-tree");

  const [points, setPoints] = useState<DecisionTreeLabPoint[]>(INITIAL_POINTS);
  const [feature, setFeature] = useState(0);
  const [threshold, setThreshold] = useState(3);
  const [maxDepth, setMaxDepth] = useState(2);
  const [testPoint, setTestPoint] = useState<ScatterPoint>(INITIAL_TEST_POINT);
  const [newPointClassIs1, setNewPointClassIs1] = useState(false);

  const [trainState, setTrainState] = useState(() =>
    createDecisionTreeStateForDataset(LAB_DATASET, 2),
  );
  // A ref mirror of the training state, kept current on every step and
  // reset. Play calls trainOneStep from a timer, so the step must read
  // the latest state even if React has not re-rendered between ticks.
  const trainStateRef = useRef(trainState);
  useEffect(() => {
    trainStateRef.current = trainState;
  }, [trainState]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);

  const dataset: Dataset = points.map((point) => ({
    x: [point.x, point.y],
    y: point.class,
  }));
  const samjho = computeDecisionTreeSamjhoNumbers(points, testPoint, maxDepth);
  const manual = computeManualSplit(points, feature, threshold);
  const fullTree = buildTree(dataset, maxDepth);
  const trainSteps = computeDecisionTreeTrainSteps(points, maxDepth);
  const classificationError = samjho.errorAtMaxDepth;
  const trainedLoss =
    trainState.lossHistory.length > 0
      ? trainState.lossHistory[trainState.lossHistory.length - 1]
      : null;
  const trainedPrediction =
    trainState.step > 0
      ? computeTestPointPrediction(trainState)
      : null;
  const trainedAccuracy =
    trainState.step > 0 ? computeHeldOutAccuracy(trainState) : null;
  // Audit B3: the tree itself is session-only, so a restored
  // snapshot supplies the trained loss, prediction, and accuracy
  // until the learner trains again in this session.
  const [restoredSnapshot, setRestoredSnapshot] =
    useState<TrainedStateSnapshot | null>(null);
  const restoredRef = useRef(false);
  useEffect(() => {
    // Restore in a timer callback, like the progress load itself,
    // so state is set from the external store, not during render.
    const timer = window.setTimeout(() => {
    const snapshot = getModelProgress(progress, "decision-tree").trainedState;
    if (!snapshot || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    if (snapshot.maxDepth !== undefined) setMaxDepth(snapshot.maxDepth);
    if (snapshot.testPoint) setTestPoint(snapshot.testPoint);
    if (snapshot.stepCount > 0) setRestoredSnapshot(snapshot);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);
  const effectiveTrainedLoss =
    trainState.step > 0 ? trainedLoss : (restoredSnapshot?.loss ?? null);
  const effectivePrediction =
    trainState.step > 0
      ? trainedPrediction
      : (restoredSnapshot?.prediction ?? null);
  const effectiveAccuracy =
    trainState.step > 0
      ? trainedAccuracy
      : (restoredSnapshot?.accuracy ?? null);
  const effectiveStep =
    trainState.step > 0 ? trainState.step : (restoredSnapshot?.stepCount ?? 0);
  const effectiveCorrect =
    effectiveAccuracy === null
      ? 0
      : Math.round(effectiveAccuracy * HELD_OUT_DATASET_POINTS.length);

  function saveSnapshot(
    state: typeof trainState,
    nextMaxDepth: number,
    nextTestPoint: ScatterPoint,
  ) {
    handleTrainedState({
      loss:
        state.lossHistory.length > 0
          ? state.lossHistory[state.lossHistory.length - 1]
          : null,
      stepCount: state.step,
      maxDepth: nextMaxDepth,
      testPoint: nextTestPoint,
      prediction:
        state.step > 0 ? computeTestPointPrediction(state) : null,
      accuracy: state.step > 0 ? computeHeldOutAccuracy(state) : null,
    });
  }

  function resetTraining(
    nextMaxDepth: number,
    nextTestPoint: ScatterPoint = testPoint,
    nextPoints: DecisionTreeLabPoint[] = points,
  ) {
    setPlaying(false);
    const initial = createDecisionTreeStateForDataset(
      nextPoints.map((point) => ({
        x: [point.x, point.y],
        y: point.class,
      })),
      nextMaxDepth,
    );
    trainStateRef.current = initial;
    setTrainState(initial);
    setRestoredSnapshot(null);
    saveSnapshot(initial, nextMaxDepth, nextTestPoint);
  }

  function movePoint(index: number, point: ScatterPoint) {
    const next = points.map((item, i) =>
      i === index
        ? { ...item, x: round2(point.x), y: round2(point.y) }
        : item,
    );
    setPoints(next);
    resetTraining(maxDepth, testPoint, next);
  }

  function addPoint(point: ScatterPoint) {
    const next = [
      ...points,
      {
        x: round2(point.x),
        y: round2(point.y),
        class: newPointClassIs1 ? 1 : 0,
      },
    ];
    setPoints(next);
    resetTraining(maxDepth, testPoint, next);
  }

  function resetPoints() {
    setPoints(INITIAL_POINTS);
    resetTraining(maxDepth, testPoint, INITIAL_POINTS);
  }

  function resetAll() {
    setPoints(INITIAL_POINTS);
    setFeature(0);
    setThreshold(3);
    setMaxDepth(2);
    setTestPoint(INITIAL_TEST_POINT);
    setNewPointClassIs1(false);
    resetTraining(2, INITIAL_TEST_POINT, INITIAL_POINTS);
  }

  // Audit B2 and B7: goal text follows the current depth, points,
  // and test point. Error 0 is impossible when the full tree at
  // this depth still misclassifies points.
  const goalImpossible = classificationError > 0;
  function resetPointsAndTraining() {
    setPoints(INITIAL_POINTS);
    setMaxDepth(2);
    setTestPoint(INITIAL_TEST_POINT);
    resetTraining(2, INITIAL_TEST_POINT, INITIAL_POINTS);
  }

  function moveTestPoint(point: ScatterPoint) {
    const next = { x: round2(point.x), y: round2(point.y) };
    setTestPoint(next);
    saveSnapshot(trainStateRef.current, maxDepth, next);
  }

  function handleMaxDepthChange(value: number) {
    setMaxDepth(value);
    resetTraining(value);
  }

  function trainOneStep() {
    const previous = trainStateRef.current;
    if (previous.step >= trainSteps.totalSplits) {
      setPlaying(false);
      return;
    }
    const result = decisionTree.trainStep(previous, dataset);
    trainStateRef.current = result.state;
    setTrainState(result.state);
    setRestoredSnapshot(null);
    saveSnapshot(result.state, maxDepth, testPoint);
    if (result.state.step >= trainSteps.totalSplits) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: grow the remaining splits one
  // shared trainStep at a time until the tree is complete at the
  // chosen max depth, exactly as pressing Step would.
  function jumpToEnd() {
    setPlaying(false);
    let state = trainStateRef.current;
    while (state.step < trainSteps.totalSplits) {
      state = decisionTree.trainStep(state, dataset).state;
    }
    trainStateRef.current = state;
    setTrainState(state);
    setRestoredSnapshot(null);
    saveSnapshot(state, maxDepth, testPoint);
  }

  // Error of the untrained stump, from the shared model module, so
  // the first history row change is exact instead of n/a.
  const initialError = decisionTree.loss(
    createDecisionTreeStateForDataset(dataset, maxDepth),
    dataset,
  );

  const trainStatus =
    trainState.step === 0
      ? `Step 0 of ${trainSteps.totalSplits}. One majority leaf holds all ${points.length} points, error ${initialError.toFixed(2)}. Press Step or Play to grow the first split.`
      : `Step ${trainState.step} of ${trainSteps.totalSplits}, classification error ${trainedLoss?.toFixed(4)}. ` +
        `The tree has ${trainSteps.steps.slice(0, trainState.step).length} splits so far.`;
  const treeComplete = trainState.step >= trainSteps.totalSplits;
  const shownTrainSteps = trainSteps.steps.slice(0, trainState.step);
  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <DekhoPlayer
        title={content.dekho.title}
        stages={content.dekho.stages}
        points={INITIAL_POINTS}
        xDomain={[-0.5, 6.5]}
        yDomain={[-0.5, 6.5]}
        lossLabel="Classification error"
        lossEmptyText="No split yet"
        visualState={decisionTreeDekhoVisualState}
        pointClasses={LAB_POINT_CLASSES}
      />
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.khelo.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Drag a training point to move it, or tap empty space to add a
          point in the class the toggle picks. Drag the amber diamond
          to move the test point. Pick a feature and a threshold for a
          split, set the max depth, and watch the tree grow below.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 6.5]}
            yDomain={[-0.5, 6.5]}
            pointClasses={points.map((point) => point.class)}
            testPoint={testPoint}
            onTestPointMove={moveTestPoint}
            onPointMove={movePoint}
            onPointAdd={addPoint}
            ariaLabel="Training points"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="Feature"
            min={0}
            max={1}
            step={1}
            value={feature}
            accent="khelo"
            onChange={setFeature}
          />
          <Slider
            label="Threshold"
            min={1.5}
            max={4.5}
            step={0.5}
            value={threshold}
            accent="khelo"
            onChange={setThreshold}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="Max depth"
            min={1}
            max={3}
            step={1}
            value={maxDepth}
            accent="khelo"
            onChange={handleMaxDepthChange}
          />
          <Slider
            label="Test point x"
            min={0}
            max={6}
            step={0.5}
            value={testPoint.x}
            accent="khelo"
            onChange={(value) => moveTestPoint({ ...testPoint, x: value })}
          />
        </div>
        <div className="mt-2 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Test point y"
            min={0}
            max={6}
            step={0.5}
            value={testPoint.y}
            accent="khelo"
            onChange={(value) => moveTestPoint({ ...testPoint, y: value })}
          />
        </div>
        <CheckboxField
          label="New point class is 1"
          checked={newPointClassIs1}
          onChange={setNewPointClassIs1}
        />
        <KheloResetControls onResetPoints={resetPoints} onResetAll={resetAll} />
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Manual split x${feature + 1} <= ${threshold}: left ${manual.leftCounts[0]} of class 0 and ${manual.leftCounts[1]} of class 1, right ${manual.rightCounts[0]} of class 0 and ${manual.rightCounts[1]} of class 1, information gain ${manual.informationGain.toFixed(2)}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {samjho.bestSplit
            ? `Best split x${samjho.bestSplit.feature + 1} <= ${samjho.bestSplit.threshold}, information gain ${samjho.bestSplit.informationGain.toFixed(2)}`
            : "No split lowers the entropy."}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) prediction: class ${samjho.fullTreePrediction} at depth ${maxDepth}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Classification error: ${classificationError.toFixed(2)} at depth ${maxDepth}`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          The tree at max depth {maxDepth}
        </h3>
        <div className="mt-3">
          <TreeView tree={fullTree} />
        </div>
        <KheloGuide
          terms={[
            {
              term: "Feature",
              meaning: "one input measurement, x1 or x2 here.",
            },
            {
              term: "Threshold",
              meaning: "the cut value. Points at or below it go left.",
            },
            {
              term: "Split",
              meaning: "one yes or no question that divides the points.",
            },
            {
              term: "Max depth",
              meaning: "the most split levels the tree may grow.",
            },
            {
              term: "Class",
              meaning: "the label the model must predict, 0 or 1 here.",
            },
            {
              term: "Test point",
              meaning: "the amber diamond, a new point with no label yet.",
            },
          ]}
          carryOver="Points you move or add, and your max depth, are used again in Train Karo and Test Karo, and changing them resets the trained tree. The feature and threshold manual split is only for exploring here, the tree picks its own splits when it trains. The test point is the point the trained tree labels in Test Karo."
        />
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.samjho.title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Max depth" min={1} max={3} step={1} value={maxDepth} accent="samjho" onChange={handleMaxDepthChange} />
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
            liveValues={[{ key: "depth", label: "Depth", value: maxDepth }]}
          />
          <FormulaPanel
            latex={content.samjho.lossFormula.latex}
            plain={content.samjho.lossFormula.plain}
            liveValues={[
              {
                key: "error",
                label: "Classification error",
                value: classificationError,
              },
            ]}
          />
        </div>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Root: ${samjho.rootCounts[0]} of class 0 and ${samjho.rootCounts[1]} of class 1, entropy ${samjho.rootEntropy.toFixed(2)}, Gini ${samjho.rootGini.toFixed(2)}`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Candidate splits, best first
        </h3>
        <div className="mt-2 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Decision tree split table, scrollable">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th scope="col" className="px-3 py-2 font-medium">
                  Split
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Left
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Right
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Information gain
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Gini gain
                </th>
              </tr>
            </thead>
            <tbody>
              {samjho.candidateSplits.map((split) => (
                <tr
                  key={`${split.feature}-${split.threshold}`}
                  className="border-b border-border font-mono text-foreground"
                >
                  <td className="px-3 py-2">
                    {`x${split.feature + 1} <= ${split.threshold}`}
                  </td>
                  <td className="px-3 py-2">
                    {`${split.leftCounts[0]} of class 0, ${split.leftCounts[1]} of class 1`}
                  </td>
                  <td className="px-3 py-2">
                    {`${split.rightCounts[0]} of class 0, ${split.rightCounts[1]} of class 1`}
                  </td>
                  <td className="px-3 py-2">
                    {split.informationGain.toFixed(2)}
                  </td>
                  <td className="px-3 py-2">{split.giniGain.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {samjho.leftChildSplit
            ? `The left child split is x${samjho.leftChildSplit.feature + 1} <= ${samjho.leftChildSplit.threshold}, with information gain ${samjho.leftChildSplit.informationGain.toFixed(2)} from an entropy of ${samjho.leftChildEntropy.toFixed(2)} to 0.`
            : "The left child needs no split."}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Classification error by depth
        </h3>
        <div className="mt-3 space-y-3">
          {samjho.errorByDepth.map((entry) => (
            <p
              key={entry.depth}
              className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground"
            >
              {`Depth ${entry.depth}: classification error ${entry.error.toFixed(2)}`}
            </p>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          Depth 0 is one majority leaf holding all 12 points. It
          predicts class 1, the majority, so 4 points are wrong and
          its error is 4/12, about 0.33. Train Karo starts from this
          same leaf. A stump is a tree with one split. At depth 1
          its error is 0.17, and a max depth of 3 adds no split,
          because the depth 2 tree already has pure leaves.
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Grow the tree, one split at a time</h2>
        <TrainGoal
          goalMet={trainState.step > 0 && trainState.step >= trainSteps.totalSplits}
          goal={`Train at your current max depth of ${maxDepth}, on the current ${points.length} points. The full tree error should reach ${classificationError.toFixed(2)} and the test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) should be class ${samjho.fullTreePrediction}.`}
          warning={
            goalImpossible
              ? `An error of 0 cannot be reached with the current points at max depth ${maxDepth}: the full tree still has error ${classificationError.toFixed(2)}. Reset the points and depth, or go back to Khelo and change them.`
              : undefined
          }
          onResetPoints={resetPointsAndTraining}
          method={content.train.method}
          lossName={content.train.lossName}
          detail={`Step grows the tree by one split, the leaf with the best information gain, within the max depth of ${maxDepth} you set in Khelo. There is no learning rate to tune.`}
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
            onStep={trainOneStep}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={() => resetTraining(maxDepth)}
            onJumpToEnd={jumpToEnd}
            atStart={trainState.step === 0}
            atEnd={treeComplete}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {trainStatus}
        </p>
        {shownTrainSteps.length > 0 ? (
          <ol className="mt-3 space-y-2" aria-label="Training steps">
            {shownTrainSteps.map((step) => (
              <li
                key={step.step}
                className="rounded-lg border border-border bg-surface px-4 py-3"
              >
                <p className="font-medium text-foreground">
                  {`Step ${step.step}: split x${step.feature + 1} <= ${step.threshold} at depth ${step.depth}, entropy ${step.nodeEntropy.toFixed(2)}, information gain ${step.informationGain.toFixed(2)}`}
                </p>
                <p className="mt-1 font-mono text-sm text-foreground">
                  {`Left ${step.leftCounts[0]} of class 0 and ${step.leftCounts[1]} of class 1, right ${step.rightCounts[0]} of class 0 and ${step.rightCounts[1]} of class 1. Gini gain ${step.giniGain.toFixed(2)}. Classification error ${step.error.toFixed(2)}.`}
                </p>
              </li>
            ))}
          </ol>
        ) : null}
        {treeComplete && trainState.step > 0 ? (
          <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 text-base leading-7 text-foreground">
            {`Tree complete at depth ${maxDepth}. Every leaf is pure, so a deeper tree adds no split. Press Reset to start to grow again.`}
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          Pruning note: a max depth of 3 adds no split on this data,
          because the depth 2 tree already has pure leaves. A stump
          at depth 1 is pruned too far: it has error 0.17.
        </p>
        <div className="mt-3">
          <TreeView tree={trainState.parameters.tree} />
        </div>
        <div className="mt-3">
          <LossChart
            lossHistory={trainState.lossHistory}
            currentStep={trainState.step}
            lossLabel="Classification error"
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last splits grown in this run. A tree has no gradient parameters, so the strip shows each split, its depth, and the classification error change it made"
            stepLabel="Step"
            parameterLabel="Split grown (no gradient parameters)"
            parameterChangeLabel="Tree change"
            lossLabel="Classification error"
            rows={shownTrainSteps.map((step, index) => ({
              step: step.step,
              parameters: `split x${step.feature + 1} <= ${formatHistoryNumber(step.threshold)} at depth ${step.depth}, ${step.step} split${step.step === 1 ? "" : "s"} total, information gain ${formatHistoryNumber(step.informationGain)}`,
              parameterChange: `+1 split at depth ${step.depth}, max depth ${maxDepth}`,
              loss: step.error,
              lossChange:
                step.error -
                (index === 0 ? initialError : shownTrainSteps[index - 1].error),
            }))}
            emptyText="No splits grown yet. Press Step or Play and the last five splits will appear here."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Answer ${content.quiz.length} quiz questions, then check the ${content.challenges.length} challenges. All three challenges use the trained tree, so train two steps at max depth 2 in the Train step first if you have no trained tree yet.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {effectiveTrainedLoss === null
            ? "No trained tree yet. Train in the Train step to get one."
            : `Current loss (classification error): ${effectiveTrainedLoss.toFixed(4)} after ${stepCountLabel(effectiveStep)} of training.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {effectivePrediction === null
            ? `Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) prediction: no trained tree yet. Its true class is 1.`
            : `Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) prediction: class ${effectivePrediction} at depth ${maxDepth}.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {effectiveAccuracy === null
            ? "Held-out accuracy: no trained tree yet."
            : `Held-out accuracy: ${effectiveAccuracy.toFixed(2)} (${effectiveCorrect} of ${HELD_OUT_DATASET_POINTS.length}) at depth ${maxDepth}.`}
        </p>
        {restoredSnapshot ? (
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Your trained result was restored from your last visit.
            The tree splits and step by step history are session
            only, so train again to see them.
          </p>
        ) : null}
        <div className="mt-3">
          <QuizEngine
            questions={content.quiz}
            bestScore={getModelProgress(progress, "decision-tree").bestQuizScore}
            lastScore={getModelProgress(progress, "decision-tree").lastQuizScore ?? null}
            onComplete={handleQuizComplete}
          />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={content.challenges}
            labState={{
              loss: effectiveTrainedLoss,
              accuracy: effectiveAccuracy,
              prediction: effectivePrediction,
              stepCount: effectiveStep,
              setup: { maxDepth, testPoint },
            }}
            passedChallengeIds={
              getModelProgress(progress, "decision-tree").challengesPassed
            }
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getModelProgress(progress, "decision-tree").challengesGivenUp ?? []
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
      completedSteps={getModelProgress(progress, "decision-tree").completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
