"use client";

/**
 * K-Nearest Neighbours lab panels, Phase 3.
 *
 * Client component that owns the shared local state for the lab: the
 * training points with their classes, K, the draggable test point,
 * and the voting state. It follows the Logistic Regression lab
 * template, with KNN maths instead of gradient descent:
 * Dekho uses the shared DekhoPlayer with the KNN visual state, the
 * test point, and links to its nearest neighbours, Khelo uses the
 * shared ScatterPlot with class colours, a draggable amber test
 * point, and highlighted nearest neighbours, Samjho uses
 * FormulaPanel with live values plus a distance table sorted
 * nearest first and the error at K = 1, 3, 5, 7, 9, and Train uses
 * TrainControls without a learning rate to reveal the nearest
 * neighbours one by one with a live vote tally. There is no
 * training phase: trainStep in the model module returns the same
 * parameters, so the Train panel never shows gradients or a
 * parameter update. QuizEngine and ChallengePanel are the Test
 * Karo step: the prediction challenge reads the test point
 * prediction at the current K, and the accuracy challenge reads
 * the held-out accuracy at the current K, computed in
 * src/lib/challenges/held-out-knn.ts, never the visible loss.
 *
 * Progress saving: the lab owns the saved progress for the KNN
 * model. Leaving a step through Next, finishing the quiz, and
 * passing a challenge all write to localStorage through the
 * progress module, so the home page model map and Continue where
 * you left off reflect the real progress after a refresh.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { DekhoPlayer } from "./DekhoPlayer";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { HistoryStrip } from "./HistoryStrip";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot, type ScatterPoint } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Slider } from "@/components/ui/Slider";
import {
  HELD_OUT_DATASET_POINTS,
  computeHeldOutAccuracy,
} from "@/lib/challenges/held-out-knn";
import { parseModelContent } from "@/lib/content/model-content";
import type { StepId } from "@/lib/design-tokens";
import {
  LAB_POINT_CLASSES,
  knnDekhoVisualState,
} from "@/lib/lab/dekho-knn";
import {
  computeKnnSamjhoNumbers,
  type KnnLabPoint,
} from "@/lib/lab/samjho-knn";
import { computeKnnVotingSteps } from "@/lib/lab/train-knn";
import { formatHistoryNumber } from "@/lib/lab/history-strip";
import { formatNumber } from "@/lib/lab/format-number";
import { LAB_DATASET } from "@/lib/models/knn";
import type { Dataset, ModelId } from "@/lib/models/types";
import { getModelProgress } from "@/lib/progress/progress";

import knnContentJson from "../../../content/models/knn.json";

// Parsed once at module scope, audit group 6: the content JSON is
// static, so re-parsing it on every render was wasted work.
const content = parseModelContent(knnContentJson);
import { CheckboxField } from "./CheckboxField";

const INITIAL_POINTS: KnnLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

const INITIAL_TEST_POINT: ScatterPoint = { x: 3, y: 2.5 };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function KnnLab({ initialStep }: { initialStep: StepId }) {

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
  } = useLabProgress("knn");

  const [points, setPoints] = useState<KnnLabPoint[]>(INITIAL_POINTS);
  const [k, setK] = useState(3);
  const [testPoint, setTestPoint] = useState<ScatterPoint>(INITIAL_TEST_POINT);
  const [newPointClassIs1, setNewPointClassIs1] = useState(false);

  // Voting state for Train Karo: how many nearest neighbours have
  // been revealed so far. A ref mirror keeps the Step callback
  // reading the latest count even if React has not re-rendered
  // between Play timer ticks.
  const [revealedCount, setRevealedCount] = useState(0);
  const revealedRef = useRef(revealedCount);
  useEffect(() => {
    revealedRef.current = revealedCount;
  }, [revealedCount]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);

  const dataset: Dataset = points.map((point) => ({
    x: [point.x, point.y],
    y: point.class,
  }));
  const samjho = computeKnnSamjhoNumbers(points, testPoint, k);
  const voting = computeKnnVotingSteps(points, testPoint, k);
  const heldOutAccuracy = computeHeldOutAccuracy(k, dataset);
  const heldOutCorrect = Math.round(
    heldOutAccuracy * HELD_OUT_DATASET_POINTS.length,
  );
  const classificationError = samjho.trainingError;
  const restoredRef = useRef(false);

  // Audit B3: restore K, the test point, and revealed neighbours.
  useEffect(() => {
    // Restore in a timer callback, like the progress load itself,
    // so state is set from the external store, not during render.
    const timer = window.setTimeout(() => {
    const snapshot = getModelProgress(progress, "knn").trainedState;
    if (!snapshot || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    if (snapshot.k !== undefined) setK(snapshot.k);
    if (snapshot.testPoint) setTestPoint(snapshot.testPoint);
    const revealed = Math.min(snapshot.stepCount, snapshot.k ?? 3);
    revealedRef.current = revealed;
    setRevealedCount(revealed);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(nextK: number, nextTestPoint: ScatterPoint, revealed: number) {
    handleTrainedState({
      loss: classificationError,
      stepCount: revealed,
      k: nextK,
      testPoint: nextTestPoint,
      prediction: samjho.prediction,
      accuracy: heldOutAccuracy,
    });
  }
  const highlightIndices = voting.sorted
    .slice(0, k)
    .map((neighbour) => neighbour.index);

  function movePoint(index: number, point: ScatterPoint) {
    setPoints((previous) =>
      previous.map((item, i) =>
        i === index
          ? { ...item, x: round2(point.x), y: round2(point.y) }
          : item,
      ),
    );
  }

  function addPoint(point: ScatterPoint) {
    setPoints((previous) => [
      ...previous,
      {
        x: round2(point.x),
        y: round2(point.y),
        class: newPointClassIs1 ? 1 : 0,
      },
    ]);
  }

  function resetPoints() {
    setPoints(INITIAL_POINTS);
  }

  function resetAll() {
    setPoints(INITIAL_POINTS);
    setK(3);
    setTestPoint(INITIAL_TEST_POINT);
    setNewPointClassIs1(false);
    resetVoting();
    saveSnapshot(3, INITIAL_TEST_POINT, 0);
  }

  function moveTestPoint(point: ScatterPoint) {
    const next = { x: round2(point.x), y: round2(point.y) };
    setTestPoint(next);
    resetVoting();
    saveSnapshot(k, next, 0);
  }

  function handleKChange(value: number) {
    setK(value);
    resetVoting();
    saveSnapshot(value, testPoint, 0);
  }

  function resetVoting() {
    setPlaying(false);
    revealedRef.current = 0;
    setRevealedCount(0);
  }

  function voteOneStep() {
    const previous = revealedRef.current;
    if (previous >= k) {
      setPlaying(false);
      return;
    }
    const next = previous + 1;
    revealedRef.current = next;
    setRevealedCount(next);
    saveSnapshot(k, testPoint, next);
    if (next >= k) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: KNN trains no parameters, so the
  // honest end is the final vote, with every one of the K neighbours
  // revealed in distance order by the shared voting walkthrough.
  function jumpToEnd() {
    setPlaying(false);
    revealedRef.current = k;
    setRevealedCount(k);
    saveSnapshot(k, testPoint, k);
  }

  const revealedSteps = voting.steps.slice(0, revealedCount);
  const lastRevealed =
    revealedSteps.length > 0
      ? revealedSteps[revealedSteps.length - 1]
      : null;

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <DekhoPlayer
        title={content.dekho.title}
        stages={content.dekho.stages}
        points={INITIAL_POINTS}
        xDomain={[-0.5, 6.5]}
        yDomain={[-0.5, 6.5]}
        lossLabel="Classification error"
        lossEmptyText="No vote yet"
        visualState={knnDekhoVisualState}
        pointClasses={LAB_POINT_CLASSES}
      />
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.khelo.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Drag a training point to move it, or tap empty space to add a
          point in the class the toggle picks. Drag the amber diamond
          to move the test point, and move the K slider to change how
          many neighbours vote. The amber rings are the K nearest
          neighbours of the test point.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 6.5]}
            yDomain={[-0.5, 6.5]}
            pointClasses={points.map((point) => point.class)}
            testPoint={testPoint}
            onTestPointMove={moveTestPoint}
            highlightIndices={highlightIndices}
            onPointMove={movePoint}
            onPointAdd={addPoint}
            ariaLabel="Training points"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slider
            label="K"
            min={1}
            max={9}
            step={2}
            value={k}
            accent="khelo"
            onChange={handleKChange}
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
          {`Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) prediction: class ${samjho.prediction} at K = ${k}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Vote at K = ${k}: class 0 has ${samjho.class0Votes}, class 1 has ${samjho.class1Votes}`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Classification error: ${classificationError.toFixed(2)}`}
        </p>
        <KheloGuide
          terms={[
            { term: "K", meaning: "how many neighbours vote." },
            {
              term: "Neighbour",
              meaning: "a stored point near the test point.",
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
          carryOver="The points here are the stored neighbours. Your K and your test point are used again in Samjho, in the Train Karo vote, and in the Test Karo challenges. Changing K or the test point resets the vote reveal in Train Karo."
        />
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{content.samjho.title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="K" min={1} max={9} step={2} value={k} accent="samjho" onChange={handleKChange} />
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
                key: "error",
                label: "Classification error",
                value: classificationError,
              },
            ]}
          />
        </div>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Distances from the test point, nearest first
        </h3>
        <div className="mt-2 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Neighbour distance table, scrollable">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th scope="col" className="px-3 py-2 font-medium">
                  Rank
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  x
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  y
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Class
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Distance
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Votes
                </th>
              </tr>
            </thead>
            <tbody>
              {samjho.rows.map((row) => (
                <tr
                  key={row.rank}
                  className="border-b border-border font-mono text-foreground"
                >
                  <td className="px-3 py-2">{row.rank}</td>
                  <td className="px-3 py-2">{row.x.toFixed(1)}</td>
                  <td className="px-3 py-2">{row.y.toFixed(1)}</td>
                  <td className="px-3 py-2">{row.class}</td>
                  <td className="px-3 py-2">{row.distance.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    {row.isNeighbour ? "Yes" : "No"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`Vote at K = ${k}: class 0 has ${samjho.class0Votes}, class 1 has ${samjho.class1Votes}, so the prediction is class ${samjho.prediction}.`}
        </p>
        <h3 className="mt-4 text-base font-semibold sm:text-lg">
          Classification error by K
        </h3>
        <div className="mt-3 space-y-3">
          {samjho.errorByK.map((entry) => (
            <p
              key={entry.k}
              className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground"
            >
              {`K = ${entry.k}: classification error ${entry.error.toFixed(2)}`}
            </p>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          At K = 5 the lone class 1 point (3, 3) is outvoted, so the
          error rises to 0.10. A larger K is not always better.
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Vote, one neighbour at a time</h2>
        <TrainGoal
          goalMet={k > 0 && revealedCount >= k}
          goal={`Reveal the neighbours one by one and watch the vote. With your current setup at K = ${k}, the test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) is predicted class ${samjho.prediction}. Change K or move the test point in Khelo and this goal follows your setup.`}
          method={content.train.method}
          lossName={content.train.lossName}
          methodLine="Prediction uses distance voting, which lets the nearest points vote. There is no training loss here."
          detail="K-Nearest Neighbours has no training phase and no learning rate. Step reveals the nearest neighbours in distance order. Classification error only scores the stored points. It is not a training loss."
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
            onStep={voteOneStep}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={resetVoting}
            onJumpToEnd={jumpToEnd}
            atStart={revealedCount === 0}
            atEnd={revealedCount >= k}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {revealedCount === 0
            ? `Step 0 of ${k}. Press Step or Play to reveal the nearest neighbour.`
            : `Revealed ${revealedCount} of ${k} neighbours. Vote so far: class 0 has ${lastRevealed?.class0Votes ?? 0}, class 1 has ${lastRevealed?.class1Votes ?? 0}. Prediction: class ${lastRevealed?.prediction ?? 0}.`}
        </p>
        {revealedSteps.length > 0 ? (
          <ol className="mt-3 space-y-2" aria-label="Voting steps">
            {revealedSteps.map((step) => (
              <li
                key={step.revealedCount}
                className="rounded-lg border border-border bg-surface px-4 py-3"
              >
                <p className="font-medium text-foreground">
                  {`Step ${step.revealedCount}: (${formatNumber(step.neighbour.point.x[0], 2)}, ${formatNumber(step.neighbour.point.x[1], 2)}) class ${step.neighbour.point.y ?? 0}, distance ${step.neighbour.distance.toFixed(2)}`}
                </p>
                <p className="mt-1 font-mono text-sm text-foreground">
                  {`Vote: class 0 has ${step.class0Votes}, class 1 has ${step.class1Votes}. Prediction: class ${step.prediction}.`}
                </p>
              </li>
            ))}
          </ol>
        ) : null}
        {revealedCount >= k ? (
          <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 text-base leading-7 text-foreground">
            {`All ${k} neighbours revealed. Final prediction: class ${voting.finalPrediction}. Press Reset to start to vote again.`}
          </p>
        ) : null}
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Classification error at K = ${k}: ${classificationError.toFixed(2)}`}
        </p>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last revealed neighbours of this vote. KNN trains no parameters and has no training loss, so the strip shows the neighbour, the vote tally, and the vote margin instead"
            stepLabel="Step"
            parameterLabel="Neighbour and vote (no trained parameters)"
            parameterChangeLabel="Vote change"
            lossLabel="Vote margin (not a loss)"
            lossDecimals={0}
            rows={revealedSteps.map((step, index) => {
              const margin = Math.abs(step.class0Votes - step.class1Votes);
              const previous = revealedSteps[index - 1];
              const previousMargin = previous
                ? Math.abs(previous.class0Votes - previous.class1Votes)
                : null;
              return {
                step: step.revealedCount,
                parameters: `(${formatNumber(step.neighbour.point.x[0], 2)}, ${formatNumber(step.neighbour.point.x[1], 2)}) class ${step.neighbour.point.y ?? 0}, distance ${formatHistoryNumber(step.neighbour.distance)}, vote class 0: ${step.class0Votes}, class 1: ${step.class1Votes}, prediction class ${step.prediction}`,
                parameterChange:
                  `vote +1 for class ${step.neighbour.point.y ?? 0}` +
                  (previous && previous.prediction !== step.prediction
                    ? `, prediction class ${previous.prediction} to ${step.prediction}`
                    : ", prediction unchanged"),
                loss: margin,
                lossChange:
                  previousMargin === null ? null : margin - previousMargin,
              };
            })}
            emptyText="No neighbours revealed yet. Press Step or Play and the last five reveals will appear here."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Answer ${content.quiz.length} quiz questions, then check the ${content.challenges.length} challenges. The first challenge uses the test point prediction at the current K, and the other two use the held-out accuracy at the current K. Choose K in the Khelo step to pass them.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Classification error on the ten lab points: ${classificationError.toFixed(4)} at K = ${k}.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Test point (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}) prediction: class ${samjho.prediction} at K = ${k}.`}
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Held-out accuracy: ${heldOutAccuracy.toFixed(2)} (${heldOutCorrect} of ${HELD_OUT_DATASET_POINTS.length}) at K = ${k}.`}
        </p>
        <div className="mt-3">
          <QuizEngine
            questions={content.quiz}
            bestScore={getModelProgress(progress, "knn").bestQuizScore}
            lastScore={getModelProgress(progress, "knn").lastQuizScore ?? null}
            onComplete={handleQuizComplete}
          />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={content.challenges}
            labState={{
              loss: classificationError,
              accuracy: heldOutAccuracy,
              prediction: samjho.prediction,
              stepCount: revealedCount,
              setup: { k, testPoint },
            }}
            passedChallengeIds={
              getModelProgress(progress, "knn").challengesPassed
            }
            onChallengeComplete={handleChallengeComplete}
            givenUpChallengeIds={
              getModelProgress(progress, "knn").challengesGivenUp ?? []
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
      completedSteps={getModelProgress(progress, "knn").completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
