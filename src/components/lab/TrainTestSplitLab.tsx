"use client";

/**
 * Train / Test Split mini-lab panels, Phase 3 Foundations.
 *
 * The first foundations mini-lab, half the size of a model lab, in
 * the same five steps. Dekho shows the 20 points split 80/20 with
 * the test points ringed, Khelo moves the test share slider, Samjho
 * shows the split and accuracy formulas with live numbers, Train
 * Karo walks split, memorise, predict, score one step at a time,
 * and Test Karo has a 4 question quiz and one challenge.
 *
 * The example model is a memorising lookup, computed in
 * src/lib/foundations/train-test-split.ts: 100% on the train points
 * it stored, 50% on the held out test points at every slider stop.
 * Progress saves under the train-test-split lab id in the shared
 * progress store, beside the model labs.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { QuizEngine } from "@/components/QuizEngine";
import { ScatterPlot } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Button } from "@/components/ui/Button";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { Slider } from "@/components/ui/Slider";
import type { StepId } from "@/lib/design-tokens";
import {
  SPLIT_DATASET,
  TRAIN_TEST_CHALLENGE,
  TRAIN_TEST_SAMJHO_SENTENCES,
  TRAIN_TEST_QUIZ,
  computeSplit,
} from "@/lib/foundations/train-test-split";
import { getLabProgress } from "@/lib/progress/progress";

const LAB_ID = "train-test-split" as const;

const DEKHO_STAGES = [
  {
    title: "All 20 points",
    text: "Twenty labelled points: 11 of class 1 in rose and 9 of class 0 in sky. Before any training, hold some points back.",
  },
  {
    title: "Split 80/20",
    text: "The 4 ringed points are the test set. The other 16 points are the train set. The model never sees the ringed points while it learns.",
  },
  {
    title: "Score on new data",
    text: "A memorising lookup scores 100% on the train points it stored, but only 50% on the test points. The test score is the honest one.",
  },
] as const;

function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

export function TrainTestSplitLab({ initialStep }: { initialStep: StepId }) {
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
  const [testPercent, setTestPercent] = useState(20);
  const split = computeSplit(testPercent);
  const dekhoSplit = computeSplit(20);

  const [trainStepCount, setTrainStepCount] = useState(0);
  const trainStepRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);

  // Audit group 7: the Khelo test share persists in the trained
  // state snapshot value field, so a reload restores the split the
  // challenge reads. Old progress has no snapshot and opens at the
  // 20 percent default, exactly as before.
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
        [10, 20, 30, 40, 50].includes(snapshot.value)
      ) {
        setTestPercent(snapshot.value);
      }
      const restoredStep = Math.min(4, Math.max(0, snapshot.stepCount));
      trainStepRef.current = restoredStep;
      setTrainStepCount(restoredStep);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(nextPercent: number, nextStepCount: number) {
    handleTrainedState({
      loss: computeSplit(nextPercent).gap,
      stepCount: nextStepCount,
      value: nextPercent,
    });
  }

  function resetTrain() {
    setPlaying(false);
    trainStepRef.current = 0;
    setTrainStepCount(0);
  }

  function handleResetTrain() {
    resetTrain();
    saveSnapshot(testPercent, 0);
  }

  function handleTestPercentChange(value: number) {
    setTestPercent(value);
    resetTrain();
    saveSnapshot(value, 0);
  }

  function trainOneStep() {
    const next = Math.min(4, trainStepRef.current + 1);
    trainStepRef.current = next;
    setTrainStepCount(next);
    saveSnapshot(testPercent, next);
    if (next >= 4) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: go straight to the scored step,
  // split, memorise, predict, and score all done.
  function jumpToEnd() {
    setPlaying(false);
    trainStepRef.current = 4;
    setTrainStepCount(4);
    saveSnapshot(testPercent, 4);
  }

  const points = SPLIT_DATASET.map((point) => ({ x: point.x, y: point.y }));
  const pointClasses = SPLIT_DATASET.map((point) => point.label);

  const trainMessages = [
    `Step 0 of 4. Press Step or Play to split the data first.`,
    `Split first: ${split.trainCount} train, ${split.testCount} test. The test points are held back before anything learns.`,
    `Memorised ${split.trainCount} train labels. The lookup can now answer every train point from memory.`,
    `On each new test point the lookup has no stored answer, so it guesses class ${split.majorityLabel}, the most common train label.`,
    `Train score ${percent(split.trainAccuracy)} (${split.trainCorrect} of ${split.trainCount}), test score ${percent(split.testAccuracy)} (${split.testCorrect} of ${split.testCount}). The gap is ${percent(split.gap)}.`,
  ];

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Hold some data back</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Split first, then train. With 20 points and a 20% test share
          there are 16 train points and 4 test points.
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
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 6.5]}
            yDomain={[-0.5, 6.5]}
            pointClasses={pointClasses}
            highlightIndices={dekhoStage === 0 ? [] : dekhoSplit.testIndices}
            draggable={false}
            ariaLabel="Twenty points split into train and test"
          />
        </div>
        <p className="mt-2 text-sm leading-5 text-muted">
          Sky points are class 0, rose points are class 1, and amber
          rings mark the held out test points.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Train score: ${percent(dekhoSplit.trainAccuracy)} (${dekhoSplit.trainCorrect} of ${dekhoSplit.trainCount} seen points)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Test score: ${percent(dekhoSplit.testAccuracy)} (${dekhoSplit.testCorrect} of ${dekhoSplit.testCount} new points)`}
          </p>
        </div>
      </div>
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Choose the test share</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Move the slider and watch the ringed test points change. A
          bigger test set leaves fewer points to learn from. A smaller
          test set gives a score based on very few new points.
        </p>
        <div className="mt-2">
          <ScatterPlot
            points={points}
            xDomain={[-0.5, 6.5]}
            yDomain={[-0.5, 6.5]}
            pointClasses={pointClasses}
            highlightIndices={split.testIndices}
            draggable={false}
            ariaLabel="Points with the current test set ringed"
          />
        </div>
        <div className="mt-2 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Test share percent"
            min={10}
            max={50}
            step={10}
            value={testPercent}
            accent="khelo"
            onChange={handleTestPercentChange}
          />
        </div>
        <KheloResetControls onResetAll={() => handleTestPercentChange(20)} />
        <KheloGuide
          terms={[
            { term: "Train set", meaning: "The points the model learns from." },
            { term: "Test set", meaning: "Held out points, scored only at the end." },
            { term: "Test share", meaning: "The percent of points held out for testing." },
          ]}
          carryOver="Your test share carries into Samjho, Train Karo, and the Test Karo challenge."
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Train: ${split.trainCount} points (${split.trainPercent}%)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Test: ${split.testCount} points (${split.testPercent}%)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Memorised train score: ${percent(split.trainAccuracy)}`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`New data test score: ${percent(split.testAccuracy)}`}
          </p>
        </div>
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Train and test split in one formula</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Test share percent" min={10} max={50} step={10} value={testPercent} accent="samjho" onChange={handleTestPercentChange} />
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted sm:text-base">
          {TRAIN_TEST_SAMJHO_SENTENCES.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <FormulaPanel
            latex={"n_{test} = n \\times \\frac{p_{test}}{100}"}
            plain={`test count = ${split.total} x ${split.testPercent} / 100 = ${split.testCount}`}
            liveValues={[
              { key: "total", label: "Total points", value: split.total },
              { key: "testPercent", label: "Test share percent", value: split.testPercent },
              { key: "testCount", label: "Test points", value: split.testCount },
              { key: "trainCount", label: "Train points", value: split.trainCount },
            ]}
          />
          <FormulaPanel
            latex={"\\text{accuracy} = \\frac{\\text{correct}}{\\text{total}}"}
            plain={`test accuracy = ${split.testCorrect} correct of ${split.testCount} test points = ${percent(split.testAccuracy)}`}
            liveValues={[
              { key: "trainAccuracy", label: "Train accuracy", value: split.trainAccuracy },
              { key: "testAccuracy", label: "Test accuracy", value: split.testAccuracy },
              { key: "gap", label: "Gap", value: split.gap },
            ]}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {`At this split the lookup remembers all ${split.trainCount} train labels. It guesses class ${split.majorityLabel} on new points. It gets ${split.testCorrect} of ${split.testCount} right.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Split, memorise, predict, score</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Step through the honest order. The split happens first, the
          lookup memorises only the train labels, and the test points
          are scored last.
        </p>
        <TrainGoal
          goal="Reach the scored step and see the honest test score."
          method="split, memorise, predict, score"
          lossName="accuracy"
          methodLine="The order is split first, memorise train labels, predict, then score. There is no training loss here."
          goalMet={trainStepCount >= 4}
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
            atStart={trainStepCount === 0}
            atEnd={trainStepCount >= 4}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {trainMessages[trainStepCount]}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {trainStepCount >= 2
              ? `Train score so far: ${percent(split.trainAccuracy)} (${split.trainCorrect} of ${split.trainCount})`
              : "Train score so far: not scored yet"}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {trainStepCount >= 4
              ? `Test score: ${percent(split.testAccuracy)} (${split.testCorrect} of ${split.testCount})`
              : "Test score: held back until the last step"}
          </p>
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Answer 4 quiz questions, then check the challenge. The
          challenge reads the test share you set in the Khelo step.
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current split: ${split.trainCount} train (${split.trainPercent}%), ${split.testCount} test (${split.testPercent}%). Test score ${percent(split.testAccuracy)}, train score ${percent(split.trainAccuracy)}.`}
        </p>
        <div className="mt-3">
          <QuizEngine questions={TRAIN_TEST_QUIZ} bestScore={getLabProgress(progress, LAB_ID).bestQuizScore} lastScore={getLabProgress(progress, LAB_ID).lastQuizScore ?? null} onComplete={handleQuizComplete} />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={[TRAIN_TEST_CHALLENGE]}
            labState={{
              loss: 1 - split.testAccuracy,
              value: split.testPercent / 100,
              stepCount: trainStepCount,
            }}
            stateSummary={`Current test share: ${(split.testPercent / 100).toFixed(2)} (${split.testCount} of ${split.total} points held out).`}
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
      title="Train / Test Split"
      tagline="Split data before training, so a score measures new data, not memorised data."
      steps={steps}
      initialStep={initialStep}
      completedSteps={getLabProgress(progress, LAB_ID).completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
