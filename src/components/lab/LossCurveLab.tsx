"use client";

/**
 * How to Read a Loss Curve mini-lab panels, Phase 3 Foundations.
 *
 * The fourth foundations mini-lab, half the size of a model lab, in
 * the same five steps. Dekho compares the four curve shapes,
 * Khelo switches curve type and scrubs the epoch slider with live
 * train and validation loss, change from the previous epoch, and
 * a plain English diagnosis, Samjho shows the formula for the
 * chosen curve with live numbers, Train Karo steps through epochs
 * 0 to 10 one at a time with the LossChart and the diagnosis
 * updating, and Test Karo has a 4 question quiz and one challenge.
 *
 * Phase 4 Step 4.2: both plotted lines can be read at any epoch by
 * hover, tap, or the inspect slider, the best validation loss in
 * the shown epochs carries a labelled green ring, and a status
 * line reads the validation trend, all through the shared helpers
 * in src/lib/lab/loss-status.ts.
 *
 * The maths is computed in src/lib/foundations/loss-curve.ts from
 * explicit formulas over epochs 0 to 10: falling well (train
 * 0.10 + 1.90 x 0.70^e, validation 0.12 + 1.88 x 0.72^e), flat or
 * plateau (train 1.18 + 0.02 x 0.90^e), rising or diverging
 * (train 0.50 x 1.35^e), and train falling while validation
 * rising (train 0.08 + 1.92 x 0.75^e, validation
 * 0.50 + 0.06 x (e - 5)^2, lowest at epoch 5 with 0.5000).
 * Progress saves under the loss-curve lab id in the shared
 * progress store, beside the model labs.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { chartFitStyle } from "./chart-fit";

import { HistoryStrip } from "./HistoryStrip";
import { LabShell } from "./LabShell";
import { useLabProgress } from "./use-lab-progress";
import { ChallengePanel } from "@/components/ChallengePanel";
import { FormulaPanel } from "@/components/FormulaPanel";
import { LossChart } from "@/components/LossChart";
import { QuizEngine } from "@/components/QuizEngine";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import { Button } from "@/components/ui/Button";
import { KheloGuide, KheloResetControls, TrainGoal } from "./FirstTimeGuide";
import { Slider } from "@/components/ui/Slider";
import type { StepId } from "@/lib/design-tokens";
import {
  bestLossPoint,
  describeLossCurveStatus,
} from "@/lib/lab/loss-status";
import { formatHistoryNumber } from "@/lib/lab/history-strip";
import {
  CURVES,
  CURVE_IDS,
  LOSS_CURVE_CHALLENGE,
  LOSS_CURVE_SAMJHO_SENTENCES,
  LOSS_CURVE_QUIZ,
  MAX_EPOCH,
  challengeValue,
  curveInfo,
  curvePoint,
  curveSeries,
  curveSummary,
  diagnose,
  type CurveId,
  type CurvePoint,
} from "@/lib/foundations/loss-curve";
import { getLabProgress } from "@/lib/progress/progress";

const LAB_ID = "loss-curve" as const;

function fmt(value: number): string {
  return value.toFixed(4);
}

function fmtChange(value: number | null): string {
  if (value === null) {
    return "not enough points yet";
  }
  return `${value >= 0 ? "+" : ""}${value.toFixed(4)}`;
}

function fmtPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

/**
 * Two line chart, train in amber and validation in sky, drawn from
 * the computed series. upToEpoch truncates the lines for Train
 * Karo, and markerEpoch rings the epoch the learner has chosen.
 */
