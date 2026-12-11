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
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { QuizEngine, type QuizResult } from "@/components/QuizEngine";
import { ScatterPlot } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Button } from "@/components/ui/Button";
import { Slider } from "@/components/ui/Slider";
import type { StepId } from "@/lib/design-tokens";
import {
  SPLIT_DATASET,
  TRAIN_TEST_CHALLENGE,
  TRAIN_TEST_QUIZ,
  computeSplit,
} from "@/lib/foundations/train-test-split";
import {
  completeStep,
  getLabProgress,
  readProgress,
  recordChallengeGivenUp,
  recordChallengePassed,
  recordQuizScore,
  writeProgress,
  type ProgressStore,
} from "@/lib/progress/progress";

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
  const [progress, setProgress] = useState<ProgressStore>({});
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProgress(readProgress());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function persist(next: ProgressStore): void {
    writeProgress(next);
    setProgress(next);
  }

  function handleStepComplete(step: StepId): void {
    persist(completeStep(progress, LAB_ID, step));
  }

  function handleQuizComplete(result: QuizResult): void {
    persist(recordQuizScore(progress, LAB_ID, result.percentage));
  }

  function handleChallengeComplete(
    challengeId: string,
    passed: boolean,
  ): void {
    if (!passed) {
      return;
    }
    persist(recordChallengePassed(progress, LAB_ID, challengeId));
  }

  function handleChallengeGivenUp(challengeId: string): void {
    persist(recordChallengeGivenUp(progress, LAB_ID, challengeId));
  }

  const [dekhoStage, setDekhoStage] = useState(1);
  const [testPercent, setTestPercent] = useState(20);
  const split = computeSplit(testPercent);
  const dekhoSplit = computeSplit(20);

  const [trainStepCount, setTrainStepCount] = useState(0);
  const trainStepRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);

  function resetTrain() {
    setPlaying(false);
    trainStepRef.current = 0;
    setTrainStepCount(0);
  }

  function handleTestPercentChange(value: number) {
    setTestPercent(value);
    resetTrain();
  }

  function trainOneStep() {
    const next = Math.min(4, trainStepRef.current + 1);
    trainStepRef.current = next;
    setTrainStepCount(next);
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
        <h2 className="text-xl font-semibold">Hold some data back</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Split first, then train. With 20 points and a 20% test share
          there are 16 train points and 4 test points.
        </p>
        <div className="mt-4 flex flex-wrap gap-3" role="group" aria-label="Dekho stages">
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
        <p className="mt-4 text-base leading-7 text-foreground" role="status">
          {DEKHO_STAGES[dekhoStage].text}
        </p>
        <div className="mt-4">
          <ScatterPlot
            points={points}
            xDomain={[0, 6]}
            yDomain={[0, 6]}
            pointClasses={pointClasses}
            highlightIndices={dekhoStage === 0 ? [] : dekhoSplit.testIndices}
            draggable={false}
            ariaLabel="Twenty points split into train and test"
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          Sky points are class 0, rose points are class 1, and amber
          rings mark the held out test points.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`Train score: ${percent(dekhoSplit.trainAccuracy)} (${dekhoSplit.trainCorrect} of ${dekhoSplit.trainCount} seen points)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`Test score: ${percent(dekhoSplit.testAccuracy)} (${dekhoSplit.testCorrect} of ${dekhoSplit.testCount} new points)`}
          </p>
        </div>
      </div>
    ),
    khelo: (
      <div>
        <h2 className="text-xl font-semibold">Choose the test share</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Move the slider and watch the ringed test points change. A
          bigger test set leaves fewer points to learn from. A smaller
          test set gives a score based on very few new points.
        </p>
        <div className="mt-4">
          <ScatterPlot
            points={points}
            xDomain={[0, 6]}
            yDomain={[0, 6]}
            pointClasses={pointClasses}
            highlightIndices={split.testIndices}
            draggable={false}
            ariaLabel="Points with the current test set ringed"
          />
        </div>
        <div className="mt-5 sm:max-w-[calc(50%-0.625rem)]">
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`Train: ${split.trainCount} points (${split.trainPercent}%)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`Test: ${split.testCount} points (${split.testPercent}%)`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`Memorised train score: ${percent(split.trainAccuracy)}`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {`New data test score: ${percent(split.testAccuracy)}`}
          </p>
        </div>
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-xl font-semibold">The split in two formulas</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-7 text-muted">
          <li>Split before training, never after.</li>
          <li>Do not look at the test set until the final score.</li>
          <li>A train score can reward memory. A test score rewards learning the pattern.</li>
        </ul>
        <div className="mt-5 space-y-4">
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
        <p className="mt-4 text-base leading-7 text-muted">
          {`At this split the lookup remembers all ${split.trainCount} train labels, then guesses class ${split.majorityLabel} on new points and gets ${split.testCorrect} of ${split.testCount} right.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-xl font-semibold">Split, memorise, predict, score</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Step through the honest order. The split happens first, the
          lookup memorises only the train labels, and the test points
          are scored last.
        </p>
        <div className="mt-5">
          <TrainControls
            playing={playing}
            speed={speed}
            onStep={trainOneStep}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={resetTrain}
            onJumpToEnd={jumpToEnd}
            atStart={trainStepCount === 0}
            atEnd={trainStepCount >= 4}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-5 text-base leading-7 text-foreground" role="status">
          {trainMessages[trainStepCount]}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {trainStepCount >= 2
              ? `Train score so far: ${percent(split.trainAccuracy)} (${split.trainCorrect} of ${split.trainCount})`
              : "Train score so far: not scored yet"}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
            {trainStepCount >= 4
              ? `Test score: ${percent(split.testAccuracy)} (${split.testCorrect} of ${split.testCount})`
              : "Test score: held back until the last step"}
          </p>
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-xl font-semibold">Test what you learned</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Answer 4 quiz questions, then check the challenge. The
          challenge reads the test share you set in the Khelo step.
        </p>
        <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
          {`Current split: ${split.trainCount} train (${split.trainPercent}%), ${split.testCount} test (${split.testPercent}%). Test score ${percent(split.testAccuracy)}, train score ${percent(split.trainAccuracy)}.`}
        </p>
        <div className="mt-5">
          <QuizEngine questions={TRAIN_TEST_QUIZ} onComplete={handleQuizComplete} />
        </div>
        <div className="mt-5">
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
    />
  );
}
