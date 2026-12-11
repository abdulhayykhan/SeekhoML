"use client";

/**
 * K-Means lab panels, Phase 3.
 *
 * Client component that owns the shared local state for the lab: the
 * training points, K, the draggable test point, and the training
 * state. It follows the Decision Tree lab template, with K-Means
 * maths instead of greedy splitting: Dekho uses the shared
 * DekhoPlayer with the K-Means visual state, centroids as amber
 * squares, and points coloured by cluster, Khelo uses the shared
 * ScatterPlot with cluster colours, amber square centroids, and a
 * draggable amber test point, Samjho uses FormulaPanel with live
 * values plus an assignment table and the WCSS by K, and Train
 * uses TrainControls without a learning rate to run one Lloyd
 * iteration at a time, with a live WCSS chart. There is no
 * gradient step: trainStep in the model module assigns every
 * point to its nearest centroid, then moves each centroid to the
 * mean of its points. QuizEngine and ChallengePanel are the Test
 * Karo step: all three challenges read the trained centroids only,
 * which is null before any training step, and the WCSS challenge
 * reads the trained WCSS.
 *
 * Progress saving: the lab owns the saved progress for the
 * K-Means model. Leaving a step through Next, finishing the quiz,
 * and passing a challenge all write to localStorage through the
 * progress module, so the home page model map and Continue where
 * you left off reflect the real progress after a refresh.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import { HistoryStrip } from "./HistoryStrip";
import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { DekhoPlayer } from "./DekhoPlayer";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot, type ScatterPoint } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Slider } from "@/components/ui/Slider";
import { parseModelContent } from "@/lib/content/model-content";
import type { StepId } from "@/lib/design-tokens";
import { kmeansDekhoVisualState } from "@/lib/lab/dekho-kmeans";
import {
  computeKmeansSamjhoNumbers,
  type KmeansLabPoint,
} from "@/lib/lab/samjho-kmeans";
import {
  computeKmeansTrainSteps,
  computeTestPointPrediction,
} from "@/lib/lab/train-kmeans";
import { kmeansHistoryRows } from "@/lib/lab/history-strip";
import {
  LAB_DATASET,
  createKmeansState,
  farthestPointInit,
  kmeans,
} from "@/lib/models/kmeans";
import type { Dataset, ModelId } from "@/lib/models/types";
import { getModelProgress } from "@/lib/progress/progress";

import { formatNumber, stepCountLabel } from "@/lib/lab/format-number";
import kmeansContentJson from "../../../content/models/kmeans.json";

// Parsed once at module scope, audit group 6: the content JSON is
// static, so re-parsing it on every render was wasted work.
const content = parseModelContent(kmeansContentJson);

const INITIAL_POINTS: KmeansLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
}));

const INITIAL_TEST_POINT: ScatterPoint = { x: 5.5, y: 6.5 };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toDataset(points: KmeansLabPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x, point.y] }));
}

function formatCentroids(centroids: number[][]): string {
  return centroids
    .map((centroid) => `(${formatNumber(centroid[0], 2)}, ${formatNumber(centroid[1], 2)})`)
    .join(", ");
}

export function KMeansLab({ initialStep }: { initialStep: StepId }) {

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
  } = useLabProgress("kmeans");

  const [points, setPoints] = useState<KmeansLabPoint[]>(INITIAL_POINTS);
  const [k, setK] = useState(2);
  const [testPoint, setTestPoint] = useState<ScatterPoint>(INITIAL_TEST_POINT);

  const [trainState, setTrainState] = useState(() =>
    createKmeansState({
      k: 2,
      centroids: farthestPointInit(LAB_DATASET, 2),
    }),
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

  const dataset: Dataset = toDataset(points);
  const samjho = computeKmeansSamjhoNumbers(points, testPoint, k);
  const trainSteps = computeKmeansTrainSteps(points, k);
  const trainedLoss =
    trainState.lossHistory.length > 0
      ? trainState.lossHistory[trainState.lossHistory.length - 1]
      : null;
  const trainedPrediction =
    trainState.step > 0
      ? computeTestPointPrediction(trainState, testPoint)
      : null;
  const [restored, setRestored] = useState(false);
  const restoredRef = useRef(false);

  // Audit B3: restore K, test point, centroids, WCSS, and step.
  useEffect(() => {
    // Restore in a timer callback, like the progress load itself,
    // so state is set from the external store, not during render.
    const timer = window.setTimeout(() => {
    const snapshot = getModelProgress(progress, "kmeans").trainedState;
    if (!snapshot || restoredRef.current || trainStateRef.current.step > 0) {
      return;
    }
    restoredRef.current = true;
    if (snapshot.k !== undefined) setK(snapshot.k);
    if (snapshot.testPoint) setTestPoint(snapshot.testPoint);
    if (snapshot.centroids && snapshot.centroids.length > 0) {
      const restoredState = {
        ...createKmeansState({
          k: snapshot.k ?? snapshot.centroids.length,
          centroids: snapshot.centroids.map((point) => [point.x, point.y]),
        }),
        step: snapshot.stepCount,
        lossHistory: snapshot.loss === null ? [] : [snapshot.loss],
      };
      trainStateRef.current = restoredState;
      setTrainState(restoredState);
      setRestored(snapshot.stepCount > 0);
    }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(
    state: typeof trainState,
    nextK: number,
    nextTestPoint: ScatterPoint,
  ) {
    handleTrainedState({
      loss:
        state.lossHistory.length > 0
          ? state.lossHistory[state.lossHistory.length - 1]
          : null,
      stepCount: state.step,
      k: nextK,
      testPoint: nextTestPoint,
      centroids: state.parameters.centroids.map(([x, y]) => ({ x, y })),
      prediction:
        state.step > 0
          ? computeTestPointPrediction(state, nextTestPoint)
          : null,
    });
  }

  const wcssByKText = samjho.wcssByK
    .map((entry) => `${entry.wcss.toFixed(2)} at K = ${entry.k}`)
    .join(", ");

  function resetTraining(
    nextK: number,
    nextPoints: KmeansLabPoint[] = points,
    nextTestPoint: ScatterPoint = testPoint,
  ) {
    setPlaying(false);
    const nextDataset = toDataset(nextPoints);
    const initial = createKmeansState({
      k: nextK,
      centroids: farthestPointInit(nextDataset, nextK),
    });
    trainStateRef.current = initial;
    setTrainState(initial);
    setRestored(false);
    saveSnapshot(initial, nextK, nextTestPoint);
  }

  function movePoint(index: number, point: ScatterPoint) {
    const next = points.map((item, i) =>
      i === index
        ? { ...item, x: round2(point.x), y: round2(point.y) }
        : item,
    );
    setPoints(next);
    resetTraining(k, next);
  }

  function addPoint(point: ScatterPoint) {
    const next = [
      ...points,
      { x: round2(point.x), y: round2(point.y) },
    ];
    setPoints(next);
    resetTraining(k, next);
  }

  function resetPoints() {
    setPoints(INITIAL_POINTS);
    resetTraining(k, INITIAL_POINTS);
  }

  function resetAll() {
    setPoints(INITIAL_POINTS);
    setK(2);
    setTestPoint(INITIAL_TEST_POINT);
    resetTraining(2, INITIAL_POINTS, INITIAL_TEST_POINT);
  }

  // Audit B2 and B7: goal text follows the current K and points.
  // WCSS below 12 is impossible when even the converged WCSS at
  // this K stays at or above 12, for example 107 at K = 1.
  const goalImpossible = samjho.convergedWcss >= 12;
  function resetPointsAndTraining() {
    setPoints(INITIAL_POINTS);
    setK(2);
    setTestPoint(INITIAL_TEST_POINT);
    resetTraining(2, INITIAL_POINTS, INITIAL_TEST_POINT);
  }

  function moveTestPoint(point: ScatterPoint) {
    const next = { x: round2(point.x), y: round2(point.y) };
    setTestPoint(next);
    saveSnapshot(trainStateRef.current, k, next);
  }

  function handleKChange(value: number) {
    setK(value);
    resetTraining(value);
  }

  function trainOneStep() {
    const previous = trainStateRef.current;
    if (previous.step >= trainSteps.totalSteps) {
      setPlaying(false);
      return;
    }
    const result = kmeans.trainStep(previous, dataset);
    trainStateRef.current = result.state;
    setTrainState(result.state);
    saveSnapshot(result.state, k, testPoint);
    if (result.state.step >= trainSteps.totalSteps) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: run the remaining Lloyd
  // iterations one shared trainStep at a time until the centroids
  // stop moving, exactly as pressing Step would.
  function jumpToEnd() {
    setPlaying(false);
    let state = trainStateRef.current;
    while (state.step < trainSteps.totalSteps) {
      state = kmeans.trainStep(state, dataset).state;
    }
    trainStateRef.current = state;
    setTrainState(state);
    saveSnapshot(state, k, testPoint);
  }

  const trainStatus =
    trainState.step === 0
      ? `Step 0 of ${trainSteps.totalSteps}. Press Step or Play to run the first Lloyd iteration.`
      : `Step ${trainState.step} of ${trainSteps.totalSteps}, WCSS ${trainedLoss?.toFixed(2)}. ` +
        `Centroids ${formatCentroids(trainState.parameters.centroids)}.`;
  const trainingComplete =
    trainSteps.totalSteps > 0 && trainState.step >= trainSteps.totalSteps;
  const shownTrainSteps = trainSteps.steps.slice(0, trainState.step);

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <DekhoPlayer
        title={content.dekho.title}
        stages={content.dekho.stages}
        points={INITIAL_POINTS}
        xDomain={[-0.5, 7.5]}
        yDomain={[-0.5, 7.5]}
        legendLabels={["Cluster 0", "Cluster 1"]}
        lossLabel="WCSS"
        lossEmptyText="No centroids yet"
        visualState={kmeansDekhoVisualState}
      />
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.khelo.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Drag a training point to move it, or tap empty space to add a
          point. Drag the amber diamond to move the test point, and
          move the K slider to change how many clusters the points are
          grouped into. The amber squares are the centroids, and the
          points are coloured by cluster.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 7.5]}
            yDomain={[-0.5, 7.5]}
            classLabels={["Cluster 0", "Cluster 1"]}
            pointClasses={samjho.rows.map((row) => row.cluster)}
            centroids={samjho.convergedCentroids.map(([x, y]) => ({ x, y }))}
            testPoint={testPoint}
            onTestPointMove={moveTestPoint}
            onPointMove={movePoint}
            onPointAdd={addPoint}
            ariaLabel="Training points"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="K"
            min={1}
            max={4}
            step={1}
            value={k}
            accent="khelo"
            onChange={handleKChange}
          />
          <Slider
            label="Test point x"
            min={0}
            max={7}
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
            max={7}
            step={0.5}
            value={testPoint.y}
            accent="khelo"
            onChange={(value) => moveTestPoint({ ...testPoint, y: value })}
          />
        </div>
        <KheloResetControls onResetPoints={resetPoints} onResetAll={resetAll} />
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) assignment: cluster ${samjho.testPointCluster} at K = ${k}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`WCSS: ${samjho.convergedWcss.toFixed(2)} at K = ${k}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {samjho.clusterSizes
            .map((size, index) => `Cluster ${index} has ${size} points`)
            .join(", ")}
        </p>
        <KheloGuide
          terms={[
            { term: "K", meaning: "how many clusters the points form." },
            {
              term: "Cluster",
              meaning: "a group of points that sit close together.",
            },
            {
              term: "Centroid",
              meaning: "the centre of a cluster, shown as an amber square.",
            },
            {
              term: "Test point",
              meaning: "the amber diamond, a new point with no label yet.",
            },
            {
              term: "WCSS",
              meaning:
                "within cluster sum of squares, how spread out the clusters are. Lower is tighter.",
            },
          ]}
          carryOver="Points you move or add, and your K, are used again in Train Karo and Test Karo, and changing them resets the trained centroids. The centroids shown here are the final ones for your K. Train Karo starts again from the starting centroids and moves them step by step. The test point is assigned to a cluster in Test Karo."
        />
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.samjho.title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="K" min={1} max={4} step={1} value={k} accent="samjho" onChange={handleKChange} />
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
            liveValues={[{ key: "k", label: "K", value: k }]}
          />
          <FormulaPanel
            latex={content.samjho.lossFormula.latex}
            plain={content.samjho.lossFormula.plain}
            liveValues={[
              {
                key: "wcss",
                label: "WCSS",
                value: samjho.convergedWcss,
              },
            ]}
          />
        </div>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Starting centroids ${formatCentroids(samjho.initialCentroids)}, WCSS ${samjho.initialWcss.toFixed(2)}. After training the centroids are ${formatCentroids(samjho.convergedCentroids)}, WCSS ${samjho.convergedWcss.toFixed(2)}.`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Every point and its cluster
        </h3>
        <div className="mt-2 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="K-Means table, scrollable">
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
                  Cluster
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Distance to centroid
                </th>
              </tr>
            </thead>
            <tbody>
              {samjho.rows.map((row) => (
                <tr
                  key={`${row.x},${row.y}`}
                  className="border-b border-border font-mono text-foreground"
                >
                  <td className="px-3 py-2">{row.x.toFixed(1)}</td>
                  <td className="px-3 py-2">{row.y.toFixed(1)}</td>
                  <td className="px-3 py-2">{row.cluster}</td>
                  <td className="px-3 py-2">{row.distance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) is assigned to cluster ${samjho.testPointCluster}, distance ${samjho.testPointDistance.toFixed(2)} from its centroid.`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">WCSS by K</h3>
        <div className="mt-3 space-y-3">
          {samjho.wcssByK.map((entry) => (
            <p
              key={entry.k}
              className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground"
            >
              {`K = ${entry.k}: WCSS ${entry.wcss.toFixed(2)}`}
            </p>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          The WCSS falls from 107 at K = 1 to 11 at K = 2, then only to
          8.17 at K = 3. The big fall ends at K = 2, so K = 2 is the
          elbow.
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Move the centroids, one step at a time</h2>
        <TrainGoal
          goalMet={trainedLoss !== null && trainedLoss < 12}
          goal={`At your current K = ${k}, bring the WCSS below 12, then keep stepping until the centroids settle and stop moving. On the current ${points.length} points the converged WCSS at K = ${k} is ${samjho.convergedWcss.toFixed(2)}.`}
          warning={
            goalImpossible
              ? `WCSS below 12 cannot be reached with the current points at K = ${k}: even after the centroids settle, the WCSS is ${samjho.convergedWcss.toFixed(2)}. Reset the points and K, or go back to Khelo and change them.`
              : undefined
          }
          onResetPoints={resetPointsAndTraining}
          method={content.train.method}
          lossName={content.train.lossName}
          detail="Step runs one Lloyd iteration: every point joins its nearest centroid, then each centroid moves to the mean of its points. There is no learning rate to tune."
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
            onReset={() => resetTraining(k)}
            onJumpToEnd={jumpToEnd}
            atStart={trainState.step === 0}
            atEnd={trainingComplete}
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
                  {`Step ${step.step}: centroids ${formatCentroids(step.centroidsBefore)} move to ${formatCentroids(step.centroidsAfter)}`}
                </p>
                <p className="mt-1 font-mono text-sm text-foreground">
                  {`Cluster sizes: ${step.clusterSizes.join(" and ")}. WCSS ${step.wcssBefore.toFixed(2)} to ${step.wcssAfter.toFixed(2)}.`}
                </p>
              </li>
            ))}
          </ol>
        ) : null}
        {trainingComplete && trainState.step > 0 ? (
          <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 text-base leading-7 text-foreground">
            {`Training converged at step ${trainState.step}. The centroids stopped moving and the WCSS stays ${trainedLoss?.toFixed(2)}. Press Reset to start to train again.`}
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          A larger K is not always better: at K = 4 the WCSS falls to
          5.33, but each cluster is only half a real group. Pick K at
          the elbow instead.
        </p>
        <div className="mt-3">
          <LossChart
            lossHistory={trainState.lossHistory}
            currentStep={trainState.step}
            lossLabel="WCSS"
            decimals={2}
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last Lloyd iterations of this run, with the exact centroid move and WCSS change each iteration made"
            stepLabel="Step"
            parameterLabel="Centroids after step"
            parameterChangeLabel="Centroid move"
            lossLabel="WCSS"
            rows={kmeansHistoryRows(shownTrainSteps)}
            emptyText="No iterations yet. Press Step or Play and the last five iterations will appear here."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Answer ${content.quiz.length} quiz questions, then check the ${content.challenges.length} challenges. All three challenges use the trained centroids, so train at least one step at K = 2 in the Train step first if you have no trained model yet.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {trainedLoss === null
            ? "No trained model yet. Train in the Train step to get one."
            : `Current loss (WCSS): ${trainedLoss.toFixed(4)} after ${stepCountLabel(trainState.step)} of training.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {trainedPrediction === null
            ? `Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) assignment: no trained model yet. Its true cluster is 1.`
            : `Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) assignment: cluster ${trainedPrediction} at K = ${k}.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`WCSS by K: ${wcssByKText}.`}
        </p>
        {restored ? (
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Your trained WCSS and centroids were restored from your
            last visit. Points you moved and the step by step
            history are session only and start fresh.
          </p>
        ) : null}
        <div className="mt-3">
          <QuizEngine
            questions={content.quiz}
            bestScore={getModelProgress(progress, "kmeans").bestQuizScore}
            lastScore={getModelProgress(progress, "kmeans").lastQuizScore ?? null}
            onComplete={handleQuizComplete}
          />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={content.challenges}
            labState={{
              loss: trainedLoss,
              prediction: trainedPrediction,
              stepCount: trainState.step,
              setup: { k, testPoint },
            }}
            passedChallengeIds={
              getModelProgress(progress, "kmeans").challengesPassed
            }
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getModelProgress(progress, "kmeans").challengesGivenUp ?? []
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
      completedSteps={getModelProgress(progress, "kmeans").completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
