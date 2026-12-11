"use client";

/**
 * CompareMode, Phase 4 Step 4.4.
 *
 * Shared compare panel for the Linear Regression and Logistic
 * Regression Train steps. The learner picks two learning rates with
 * sliders or presets and runs both side by side on one chart with
 * two labelled curves and a legend. The runs come from
 * src/lib/lab/compare.ts through the caller onRun, which trains
 * fresh states from the same start on the current points through
 * the shared model module, step by step, to the lab step cap or the
 * step that diverges.
 *
 * This is a separate sandbox run. It does not change the trained
 * model, the challenge trained loss, or saved progress, and there
 * is no apply button. Changing a rate, or changing the points
 * (runKey), clears the old run so a stale curve is never read as
 * the current setting. Hovering, tapping, or clicking a point, or
 * moving the inspect slider, reads both values at that step. When
 * a diverged curve would flatten the chart, the chart top is
 * capped and the cap is stated; exact values always come from the
 * readout and summary, never from reading pixels.
 */

import { formatNumber } from "@/lib/lab/format-number";
import { memo, useId, useMemo, useState } from "react";
import { chartFitStyle } from "./chart-fit";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";

import { Button } from "@/components/ui/Button";
import { Slider } from "@/components/ui/Slider";
import { CHART_COLORS } from "@/lib/design-tokens";
import {
  compareValueAt,
  describeCompareRun,
  describeCompareTakeaway,
  formatCompareLoss,
  type CompareRun,
} from "@/lib/lab/compare";

export interface CompareModeProps {
  /** Name of the plotted value, MSE or log loss. */
  lossLabel: string;
  /** Starting point both runs share, for example "m = 0, c = 0". */
  startLabel: string;
  learningRateMin: number;
  learningRateMax: number;
  learningRateStep: number;
  defaultRateA: number;
  defaultRateB: number;
  presets: number[];
  /** Same step cap as the lab main run. */
  cap: number;
  /** Changes when the points change, clearing a stale run. */
  runKey: string;
  /** Train both rates from the same start on the current points. */
  onRun: (rateA: number, rateB: number) => [CompareRun, CompareRun];
}

const WIDTH = 560;
const HEIGHT = 240;
const MARGIN = { top: 16, right: 16, bottom: 32, left: 48 };
const CURVE_COLORS = [CHART_COLORS.series[0], CHART_COLORS.series[5]];