function CurveChart({
  curveId,
  upToEpoch,
  markerEpoch,
}: {
  curveId: CurveId;
  upToEpoch: number;
  markerEpoch: number;
}) {
  const width = 560;
  const height = 240;
  const top = 18;
  const bottom = 34;
  const left = 52;
  const right = 16;
  const series = curveSeries(curveId);
  const shown = series.slice(0, upToEpoch + 1);
  const maxLoss = Math.max(
    ...series.map((point) => Math.max(point.trainLoss, point.validationLoss)),
  );
  const x = (epoch: number) =>
    left + (epoch / MAX_EPOCH) * (width - left - right);
  const y = (value: number) =>
    top + (1 - value / (maxLoss * 1.1)) * (height - top - bottom);
  const path = (pick: (point: CurvePoint) => number) =>
    shown
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${x(point.epoch).toFixed(1)} ${y(pick(point)).toFixed(1)}`,
      )
      .join(" ");
  const marker = curvePoint(curveId, markerEpoch);
  const info = curveInfo(curveId);
  const sliderId = useId();
  // Epoch being read by hover, tap, or slider. Null follows the
  // marker epoch, and a new curve or marker clears a stale read.
  const [inspectEpoch, setInspectEpoch] = useState<number | null>(null);
  const [seenKey, setSeenKey] = useState(`${curveId}-${markerEpoch}`);
  const chartKey = `${curveId}-${markerEpoch}`;
  if (chartKey !== seenKey) {
    setSeenKey(chartKey);
    setInspectEpoch(null);
  }
  const readEpoch = Math.min(inspectEpoch ?? markerEpoch, upToEpoch);
  const readPoint = curvePoint(curveId, readEpoch);
  const bestValidation = bestLossPoint(
    shown.map((point) => point.validationLoss),
    0,
  );
  const validationStatus = describeLossCurveStatus(
    shown.map((point) => point.validationLoss),
    {
      lossLabel: "Validation loss",
      stepLabel: "epoch",
      firstStep: 0,
      phrases: { rising: "is rising" },
    },
  );
  return (
    <div>
      <div className="lab-chart-fit" style={chartFitStyle("32dvh", width, height)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full max-w-full rounded-lg border border-border bg-surface"
        role="group"
        aria-label={`${info.title} curve, train loss and validation loss by epoch, marked at epoch ${markerEpoch} with train loss ${fmt(marker.trainLoss)} and validation loss ${fmt(marker.validationLoss)}. Hover or tap a point, or use the inspect slider, to read any epoch.`}
      >
        <line
          x1={left}
          y1={height - bottom}
          x2={width - right}
          y2={height - bottom}
          stroke="#334155"
        />
        <line x1={left} y1={top} x2={left} y2={height - bottom} stroke="#334155" />
        <path
          d={path((point) => point.trainLoss)}
          fill="none"
          stroke="#fbbf24"
          strokeWidth={3}
        />
        <path
          d={path((point) => point.validationLoss)}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={3}
        />
        {shown.map((point) => (
          <g key={point.epoch}>
            <circle
              data-testid="train-point"
              cx={x(point.epoch)}
              cy={y(point.trainLoss)}
              r={point.epoch === readEpoch ? 6 : 4.5}
              fill="#fbbf24"
              stroke="#0a0f1e"
              strokeWidth={1.5}
              className="cursor-pointer"
              onMouseEnter={() => setInspectEpoch(point.epoch)}
              onClick={() => setInspectEpoch(point.epoch)}
            >
              <title>
                {`Epoch ${point.epoch}: train loss ${fmt(point.trainLoss)}`}
              </title>
            </circle>
            <circle
              data-testid="validation-point"
              cx={x(point.epoch)}
              cy={y(point.validationLoss)}
              r={point.epoch === readEpoch ? 6 : 4.5}
              fill="#38bdf8"
              stroke="#0a0f1e"
              strokeWidth={1.5}
              className="cursor-pointer"
              onMouseEnter={() => setInspectEpoch(point.epoch)}
              onClick={() => setInspectEpoch(point.epoch)}
            >
              <title>
                {`Epoch ${point.epoch}: validation loss ${fmt(point.validationLoss)}`}
              </title>
            </circle>
          </g>
        ))}
        {bestValidation ? (
          <circle
            data-testid="best-validation-marker"
            cx={x(bestValidation.step)}
            cy={y(bestValidation.value)}
            r={10}
            fill="none"
            stroke="#4ade80"
            strokeWidth={3}
            pointerEvents="none"
          >
            <title>
              {`Best validation loss marker, ${fmt(bestValidation.value)} at epoch ${bestValidation.step}`}
            </title>
          </circle>
        ) : null}
        <circle
          cx={x(marker.epoch)}
          cy={y(marker.trainLoss)}
          r={8}
          fill="none"
          stroke="#fbbf24"
          strokeWidth={2.5}
        />
        <circle
          cx={x(marker.epoch)}
          cy={y(marker.validationLoss)}
          r={8}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2.5}
        />
        <text x={left - 6} y={y(maxLoss) + 4} fontSize={12} fill="#a8b6c8" textAnchor="end">
          {maxLoss.toFixed(1)}
        </text>
        <text x={left - 6} y={height - bottom + 4} fontSize={12} fill="#a8b6c8" textAnchor="end">
          0
        </text>
        <text
          x={(left + width - right) / 2}
          y={height - 8}
          fontSize={12}
          fill="#a8b6c8"
          textAnchor="middle"
        >
          Epoch 0 to 10
        </text>
      </svg>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-sm border border-black"
            style={{ backgroundColor: "#fbbf24" }}
          />
          <span>Train loss</span>
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-sm border border-black"
            style={{ backgroundColor: "#38bdf8" }}
          />
          <span>Validation loss</span>
        </li>
        <li>{`Ringed points: epoch ${markerEpoch}`}</li>
        {bestValidation ? (
          <li>
            {`Best validation loss: ${fmt(bestValidation.value)} at epoch ${bestValidation.step} (green ring)`}
          </li>
        ) : null}
      </ul>
      <p
        className="mt-2 font-mono text-sm text-foreground"
        data-testid="curve-readout"
        aria-live="polite"
      >
        {`Epoch ${readPoint.epoch}: train loss ${fmt(readPoint.trainLoss)}, validation loss ${fmt(readPoint.validationLoss)}`}
      </p>
      {upToEpoch > 0 ? (
        <div className="mt-1 flex items-center gap-3">
          <label htmlFor={sliderId} className="text-sm text-muted">
            Inspect epoch
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={upToEpoch}
            step={1}
            value={readEpoch}
            onChange={(event) => setInspectEpoch(Number(event.target.value))}
            className="min-h-11 flex-1 accent-sky-400"
          />
        </div>
      ) : null}
      <p className="mt-1 text-sm text-muted">
        Hover or tap a point, or move the slider, to read any epoch.
      </p>
      <p className="mt-2 text-sm text-foreground" data-testid="curve-status">
        {validationStatus.text}
      </p>
    </div>
  );
}

export function LossCurveLab({ initialStep }: { initialStep: StepId }) {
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

  const [dekhoCurve, setDekhoCurve] = useState<CurveId>("falling");
  const [curveId, setCurveId] = useState<CurveId>("falling");
  const [epoch, setEpoch] = useState(0);
  const point = curvePoint(curveId, epoch);
  const info = curveInfo(curveId);
  const diagnosis = diagnose(curveId, epoch);
  const dekhoInfo = curveInfo(dekhoCurve);
  const dekhoSummary = curveSummary(dekhoCurve);
  const dekhoDiagnosis = diagnose(dekhoCurve, MAX_EPOCH);

  const [trainEpoch, setTrainEpoch] = useState(0);
  const trainEpochRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<TrainSpeed>(1);
  const trainPoint = curvePoint(curveId, trainEpoch);
  const trainDiagnosis = diagnose(curveId, trainEpoch);
  const trainHistory = curveSeries(curveId)
    .slice(0, trainEpoch + 1)
    .map((entry) => entry.trainLoss);

  // Audit group 7: the Khelo curve and epoch persist in the
  // trained state snapshot curve and value fields, so a reload
  // restores the choice the challenge reads. Old progress has no
  // snapshot and opens on the falling curve at epoch 0, as before.
  const restoredRef = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshot = getLabProgress(progress, LAB_ID).trainedState;
      if (!snapshot || restoredRef.current) {
        return;
      }
      restoredRef.current = true;
      if (
        snapshot.curve !== undefined &&
        (CURVE_IDS as readonly string[]).includes(snapshot.curve)
      ) {
        setCurveId(snapshot.curve as CurveId);
      }
      if (
        snapshot.value !== undefined &&
        Number.isInteger(snapshot.value) &&
        snapshot.value >= 0 &&
        snapshot.value <= MAX_EPOCH
      ) {
        setEpoch(snapshot.value);
      }
      const restoredStep = Math.min(
        MAX_EPOCH,
        Math.max(0, snapshot.stepCount),
      );
      trainEpochRef.current = restoredStep;
      setTrainEpoch(restoredStep);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progress]);

  function saveSnapshot(
    nextCurve: CurveId,
    nextEpoch: number,
    nextStepCount: number,
  ) {
    handleTrainedState({
      loss: curvePoint(nextCurve, nextEpoch).validationLoss,
      stepCount: nextStepCount,
      value: nextEpoch,
      curve: nextCurve,
    });
  }

  function chooseCurve(next: CurveId) {
    setCurveId(next);
    setPlaying(false);
    trainEpochRef.current = 0;
    setTrainEpoch(0);
    saveSnapshot(next, epoch, 0);
  }

  function handleEpochChange(value: number) {
    setEpoch(value);
    saveSnapshot(curveId, value, trainEpochRef.current);
  }

  function resetTrain() {
    setPlaying(false);
    trainEpochRef.current = 0;
    setTrainEpoch(0);
  }

  function handleResetTrain() {
    resetTrain();
    saveSnapshot(curveId, epoch, 0);
  }

  function trainOneStep() {
    const next = Math.min(MAX_EPOCH, trainEpochRef.current + 1);
    trainEpochRef.current = next;
    setTrainEpoch(next);
    saveSnapshot(curveId, epoch, next);
    if (next >= MAX_EPOCH) {
      setPlaying(false);
    }
  }

  // Jump to End, Phase 4 Step 4.1: run to the last epoch of the
  // chosen curve.
  function jumpToEnd() {
    setPlaying(false);
    trainEpochRef.current = MAX_EPOCH;
    setTrainEpoch(MAX_EPOCH);
    saveSnapshot(curveId, epoch, MAX_EPOCH);
  }

  function pointCards(current: CurvePoint) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Epoch ${current.epoch} of ${MAX_EPOCH}`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Train loss: ${fmt(current.trainLoss)}`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Validation loss: ${fmt(current.validationLoss)}`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Gap, validation minus train: ${fmt(current.gap)}`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Train change from previous epoch: ${fmtChange(current.trainChange)}`}
        </p>
        <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Validation change from previous epoch: ${fmtChange(current.validationChange)}`}
        </p>
      </div>
    );
  }

  function diagnosisCard(headline: string, explanation: string, nextAction: string) {
    return (
      <div className="mt-4 rounded-lg border border-border bg-surface-raised px-4 py-3">
        <p className="font-semibold text-foreground" role="status">
          {`Diagnosis: ${headline}`}
        </p>
        <p className="mt-1 text-base leading-7 text-muted">{explanation}</p>
        <p className="mt-1 text-base leading-7 text-foreground">
          {`What to change next: ${nextAction}`}
        </p>
      </div>
    );
  }

  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Four shapes, four different stories</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          A loss curve plots loss against epoch. Train loss is the
          error on data the model learns from, validation loss is the
          error on held out data it has not learned from. Read the
          direction of both lines and the gap between them. Switch
          between the four shapes.
        </p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Curve shapes">
          {CURVES.map((curve) => (
            <Button
              key={curve.id}
              variant={dekhoCurve === curve.id ? "primary" : "secondary"}
              accent="dekho"
              aria-pressed={dekhoCurve === curve.id}
              onClick={() => setDekhoCurve(curve.id)}
            >
              {curve.title}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {dekhoInfo.reading}
        </p>
        <div className="mt-2">
          <CurveChart curveId={dekhoCurve} upToEpoch={MAX_EPOCH} markerEpoch={MAX_EPOCH} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Train loss at epoch 10: ${fmt(dekhoSummary.endTrainLoss)} (from ${fmt(dekhoSummary.startTrainLoss)}, ${fmtPercent(dekhoSummary.trainPercentChange)})`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Validation loss at epoch 10: ${fmt(dekhoSummary.endValidationLoss)} (from ${fmt(dekhoSummary.startValidationLoss)}, ${fmtPercent(dekhoSummary.validationPercentChange)})`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Lowest validation loss at epoch ${dekhoSummary.bestValidationEpoch}: ${fmt(dekhoSummary.bestValidationLoss)}`}
          </p>
          <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
            {`Validation rise from its lowest value to epoch 10: ${fmt(dekhoSummary.validationRiseFromBest)} (${fmtPercent(dekhoSummary.validationRiseFromBestPercent)})`}
          </p>
        </div>
        {diagnosisCard(
          dekhoDiagnosis.headline,
          dekhoDiagnosis.explanation,
          dekhoDiagnosis.nextAction,
        )}
      </div>
    ),
    khelo: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Switch the curve, scrub the epoch</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Choose a curve shape, then move the Epoch slider. Watch
          train loss, validation loss, the change from the previous
          epoch, and the diagnosis. On the overfitting curve, find
          where validation loss stops falling and starts rising.
        </p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Curve shapes">
          {CURVES.map((curve) => (
            <Button
              key={curve.id}
              variant={curveId === curve.id ? "primary" : "secondary"}
              accent="khelo"
              aria-pressed={curveId === curve.id}
              onClick={() => chooseCurve(curve.id)}
            >
              {curve.title}
            </Button>
          ))}
        </div>
        <div className="mt-2">
          <CurveChart curveId={curveId} upToEpoch={MAX_EPOCH} markerEpoch={epoch} />
        </div>
        <div className="mt-2 sm:max-w-[calc(50%-0.625rem)]">
          <Slider
            label="Epoch"
            min={0}
            max={MAX_EPOCH}
            step={1}
            value={epoch}
            accent="khelo"
            onChange={handleEpochChange}
          />
        </div>
        <KheloResetControls onResetAll={() => { setEpoch(0); setCurveId("falling"); setPlaying(false); trainEpochRef.current = 0; setTrainEpoch(0); saveSnapshot("falling", 0, 0); }} />
        <KheloGuide
          terms={[
            { term: "Epoch", meaning: "One full pass through the training data." },
            { term: "Train loss", meaning: "Error on data the model learns from." },
            { term: "Validation loss", meaning: "Error on held out data, the honest check." },
          ]}
          carryOver="Your curve and epoch carry into Samjho, Train Karo, and the Test Karo challenge."
        />
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current curve: ${info.title}, epoch ${epoch}`}
        </p>
        {pointCards(point)}
        {diagnosisCard(diagnosis.headline, diagnosis.explanation, diagnosis.nextAction)}
        <div className="mt-3 max-h-[38dvh] overflow-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Loss curve table, scrollable">
          <table className="w-full text-left text-sm">
            <caption className="px-4 py-3 text-left font-medium text-foreground">
              {`Train and validation loss at every epoch for the ${info.title} curve, computed from its formula`}
            </caption>
            <thead>
              <tr className="border-t border-border text-muted">
                <th scope="col" className="px-4 py-2 font-medium">Epoch</th>
                <th scope="col" className="px-4 py-2 font-medium">Train loss</th>
                <th scope="col" className="px-4 py-2 font-medium">Validation loss</th>
                <th scope="col" className="px-4 py-2 font-medium">Validation change</th>
              </tr>
            </thead>
            <tbody>
              {curveSeries(curveId).map((entry) => (
                <tr
                  key={entry.epoch}
                  className={`border-t border-border font-mono ${
                    entry.epoch === epoch
                      ? "bg-surface-raised font-semibold text-foreground"
                      : "text-muted"
                  }`}
                >
                  <td className="px-4 py-2">
                    {entry.epoch}
                    {entry.epoch === epoch ? " (current)" : ""}
                  </td>
                  <td className="px-4 py-2">{fmt(entry.trainLoss)}</td>
                  <td className="px-4 py-2">{fmt(entry.validationLoss)}</td>
                  <td className="px-4 py-2">{fmtChange(entry.validationChange)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),
    samjho: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Loss curves in one formula</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface px-3 py-3" aria-label="Try it here">
          <p className="col-span-2 text-sm font-semibold text-foreground">Try it here. The numbers below update at once.</p>
          <Slider label="Epoch" min={0} max={MAX_EPOCH} step={1} value={epoch} accent="samjho" onChange={handleEpochChange} />
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted sm:text-base">
          {LOSS_CURVE_SAMJHO_SENTENCES.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <FormulaPanel
            latex={"L_{\\text{train}}(e) \\text{ and } L_{\\text{val}}(e), \\quad \\Delta L(e) = L(e) - L(e-1)"}
            plain={`train loss at epoch ${epoch} = ${info.trainFormula.replaceAll("e", String(epoch))} = ${fmt(point.trainLoss)} on the ${info.title} curve`}
            liveValues={[
              { key: "epoch", label: "Epoch", value: epoch },
              { key: "train", label: "Train loss", value: point.trainLoss },
              { key: "validation", label: "Validation loss", value: point.validationLoss },
            ]}
          />
          <FormulaPanel
            latex={"\\text{gap}(e) = L_{\\text{val}}(e) - L_{\\text{train}}(e)"}
            plain={`validation loss at epoch ${epoch} = ${info.validationFormula.replaceAll("e", String(epoch))} = ${fmt(point.validationLoss)}, gap = ${fmt(point.validationLoss)} - ${fmt(point.trainLoss)} = ${fmt(point.gap)}`}
            liveValues={[
              { key: "gap", label: "Gap", value: point.gap },
              {
                key: "trainChange",
                label: "Train change",
                value: point.trainChange ?? 0,
              },
              {
                key: "validationChange",
                label: "Validation change",
                value: point.validationChange ?? 0,
              },
            ]}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
          {epoch === 0 ? "Epoch 0 is the start: not enough points yet for a change. Move the Epoch slider to see each change." : `Change from previous epoch at epoch ${epoch}: train ${fmtChange(point.trainChange)}, validation ${fmtChange(point.validationChange)}. On the overfitting curve, validation change turns positive at epoch 6. That is one epoch after its lowest loss.`}
        </p>
        {diagnosisCard(diagnosis.headline, diagnosis.explanation, diagnosis.nextAction)}
      </div>
    ),
    train: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">One epoch at a time</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          {`Step through the ${info.title} curve you chose in Khelo, one epoch at a time. The chart grows epoch by epoch and the diagnosis updates with it. On the overfitting curve, watch what happens after epoch 5.`}
        </p>
        <TrainGoal
          goal="Step the epoch forward and read the diagnosis at each point."
          method="epoch by epoch"
          lossName="validation loss"
          methodLine="Each step advances the epoch on the chosen curve, and the diagnosis updates."
          goalMet={trainEpoch >= MAX_EPOCH}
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
            atStart={trainEpoch === 0}
            atEnd={trainEpoch >= MAX_EPOCH}
            onSpeedChange={setSpeed}
          />
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground sm:text-base" role="status">
          {`Epoch ${trainEpoch} of ${MAX_EPOCH} on the ${info.title} curve.${
            trainEpoch === MAX_EPOCH
              ? " That is the last epoch. Reset to start to run it again, or choose another curve in Khelo."
              : " Press Step or Play for the next epoch."
          }`}
        </p>
        <div className="mt-2">
          <CurveChart curveId={curveId} upToEpoch={trainEpoch} markerEpoch={trainEpoch} />
        </div>
        {pointCards(trainPoint)}
        {diagnosisCard(
          trainDiagnosis.headline,
          trainDiagnosis.explanation,
          trainDiagnosis.nextAction,
        )}
        <div className="mt-3">
          <LossChart
            lossHistory={trainHistory}
            currentStep={trainEpoch}
            status={`Train loss by epoch on the ${info.title} curve, up to epoch ${trainEpoch} of ${MAX_EPOCH}. Validation loss now is ${fmt(trainPoint.validationLoss)}.`}
            lossLabel="Train loss"
            stepLabel="Epoch"
            firstStep={0}
          />
        </div>
        <div className="mt-3">
          <HistoryStrip
            title="History strip"
            caption="Last epochs of the chosen curve in this run. There are no model parameters in this mini-lab, so the strip shows validation loss and the gap beside the train loss change"
            stepLabel="Epoch"
            parameterLabel="Validation loss and gap (no model parameters)"
            parameterChangeLabel="Validation change"
            lossLabel="Train loss"
            rows={curveSeries(curveId)
              .slice(0, trainEpoch + 1)
              .map((entry) => ({
                step: entry.epoch,
                parameters: `validation loss ${formatHistoryNumber(entry.validationLoss)}, gap ${formatHistoryNumber(entry.gap)}`,
                parameterChange:
                  entry.validationChange === null
                    ? "starting epoch"
                    : `validation ${formatHistoryNumber(entry.validationChange, 4, true)}`,
                loss: entry.trainLoss,
                lossChange: entry.trainChange,
              }))}
            emptyText="No epochs yet."
          />
        </div>
      </div>
    ),
    test: (
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">Test what you learned</h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Answer 4 quiz questions, then check the challenge. The
          challenge reads the curve and epoch you set in the Khelo
          step.
        </p>
        <p className="mt-2 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-sm text-foreground">
          {`Current choice from Khelo: ${info.title} curve at epoch ${epoch}. Train loss ${fmt(point.trainLoss)}, validation loss ${fmt(point.validationLoss)}.`}
        </p>
        <div className="mt-3">
          <QuizEngine questions={LOSS_CURVE_QUIZ} bestScore={getLabProgress(progress, LAB_ID).bestQuizScore} lastScore={getLabProgress(progress, LAB_ID).lastQuizScore ?? null} onComplete={handleQuizComplete} />
        </div>
        <div className="mt-3">
          <ChallengePanel
            challenges={[LOSS_CURVE_CHALLENGE]}
            labState={{
              loss: point.validationLoss,
              value: challengeValue(curveId, epoch),
              stepCount: trainEpoch,
            }}
            stateSummary={`Curve set in Khelo: ${info.title} at epoch ${epoch}, validation loss ${fmt(point.validationLoss)}.`}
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
      title="How to Read a Loss Curve"
      tagline="Falling, flat, rising, or splitting apart. The shape of the curve tells you what to change next."
      steps={steps}
      initialStep={initialStep}
      completedSteps={getLabProgress(progress, LAB_ID).completedSteps}
      onStepComplete={handleStepComplete}
      onStepChange={handleStepChange}
      storageFailed={storageFailed}
    />
  );
}
