"use client";

/**
 * LossChart, Phase 1 Step 1.3.
 *
 * A small D3 line chart of the loss history, using the Phase 0 chart
 * colours. It renders an empty state instead of crashing when there is
 * no history yet, marks the best loss and the current step when they are
 * known, and always shows the plain text status alongside the chart.
 */

import { useMemo } from "react";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";
import { min as d3Min } from "d3-array";
import { motion } from "framer-motion";

import { CHART_COLORS } from "@/lib/design-tokens";

export interface LossChartProps {
  lossHistory: number[];
  currentStep?: number;
  bestLoss?: number;
  status?: string;
  width?: number;
  height?: number;
}

const MARGIN = { top: 16, right: 16, bottom: 32, left: 48 };

export function LossChart({
  lossHistory,
  currentStep,
  bestLoss,
  status,
  width = 560,
  height = 240,
}: LossChartProps) {
  const innerWidth = width - MARGIN.left - MARGIN.right;
  const innerHeight = height - MARGIN.top - MARGIN.bottom;

  const best = useMemo(() => {
    if (lossHistory.length === 0) {
      return null;
    }
    if (typeof bestLoss === "number") {
      return bestLoss;
    }
    return d3Min(lossHistory) ?? null;
  }, [lossHistory, bestLoss]);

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
    const path = generator(lossHistory) ?? "";
    const bestIndex = best === null ? -1 : lossHistory.indexOf(best);
    return { path, xScale, yScale, bestIndex };
  }, [lossHistory, best, innerWidth, innerHeight]);

  if (lossHistory.length === 0 || !chart) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="rounded-lg border border-border bg-surface px-4 py-6"
        role="img"
        aria-label="Loss chart, no training data yet"
      >
        <p className="text-sm font-medium text-foreground">
          No training data yet.
        </p>
        <p className="mt-1 text-sm text-muted">
          Press Step or Play to run the first training step.
        </p>
        {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
      </motion.div>
    );
  }

  const lastIndex = lossHistory.length - 1;
  const lastLoss = lossHistory[lastIndex];
  const bestPoint =
    chart.bestIndex >= 0
      ? {
          x: chart.xScale(chart.bestIndex),
          y: chart.yScale(lossHistory[chart.bestIndex]),
        }
      : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block max-w-full rounded-lg border border-border bg-surface"
        role="img"
        aria-label={`Loss chart with ${lossHistory.length} training steps`}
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
        {bestPoint ? (
          <circle
            data-testid="best-loss-marker"
            cx={bestPoint.x}
            cy={bestPoint.y}
            r={6}
            fill={CHART_COLORS.series[4]}
            stroke="#0a0f1e"
            strokeWidth={2}
          />
        ) : null}
        <circle
          data-testid="current-step-marker"
          cx={chart.xScale(lastIndex)}
          cy={chart.yScale(lastLoss)}
          r={6}
          fill={CHART_COLORS.loss}
          stroke="#0a0f1e"
          strokeWidth={2}
        />
        <text
          x={MARGIN.left + innerWidth / 2}
          y={height - 6}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
        >
          Training step
        </text>
        <text
          x={14}
          y={MARGIN.top + innerHeight / 2}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
          transform={`rotate(-90 14 ${MARGIN.top + innerHeight / 2})`}
        >
          Loss
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {best !== null ? <span>{`Best loss: ${best.toFixed(2)}`}</span> : null}
        {typeof currentStep === "number" ? (
          <span>{`Current step: ${currentStep}`}</span>
        ) : null}
        <span>Best marker is green, current step marker is amber.</span>
      </div>
      {status ? (
        <p className="mt-2 text-sm text-muted" role="status">
          {status}
        </p>
      ) : null}
    </motion.div>
  );
}