// Memoized: training steps in the main run re-render the lab, and
// the sandbox has no reason to re-render with them. Callers pass a
// stable onRun and presets so the memo can hold.
export const CompareMode = memo(function CompareMode({
  lossLabel,
  startLabel,
  learningRateMin,
  learningRateMax,
  learningRateStep,
  defaultRateA,
  defaultRateB,
  presets,
  cap,
  runKey,
  onRun,
}: CompareModeProps) {
  const sliderId = useId();
  const [rateA, setRateA] = useState(defaultRateA);
  const [rateB, setRateB] = useState(defaultRateB);
  const [runs, setRuns] = useState<[CompareRun, CompareRun] | null>(null);
  const [inspectStep, setInspectStep] = useState<number | null>(null);

  // New points make an old run stale. Drop it instead of leaving a
  // curve that was trained on different data.
  const [seenRunKey, setSeenRunKey] = useState(runKey);
  if (runKey !== seenRunKey) {
    setSeenRunKey(runKey);
    setRuns(null);
    setInspectStep(null);
  }

  function changeRate(which: "A" | "B", value: number) {
    if (which === "A") {
      setRateA(value);
    } else {
      setRateB(value);
    }
    setRuns(null);
    setInspectStep(null);
  }

  function runCompareNow() {
    setRuns(onRun(rateA, rateB));
    setInspectStep(null);
  }

  function resetCompare() {
    setRuns(null);
    setInspectStep(null);
  }

  const chart = useMemo(() => {
    if (!runs) {
      return null;
    }
    const maxStep = Math.max(runs[0].steps, runs[1].steps, 1);
    // Cap the top at the lower of the two peaks, so at least one
    // curve is drawn in full and a diverged curve cannot flatten
    // the other. The cap is stated in text under the chart.
    const peaks = runs.map((run) => Math.max(...run.losses, 0));
    const yMax = Math.max(Math.min(...peaks), 0.01) * 1.1;
    const capped = peaks.some((peak) => peak > yMax);
    const innerWidth = WIDTH - MARGIN.left - MARGIN.right;
    const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const xScale = scaleLinear()
      .domain([0, maxStep])
      .range([MARGIN.left, MARGIN.left + innerWidth]);
    const yScale = scaleLinear()
      .domain([0, yMax])
      .range([MARGIN.top + innerHeight, MARGIN.top]);
    const generator = d3Line<number>()
      .x((_, index) => xScale(index))
      .y((value) => yScale(Math.min(value, yMax)));
    return {
      maxStep,
      yMax,
      capped,
      xScale,
      yScale,
      paths: runs.map((run) => generator(run.losses) ?? ""),
    };
  }, [runs]);

  const readStep =
    runs && chart
      ? Math.min(inspectStep ?? chart.maxStep, chart.maxStep)
      : 0;

  function readoutText(): string {
    if (!runs) {
      return "";
    }
    const parts = runs.map((run) => {
      const at = compareValueAt(run, readStep);
      const ended = at.ended ? ` (ended at step ${run.steps})` : "";
      return `${run.label} ${lossLabel} ${formatCompareLoss(at.value)}${ended}`;
    });
    return `Step ${readStep}: ${parts.join(", ")}`;
  }

  return (
    <section
      aria-label="Compare two learning rates"
      className="rounded-lg border border-border bg-surface px-3 py-3"
    >
      <h3 className="text-lg font-semibold text-foreground">
        Compare two learning rates
      </h3>
      <p className="mt-2 text-base leading-7 text-muted">
        {`Run two settings side by side from the same start (${startLabel}) on the current points, up to the ${cap} step limit. This is a separate sandbox run: it does not change your trained model, your challenge loss, or your saved progress.`}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {(["A", "B"] as const).map((which) => (
          <div key={which}>
            <Slider
              label={`Compare learning rate ${which}`}
              min={learningRateMin}
              max={learningRateMax}
              step={learningRateStep}
              value={which === "A" ? rateA : rateB}
              accent="train"
              onChange={(value) => changeRate(which, value)}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <Button
                  key={preset}
                  variant="ghost"
                  accent="train"
                  aria-label={`Set ${which} to ${preset}`}
                  onClick={() => changeRate(which, preset)}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button accent="train" onClick={runCompareNow}>
          Run compare
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={runs === null}
          onClick={resetCompare}
        >
          Reset compare
        </Button>
      </div>
      {!runs || !chart ? (
        <p className="mt-4 text-base leading-7 text-muted">
          Pick two learning rates, then press Run compare to draw both
          loss curves on one chart.
        </p>
      ) : (
        <div className="mt-4">
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-foreground">
            {runs.map((run, index) => (
              <span key={run.label} className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-full border border-border"
                  style={{ backgroundColor: CURVE_COLORS[index] }}
                />
                {`${run.label}: learning rate ${formatNumber(run.learningRate)}`}
              </span>
            ))}
          </div>
          <div
            data-testid="compare-chart-frame"
            className="lab-chart-fit mt-2"
            style={chartFitStyle("28dvh", WIDTH, HEIGHT)}
          >
          <svg
            width={WIDTH}
            height={HEIGHT}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="block h-auto w-full max-w-full rounded-lg border border-border bg-surface"
            role="group"
            aria-label={`Compare chart, ${lossLabel} against training step. A is learning rate ${formatNumber(runs[0].learningRate)}, B is learning rate ${formatNumber(runs[1].learningRate)}. Hover or tap a point, or use the inspect slider, to read both values at a step.`}
          >
            <line
              x1={MARGIN.left}
              y1={HEIGHT - MARGIN.bottom}
              x2={WIDTH - MARGIN.right}
              y2={HEIGHT - MARGIN.bottom}
              stroke={CHART_COLORS.grid}
            />
            <line
              x1={MARGIN.left}
              y1={MARGIN.top}
              x2={MARGIN.left}
              y2={HEIGHT - MARGIN.bottom}
              stroke={CHART_COLORS.grid}
            />
            {runs.map((run, runIndex) => (
              <g key={run.label}>
                <path
                  data-testid={`compare-curve-${run.label.toLowerCase()}`}
                  d={chart.paths[runIndex]}
                  fill="none"
                  stroke={CURVE_COLORS[runIndex]}
                  strokeWidth={2}
                />
                {run.losses.map((value, step) => (
                  <circle
                    key={step}
                    data-testid={`compare-point-${run.label.toLowerCase()}`}
                    cx={chart.xScale(step)}
                    cy={chart.yScale(Math.min(value, chart.yMax))}
                    r={step === readStep ? 6 : 3}
                    fill={CURVE_COLORS[runIndex]}
                    stroke="#0a0f1e"
                    strokeWidth={1}
                    className="cursor-pointer"
                    onMouseEnter={() => setInspectStep(step)}
                    onClick={() => setInspectStep(step)}
                  >
                    <title>
                      {`Step ${step}: ${run.label} ${lossLabel} ${formatCompareLoss(value)}`}
                    </title>
                  </circle>
                ))}
              </g>
            ))}
            <text
              x={MARGIN.left + (WIDTH - MARGIN.left - MARGIN.right) / 2}
              y={HEIGHT - 6}
              textAnchor="middle"
              fontSize={12}
              fill={CHART_COLORS.axis}
            >
              Training step
            </text>
            <text
              x={14}
              y={HEIGHT / 2}
              textAnchor="middle"
              fontSize={12}
              fill={CHART_COLORS.axis}
              transform={`rotate(-90 14 ${HEIGHT / 2})`}
            >
              {lossLabel}
            </text>
          </svg>
          </div>
          {chart.capped ? (
            <p className="mt-2 text-sm text-muted">
              {`The chart top is capped at ${lossLabel} ${formatCompareLoss(chart.yMax)} so the lower curve stays readable. Exact values are in the readout and summary below.`}
            </p>
          ) : null}
          <p
            className="mt-2 font-mono text-sm text-foreground"
            data-testid="compare-readout"
            aria-live="polite"
          >
            {readoutText()}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <label htmlFor={sliderId} className="text-sm text-muted">
              Inspect compare step
            </label>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={chart.maxStep}
              step={1}
              value={readStep}
              onChange={(event) =>
                setInspectStep(Number(event.target.value))
              }
              className="min-h-11 flex-1 accent-amber-400"
            />
          </div>
          <p className="mt-1 text-sm text-muted">
            Hover or tap a point, or move the slider, to read both
            values at any step.
          </p>
          <ul className="mt-3 space-y-1 text-base leading-7 text-foreground">
            {runs.map((run) => (
              <li key={run.label}>
                {describeCompareRun(run, lossLabel, cap)}
              </li>
            ))}
          </ul>
          <p
            className="mt-3 text-base leading-7 text-foreground"
            data-testid="compare-takeaway"
          >
            {describeCompareTakeaway(runs[0], runs[1], lossLabel)}
          </p>
        </div>
      )}
    </section>
  );
});
