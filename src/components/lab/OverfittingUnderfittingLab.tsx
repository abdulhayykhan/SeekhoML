"use client";

/**
 * Overfitting vs Underfitting mini-lab panels, Phase 3 Foundations.
 *
 * The second foundations mini-lab, half the size of a model lab, in
 * the same five steps. Dekho compares a degree 1 line, a degree 2
 * curve, and a degree 7 curve on the same points, Khelo moves the
 * polynomial degree slider from 0 to 7 with a train and test MSE
 * table, Samjho shows the MSE formula with live numbers, Train
 * Karo raises the degree one step at a time while the test error
 * chart traces the U, and Test Karo has a 4 question quiz and one
 * challenge.
 *
 * The maths is computed in
 * src/lib/foundations/overfitting-underfitting.ts: least squares
 * polynomial fits to 8 train points, scored on 7 held out test
 * points. Train MSE falls at every degree to exactly 0 at degree
 * 7, test MSE is lowest at degree 2 (0.0179) and rises after it.
 * Progress saves under the overfitting-underfitting lab id in the
 * shared progress store, beside the model labs.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import { HistoryStrip } from "./HistoryStrip";
import { LabShell } from "./LabShell";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine, type QuizResult } from "@/components/QuizEngine";
import { ScatterPlot } from "@/components/ScatterPlot";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Button } from "@/components/ui/Button";
import { Slider } from "@/components/ui/Slider";
import type { StepId } from "@/lib/design-tokens";
import { formatHistoryNumber } from "@/lib/lab/history-strip";
import {
  BEST_DEGREE,
  OVERFITTING_CHALLENGE,
  OVERFITTING_QUIZ,
  TEST_POINTS,
  TRAIN_POINTS,
  computeFit,
  fitTable,
  predictWith,
  type FitResult,
} from "@/lib/foundations/overfitting-underfitting";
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

const LAB_ID = "overfitting-underfitting" as const;

const DEKHO_STAGES = [
  {
    degree: 1,
    title: "Degree 1: underfitting",
    text: "A straight line cannot bend, so it misses the curve shape. Both errors stay high: the model is too simple for the pattern.",
  },
  {
    degree: 2,
    title: "Degree 2: good fit",
    text: "A quadratic curve matches the shape of the data. It follows the pattern without chasing every noisy train point, so the held out points land close to it.",
  },
  {
    degree: 7,
    title: "Degree 7: overfitting",
    text: "Eight coefficients for eight train points pass through every train point, noise included. Between them the curve wiggles, so held out points land far from it.",
  },
] as const;

function mse(value: number): string {
  return value.toFixed(4);
}

export function OverfittingUnderfittingLab({
  initialStep,
}: {
  initialStep: StepId;
}) {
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
  const [degree, setDegree] = useState(1);
  const fit = computeFit(degree);
  const dekhoFit = computeFit(DEKHO_STAGES[dekhoStage].degree);
  const table = fitTable();

  const [trainDegree, setTrainDegree] = useState(0);
  const trainDegreeRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);
  const trainFit = computeFit(trainDegree);

  function resetTrain() {
    setPlaying(false);
    trainDegreeRef.current = 0;
    setTrainDegree(0);
  }

  function trainOneStep() {
    const next = Math.min(7, trainDegreeRef.current + 1);
    trainDegreeRef.current = next;
    setTrainDegree(next);
    if (next >= 7) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: raise the degree to 7, where the
  // curve memorises the train points.
  function jumpToEnd() {
    setPlaying(false);
    trainDegreeRef.current = 7;
    setTrainDegree(7);
  }

  const points = [...TRAIN_POINTS, ...TEST_POINTS].map((point) => ({
    x: point.x,
    y: point.y,
  }));
  const pointClasses = [
    ...TRAIN_POINTS.map(() => 0),
    ...TEST_POINTS.map(() => 1),
  ];
  const testIndices = TEST_POINTS.map(
    (_, index) => TRAIN_POINTS.length + index,
  );

  function scatter(currentFit: FitResult, ariaLabel: string) {
    return (
      <ScatterPlot
        points={points}
        xDomain={[-0.5, 7.5]}
        yDomain={[0, 9]}
        pointClasses={pointClasses}
        highlightIndices={testIndices}
        line={(x) => predictWith(currentFit.coefficients, x)}
        draggable={false}
        ariaLabel={ariaLabel}
      />
    );
  }

  function errorCards(currentFit: FitResult) {
    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
          {`Train MSE: ${mse(currentFit.trainMse)} (8 seen points)`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
          {`Test MSE: ${mse(currentFit.testMse)} (7 held out points)${
            currentFit.degree === BEST_DEGREE ? " (lowest)" : ""
          }`}
        </p>
      </div>
    );
  }

  const trainMessages: Record<number, string> =
    Object.fromEntries(
      table.map((entry) => [
        entry.degree,
        entry.degree === 0
          ? `Step 0 of 7: degree 0, underfitting. One flat value, the train mean 3.75, for every x. Press Step or Play to add complexity.`
          : `Step ${entry.degree} of 7: degree ${entry.degree}, ${entry.zone}. ${
              entry.zone === "underfitting"
                ? "Still too simple to bend with the curve, so both errors stay high."
                : entry.zone === "good fit"
                  ? "The curve shape matches the data, and the test error reaches its lowest value."
                  : entry.degree === 7
                    ? "The curve memorises all 8 train points, and the test error is far above its degree 2 low."
                    : "Train error keeps falling, but the curve is starting to fit noise, so test error rises."
            }`,
      ]),
    );

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <div>
        <h2 className="text-xl font-semibold">Too simple, just right, too wiggly</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          The same 8 train points and 7 held out test points, fitted
          with three polynomial degrees. Watch what happens to both
          errors as the curve gains freedom.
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
          {scatter(dekhoFit, "Train and test points with the fitted curve")}
        </div>
        <p className="mt-3 text-sm text-muted">
          Sky points are the 8 train points. Rose points with amber
          rings are the 7 held out test points, never used for fitting.
        </p>
        {errorCards(dekhoFit)}
      </div>
    ),
    khelo: (
      <div>
        <h2 className="text-xl font-semibold">Choose the complexity</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Move the degree slider. Train error falls at every degree,
          but test error falls only to degree 2, then rises. That U
          shape is the whole lesson.
        </p>
        <div className="mt-4">
          {scatter(fit, "Train and test points with the current fitted curve")}
        </div>
        <div className="mt-5 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Polynomial degree"
            min={0}
            max={7}
            step={1}
            value={degree}
            accent="khelo"
            onChange={setDegree}
          />
        </div>
        <p className="mt-4 rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
          {`Current degree: ${fit.degree} (${fit.zone}), ${fit.degree + 1} coefficients for 8 train points`}
        </p>
        {errorCards(fit)}
        <div className="mt-5 overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="px-4 py-3 text-left font-medium text-foreground">
              Train and test MSE at every degree, computed from the points above
            </caption>
            <thead>
              <tr className="border-t border-border text-muted">
                <th scope="col" className="px-4 py-2 font-medium">Degree</th>
                <th scope="col" className="px-4 py-2 font-medium">Zone</th>
                <th scope="col" className="px-4 py-2 font-medium">Train MSE</th>
                <th scope="col" className="px-4 py-2 font-medium">Test MSE</th>
              </tr>
            </thead>
            <tbody>
              {table.map((entry) => (
                <tr
                  key={entry.degree}
                  className={`border-t border-border font-mono ${
                    entry.degree === degree
                      ? "bg-surface-raised font-semibold text-foreground"
                      : "text-muted"
                  }`}
                >
                  <td className="px-4 py-2">
                    {entry.degree}
                    {entry.degree === degree ? " (current)" : ""}
                  </td>
                  <td className="px-4 py-2">{entry.zone}</td>
                  <td className="px-4 py-2">{mse(entry.trainMse)}</td>
                  <td className="px-4 py-2">
                    {mse(entry.testMse)}
                    {entry.degree === BEST_DEGREE ? " (lowest)" : ""}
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
        <h2 className="text-xl font-semibold">One error formula, two datasets</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-7 text-muted">
          <li>Underfitting: train and test error both high. The model is too simple.</li>
          <li>Good fit: test error at its lowest. The model matches the pattern.</li>
          <li>Overfitting: train error keeps falling while test error rises. The model memorises noise.</li>
        </ul>
        <div className="mt-5 space-y-4">
          <FormulaPanel
            latex={"\\text{MSE} = \\frac{1}{n} \\sum (\\hat{y} - y)^2"}
            plain={`test MSE = ${fit.testSse.toFixed(4)} / 7 = ${mse(fit.testMse)} at degree ${fit.degree}`}
            liveValues={[
              { key: "degree", label: "Degree", value: fit.degree },
              { key: "trainMse", label: "Train MSE", value: fit.trainMse },
              { key: "testMse", label: "Test MSE", value: fit.testMse },
            ]}
          />
          <FormulaPanel
            latex={"\\hat{y} = a_0 + a_1 x + \\dots + a_d x^d"}
            plain={`train MSE = ${fit.trainSse.toFixed(4)} / 8 = ${mse(fit.trainMse)} at degree ${fit.degree}`}
            liveValues={[
              { key: "coefficients", label: "Coefficients", value: fit.degree + 1 },
              { key: "trainPoints", label: "Train points", value: TRAIN_POINTS.length },
              { key: "testPoints", label: "Test points", value: TEST_POINTS.length },
            ]}
          />
        </div>
        <p className="mt-4 text-base leading-7 text-muted">
          {`At degree ${fit.degree} (${fit.zone}) the fit has ${fit.degree + 1} coefficients. Degree 2 is the good fit here: test MSE 0.0179, against 3.5648 at degree 1 and 1.1021 at degree 7.`}
        </p>
      </div>
    ),
    train: (
      <div>
        <h2 className="text-xl font-semibold">Raise the degree one step at a time</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Each step adds one coefficient and refits the 8 train
          points. The chart traces test MSE: down to degree 2, then
          back up as the curve starts memorising.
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
            atStart={trainDegree === 0}
            atEnd={trainDegree >= 7}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-5 text-base leading-7 text-foreground" role="status">
          {trainMessages[trainDegree]}
        </p>
        {errorCards(trainFit)}
        <div className="mt-5">
          <LossChart
            lossHistory={table
              .slice(0, trainDegree + 1)
              .map((entry) => entry.testMse)}
            currentStep={trainDegree}
            status={`Test MSE by degree up to degree ${trainDegree}: lowest so far at degree ${Math.min(trainDegree, BEST_DEGREE)}.`}
            lossLabel="Test MSE"
            stepLabel="Degree"
            firstStep={0}
            phrases={{
              rising: "is rising again, the overfitting signal",
            }}
          />
        </div>
        <div className="mt-5">
          <HistoryStrip
            title="History strip"
            caption="Last degrees fitted in this run, with the coefficient count, train MSE, and the exact test MSE change each added degree made"
            stepLabel="Degree"
            parameterLabel="Fit at this degree"
            parameterChangeLabel="Complexity change"
            lossLabel="Test MSE"
            rows={table.slice(0, trainDegree + 1).map((entry, index) => ({
              step: entry.degree,
              parameters: `degree ${entry.degree}, ${entry.coefficients.length} coefficient${entry.coefficients.length === 1 ? "" : "s"}, newest coefficient ${formatHistoryNumber(entry.coefficients[entry.coefficients.length - 1] ?? 0)}, train MSE ${formatHistoryNumber(entry.trainMse)}, ${entry.zone}`,
              parameterChange:
                index === 0
                  ? "starting fit, 1 coefficient"
                  : "+1 coefficient, refit on the same 8 train points",
              loss: entry.testMse,
              lossChange:
                index === 0 ? null : entry.testMse - table[index - 1].testMse,
            }))}
            emptyText="No degrees fitted yet."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-xl font-semibold">Test what you learned</h2>
        <p className="mt-2 text-base leading-7 text-muted">
          Answer 4 quiz questions, then check the challenge. The
          challenge reads the degree you set in the Khelo step.
        </p>
        <p className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground">
          {`Current degree: ${fit.degree} (${fit.zone}). Train MSE ${mse(fit.trainMse)}, test MSE ${mse(fit.testMse)}.`}
        </p>
        <div className="mt-5">
          <QuizEngine questions={OVERFITTING_QUIZ} onComplete={handleQuizComplete} />
        </div>
        <div className="mt-5">
          <ChallengePanel
            challenges={[OVERFITTING_CHALLENGE]}
            labState={{
              loss: fit.testMse,
              value: fit.degree,
              stepCount: trainDegree,
            }}
            stateSummary={`Degree set in Khelo: ${fit.degree} (${fit.zone}), test MSE ${mse(fit.testMse)}.`}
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
      title="Overfitting vs Underfitting"
      tagline="Too simple misses the pattern, too complex memorises the noise. Test error shows the sweet spot."
      steps={steps}
      initialStep={initialStep}
      completedSteps={getLabProgress(progress, LAB_ID).completedSteps}
      onStepComplete={handleStepComplete}
    />
  );
}
