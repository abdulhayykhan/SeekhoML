"use client";

/**
 * LossChart, Phase 1 Step 1.3, upgraded in Phase 4 Step 4.2.
 *
 * A small D3 line chart of one plotted loss history, shared by every
 * lab that plots a loss. Hovering, tapping, or clicking a point
 * reads its exact step and value, and a slider below the chart does
 * the same job for keyboard and touch users without adding one tab
 * stop per point. The green marker is the minimum of the current
 * history, labelled with its step and value, and the status line
 * under the chart reads the trend in plain English. Both come from
 * the shared helpers in src/lib/lab/loss-status.ts, reading the
 * exact history the caller plotted, so a reset or a new run can
 * never leave a stale best marker or readout behind.
 *
 * Audit fix pass group 4, finding 10: the svg is h-auto w-full
 * inside a dvh-capped frame whose width follows the chart aspect
 * ratio, so it fills the frame on phones with no letterbox bands
 * and never takes the whole viewport height.
 */

import { useId, useMemo, useState } from "react";
import { chartFitStyle } from "@/components/lab/chart-fit";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";
import { motion } from "framer-motion";

import { CHART_COLORS } from "@/lib/design-tokens";
import {
  bestLossPoint,
  describeLossCurveStatus,
} from "@/lib/lab/loss-status";

export interface LossChartProps {
  lossHistory: number[];
  currentStep?: number;
  /** Extra context line from the caller, shown under the status. */
  status?: string;
  /** Name of the plotted value, for example MSE or WCSS. */
  lossLabel?: string;
  /** Name of one x step, for example Step, Epoch, or Degree. */
  stepLabel?: string;
  /** Step number of the first history entry, 1 unless it includes 0. */
  firstStep?: number;
  /** Decimal places for values in the readout and labels. */
  decimals?: number;
  /** Legend wording for the best marker, when Best is not honest. */
  bestLabel?: string;
  /** Honest trend wording overrides, see loss-status.ts. */
  phrases?: {
    falling?: string;
    slowly?: string;
    stalled?: string;
    rising?: string;
  };
  width?: number;
  height?: number;
}

const MARGIN = { top: 16, right: 16, bottom: 32, left: 48 };

