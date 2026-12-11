import { useId, type CSSProperties } from "react";

import { formatNumber } from "@/lib/lab/format-number";

import { STEP_ACCENTS, type StepId } from "@/lib/design-tokens";

export interface SliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  accent?: StepId;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function Slider({
  label,
  min,
  max,
  step,
  value,
  accent = "dekho",
  disabled = false,
  onChange,
}: SliderProps) {
  const sliderId = useId();
  const sliderStyle: CSSProperties = {
    "--slider-accent": STEP_ACCENTS[accent].color,
  } as CSSProperties;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-4">
        <label
          htmlFor={sliderId}
          className="text-sm font-medium text-foreground"
        >
          {label}
        </label>
        <output
          htmlFor={sliderId}
          className="rounded-md border border-border bg-surface-raised px-2 py-0.5 font-mono text-sm text-foreground"
        >
          {formatNumber(value)}
        </output>
      </div>
      <input
        id={sliderId}
        type="range"
        className="lab-slider"
        data-accent={accent}
        style={sliderStyle}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="-mt-1 flex justify-between text-xs leading-4 text-muted">
        <span>{formatNumber(min)}</span>
        <span>{formatNumber(max)}</span>
      </div>
    </div>
  );
}
