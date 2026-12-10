"use client";

/**
 * Draggable ScatterPlot, Phase 1 Step 1.3.
 *
 * D3 builds the scales and the axes, Canvas draws the points so dragging
 * stays fast, and an SVG path draws the fitted line when one is given.
 * Pointer events cover mouse and touch: dragging a point calls
 * onPointMove with the new coordinates, pressing empty space calls
 * onPointAdd. The plot never crashes when the canvas context is
 * unavailable, which is the case in the jsdom test environment.
 */

import { useEffect, useMemo, useRef } from "react";
import { scaleLinear } from "d3-scale";
import { axisBottom, axisLeft } from "d3-axis";
import { select } from "d3-selection";
import { line as d3Line } from "d3-shape";
import { motion } from "framer-motion";

import { CHART_COLORS, STEP_ACCENTS } from "@/lib/design-tokens";

export interface ScatterPoint {
  x: number;
  y: number;
}

export interface ScatterPlotProps {
  points: ScatterPoint[];
  xDomain: [number, number];
  yDomain: [number, number];
  line?: (x: number) => number;
  onPointMove?: (index: number, point: ScatterPoint) => void;
  onPointAdd?: (point: ScatterPoint) => void;
  draggable?: boolean;
  ariaLabel?: string;
  width?: number;
  height?: number;
}

const MARGIN = { top: 16, right: 16, bottom: 32, left: 40 };
const HIT_RADIUS_PX = 16;
const POINT_RADIUS_PX = 7;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ScatterPlot({
  points,
  xDomain,
  yDomain,
  line,
  onPointMove,
  onPointAdd,
  draggable = true,
  ariaLabel = "Scatter plot",
  width = 560,
  height = 360,
}: ScatterPlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const xAxisRef = useRef<SVGGElement>(null);
  const yAxisRef = useRef<SVGGElement>(null);
  const dragRef = useRef<{
    index: number | null;
    moved: boolean;
    pendingAdd: ScatterPoint | null;
  }>({ index: null, moved: false, pendingAdd: null });

  const innerWidth = width - MARGIN.left - MARGIN.right;
  const innerHeight = height - MARGIN.top - MARGIN.bottom;

  const xScale = useMemo(
    () =>
      scaleLinear()
        .domain(xDomain)
        .range([MARGIN.left, MARGIN.left + innerWidth]),
    [xDomain, innerWidth],
  );
  const yScale = useMemo(
    () =>
      scaleLinear()
        .domain(yDomain)
        .range([MARGIN.top + innerHeight, MARGIN.top]),
    [yDomain, innerHeight],
  );

  useEffect(() => {
    if (xAxisRef.current) {
      select(xAxisRef.current).call(axisBottom(xScale).ticks(5));
    }
    if (yAxisRef.current) {
      select(yAxisRef.current).call(axisLeft(yScale).ticks(5));
    }
  }, [xScale, yScale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    context.clearRect(0, 0, width, height);
    for (const point of points) {
      const px = xScale(point.x);
      const py = yScale(point.y);
      context.beginPath();
      context.arc(px, py, POINT_RADIUS_PX, 0, Math.PI * 2);
      context.fillStyle = STEP_ACCENTS.khelo.color;
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = "#ffffff";
      context.stroke();
    }
  }, [points, xScale, yScale, width, height]);

  const linePath = useMemo(() => {
    if (!line) {
      return null;
    }
    const samples: { x: number; y: number }[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i += 1) {
      const x = xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / steps;
      samples.push({ x, y: line(x) });
    }
    const generator = d3Line<{ x: number; y: number }>()
      .x((d) => xScale(d.x))
      .y((d) => yScale(d.y));
    return generator(samples) ?? null;
  }, [line, xDomain, xScale, yScale]);

  function toData(clientX: number, clientY: number): ScatterPoint {
    const rect = containerRef.current?.getBoundingClientRect();
    const left = rect && rect.width > 0 ? rect.left : 0;
    const top = rect && rect.height > 0 ? rect.top : 0;
    return {
      x: clamp(xScale.invert(clientX - left), xDomain[0], xDomain[1]),
      y: clamp(yScale.invert(clientY - top), yDomain[0], yDomain[1]),
    };
  }

  function nearestPointIndex(point: ScatterPoint): number | null {
    let best: number | null = null;
    let bestDistance = HIT_RADIUS_PX;
    points.forEach((candidate, index) => {
      const dx = xScale(candidate.x) - xScale(point.x);
      const dy = yScale(candidate.y) - yScale(point.y);
      const distance = Math.hypot(dx, dy);
      if (distance <= bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    return best;
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const point = toData(event.clientX, event.clientY);
    const index = nearestPointIndex(point);
    if (draggable && index !== null) {
      dragRef.current = { index, moved: false, pendingAdd: null };
    } else {
      dragRef.current = { index: null, moved: false, pendingAdd: point };
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag.index === null) {
      drag.moved = true;
      return;
    }
    drag.moved = true;
    const point = toData(event.clientX, event.clientY);
    onPointMove?.(drag.index, point);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    dragRef.current = { index: null, moved: false, pendingAdd: null };
    if (drag.index !== null) {
      return;
    }
    if (!drag.moved && drag.pendingAdd && onPointAdd) {
      const point = toData(event.clientX, event.clientY);
      onPointAdd(point);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`${ariaLabel}, ${points.length} points`}
        data-testid="scatter-plot"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{ touchAction: "none", position: "relative", width, height }}
        className="max-w-full overflow-hidden rounded-lg border border-border bg-surface"
      >
        <svg
          width={width}
          height={height}
          className="block max-w-full"
          style={{ color: CHART_COLORS.axis }}
          aria-hidden="true"
        >
          <g
            ref={xAxisRef}
            transform={`translate(0, ${MARGIN.top + innerHeight})`}
          />
          <g ref={yAxisRef} transform={`translate(${MARGIN.left}, 0)`} />
          {linePath ? (
            <path
              data-testid="scatter-line"
              d={linePath}
              fill="none"
              stroke={STEP_ACCENTS.khelo.color}
              strokeWidth={2}
            />
          ) : null}
          <text
            x={MARGIN.left + innerWidth / 2}
            y={height - 4}
            textAnchor="middle"
            fontSize={12}
            fill={CHART_COLORS.axis}
          >
            x
          </text>
          <text
            x={12}
            y={MARGIN.top + innerHeight / 2}
            textAnchor="middle"
            fontSize={12}
            fill={CHART_COLORS.axis}
            transform={`rotate(-90 12 ${MARGIN.top + innerHeight / 2})`}
          >
            y
          </text>
        </svg>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          aria-hidden="true"
          style={{ position: "absolute", inset: 0 }}
        />
      </div>
      <p className="mt-2 text-sm text-muted">
        <span className="font-medium text-foreground">{`${points.length} points`}</span>
        {draggable
          ? ". Drag a point to move it, or tap empty space to add a point."
          : ". Dragging is off for this plot."}
      </p>
    </motion.div>
  );
}