export function LossChart({
  lossHistory,
  currentStep,
  status,
  lossLabel = "Loss",
  stepLabel = "Step",
  firstStep = 1,
  decimals = 4,
  bestLabel,
  phrases,
  width = 560,
  height = 240,
}: LossChartProps) {
  const innerWidth = width - MARGIN.left - MARGIN.right;
  const innerHeight = height - MARGIN.top - MARGIN.bottom;
  const sliderId = useId();

  // The point being read. Null means the latest point. When the
  // history shrinks, a reset or a new run has replaced it, so the
  // old selection is dropped instead of pointing at a stale step.
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [seenLength, setSeenLength] = useState(lossHistory.length);
  if (lossHistory.length !== seenLength) {
    setSeenLength(lossHistory.length);
    if (lossHistory.length < seenLength) {
      setSelectedIndex(null);
    }
  }

  const best = useMemo(
    () => bestLossPoint(lossHistory, firstStep),
    [lossHistory, firstStep],
  );
  const statusLine = describeLossCurveStatus(lossHistory, {
    lossLabel,
    stepLabel: stepLabel.toLowerCase(),
    firstStep,
    decimals,
    phrases,
  });
  const fmt = (value: number) => value.toFixed(decimals);
  const resolvedBestLabel =
    bestLabel ?? (lossLabel === "Loss" ? "Best loss" : `Best ${lossLabel}`);

  const chart = useMemo(() => {
    if (lossHistory.length === 0) {
      return null;
    }
    const maxLoss = Math.max(...lossHistory, 1);
    const xScale = scaleLinear()
      .domain([0, Math.max(lossHistory.length - 1, 1)])
      .range([MARGIN.left, MARGIN.left + innerWidth]);
    const yScale = scaleLinear()
      .domain([0, maxLoss * 1.1])
      .range([MARGIN.top + innerHeight, MARGIN.top]);
    const generator = d3Line<number>()
      .x((_, index) => xScale(index))
      .y((value) => yScale(value));
    return { path: generator(lossHistory) ?? "", xScale, yScale };
  }, [lossHistory, innerWidth, innerHeight]);

  if (lossHistory.length === 0 || !chart || best === null) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="rounded-lg border border-border bg-surface px-4 py-4"
        role="region"
        aria-label={`${lossLabel} chart, no training data yet`}
      >
        <p className="text-sm font-medium text-foreground">
          No training data yet.
        </p>
        <p className="mt-1 text-sm text-muted">
          Press Step or Play to run the first training step.
        </p>
        <p className="mt-3 text-sm text-muted" data-testid="loss-status">
          {statusLine.text}
        </p>
        {status ? <p className="mt-1 text-sm text-muted">{status}</p> : null}
      </motion.div>
    );
  }

  const lastIndex = lossHistory.length - 1;
  const readIndex =
    selectedIndex !== null && selectedIndex <= lastIndex
      ? selectedIndex
      : lastIndex;
  const readStep = firstStep + readIndex;
  const readValue = lossHistory[readIndex];
  const axisLabel = stepLabel === "Step" ? "Training step" : stepLabel;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div
        data-testid="loss-chart-frame"
        className="lab-chart-fit"
        style={chartFitStyle("30dvh", width, height)}
      >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full max-w-full rounded-lg border border-border bg-surface"
        role="region"
        aria-label={`${lossLabel} chart with ${lossHistory.length} points. ${resolvedBestLabel} ${fmt(best.value)} at ${stepLabel.toLowerCase()} ${best.step}. Hover or tap a point, or use the inspect slider, to read any ${stepLabel.toLowerCase()}.`}
      >
        <line
          x1={MARGIN.left}
          y1={MARGIN.top + innerHeight}
          x2={MARGIN.left + innerWidth}
          y2={MARGIN.top + innerHeight}
          stroke={CHART_COLORS.grid}
        />
        <line
          x1={MARGIN.left}
          y1={MARGIN.top}
          x2={MARGIN.left}
          y2={MARGIN.top + innerHeight}
          stroke={CHART_COLORS.grid}
        />
        <path
          data-testid="loss-line"
          d={chart.path}
          fill="none"
          stroke={CHART_COLORS.loss}
          strokeWidth={2}
        />
        {lossHistory.map((value, index) => (
          <circle
            key={firstStep + index}
            data-testid="loss-point"
            cx={chart.xScale(index)}
            cy={chart.yScale(value)}
            r={index === readIndex ? 7 : 5}
            fill={CHART_COLORS.loss}
            stroke="#0a0f1e"
            strokeWidth={2}
            className="cursor-pointer"
            onMouseEnter={() => setSelectedIndex(index)}
            onClick={() => setSelectedIndex(index)}
          >
            <title>
              {`${stepLabel} ${firstStep + index}: ${lossLabel} ${fmt(value)}`}
            </title>
          </circle>
        ))}
        <circle
          data-testid="best-loss-marker"
          cx={chart.xScale(best.index)}
          cy={chart.yScale(best.value)}
          r={9}
          fill="none"
          stroke={CHART_COLORS.series[4]}
          strokeWidth={3}
          pointerEvents="none"
        >
          <title>
            {`${resolvedBestLabel} marker, ${fmt(best.value)} at ${stepLabel.toLowerCase()} ${best.step}`}
          </title>
        </circle>
        <circle
          data-testid="current-step-marker"
          cx={chart.xScale(lastIndex)}
          cy={chart.yScale(lossHistory[lastIndex])}
          r={6}
          fill={CHART_COLORS.loss}
          stroke="#0a0f1e"
          strokeWidth={2}
          pointerEvents="none"
        />
        <text
          x={MARGIN.left + innerWidth / 2}
          y={height - 6}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
        >
          {axisLabel}
        </text>
        <text
          x={14}
          y={MARGIN.top + innerHeight / 2}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
          transform={`rotate(-90 14 ${MARGIN.top + innerHeight / 2})`}
        >
          {lossLabel}
        </text>
      </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>
          {`${resolvedBestLabel}: ${fmt(best.value)} at ${stepLabel.toLowerCase()} ${best.step} (green ring)`}
        </span>
        {typeof currentStep === "number" ? (
          <span>{`Current ${stepLabel.toLowerCase()}: ${currentStep}`}</span>
        ) : null}
      </div>
      <p
        className="mt-2 font-mono text-sm text-foreground"
        data-testid="loss-readout"
        aria-live="polite"
      >
        {`${stepLabel} ${readStep}: ${lossLabel} ${fmt(readValue)}`}
        {readIndex === best.index ? " (best so far)" : ""}
      </p>
      {lossHistory.length > 1 ? (
        <div className="mt-1 flex items-center gap-3">
          <label htmlFor={sliderId} className="text-sm text-muted">
            {`Inspect ${stepLabel.toLowerCase()}`}
          </label>
          <input
            id={sliderId}
            type="range"
            min={firstStep}
            max={firstStep + lastIndex}
            step={1}
            value={readStep}
            onChange={(event) =>
              setSelectedIndex(Number(event.target.value) - firstStep)
            }
            className="min-h-11 flex-1 accent-amber-400"
          />
        </div>
      ) : null}
      <p className="mt-1 text-sm text-muted">
        {`Hover or tap a point, or move the slider, to read any ${stepLabel.toLowerCase()}.`}
      </p>
      <p className="mt-2 text-sm text-foreground" data-testid="loss-status">
        {statusLine.text}
      </p>
      {status ? (
        <p className="mt-1 text-sm text-muted" role="status">
          {status}
        </p>
      ) : null}
    </motion.div>
  );
}
