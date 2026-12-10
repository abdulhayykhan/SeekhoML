"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Slider } from "@/components/ui/Slider";
import {
  CHART_COLORS,
  LAB_COLORS,
  STEP_ACCENTS,
  STEP_ORDER,
} from "@/lib/design-tokens";

const THEME_SWATCHES = [
  { label: "Background", value: LAB_COLORS.background },
  { label: "Surface", value: LAB_COLORS.surface },
  { label: "Surface raised", value: LAB_COLORS.surfaceRaised },
  { label: "Border", value: LAB_COLORS.border },
  { label: "Text", value: LAB_COLORS.text },
  { label: "Muted text", value: LAB_COLORS.mutedText },
] as const;

const SAMPLE_BARS = [42, 68, 55, 80, 64, 92];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12 first:mt-0">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Swatch({ label, value }: { label: string; value: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="h-16 w-full" style={{ background: value }} />
      <div className="px-3 py-2.5">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 font-mono text-xs text-muted">{value}</p>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  const [sampleValue, setSampleValue] = useState(0.3);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-background px-6 py-12 text-foreground">
      <header className="border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-dekho">
          SeekhoML
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Design system
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          The locked dark lab theme for SeekhoML. One accent per step, shared
          button, card, and slider styles, and one chart palette. Later labs
          reuse these tokens instead of inventing new colours.
        </p>
      </header>

      <div className="py-10">
        <Section
          title="Theme"
          description="Dark lab surfaces, text, and borders. Text on background and on surface both pass a comfortable contrast."
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {THEME_SWATCHES.map((swatch) => (
              <Swatch
                key={swatch.label}
                label={swatch.label}
                value={swatch.value}
              />
            ))}
          </div>
        </Section>

        <Section
          title="Step accents"
          description="Every lab step has one accent colour, used for its buttons, sliders, and highlights."
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {STEP_ORDER.map((step) => (
              <div
                key={step}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div
                  className="h-16 w-full"
                  style={{ background: STEP_ACCENTS[step].color }}
                />
                <div className="px-3 py-2.5">
                  <p className="text-sm font-medium text-foreground">
                    {STEP_ACCENTS[step].label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {STEP_ACCENTS[step].color}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Buttons"
          description="Primary buttons use the step accent. Secondary and ghost stay neutral until hover."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button accent="dekho">Primary button</Button>
            <Button accent="train" variant="secondary">
              Secondary button
            </Button>
            <Button variant="ghost">Ghost button</Button>
            <Button accent="test" disabled>
              Disabled button
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {STEP_ORDER.map((step) => (
              <Button key={step} accent={step}>
                {STEP_ACCENTS[step].label} accent
              </Button>
            ))}
          </div>
        </Section>

        <Section
          title="Cards"
          description="Cards sit on the surface colour with a soft border and roomy padding."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Sample card">
              <p className="text-sm leading-6 text-muted">
                This is the shared card style. Labs use it for playgrounds,
                formulas, loss curves, and quiz panels.
              </p>
              <div className="mt-4">
                <Button accent="khelo" variant="secondary">
                  Card action
                </Button>
              </div>
            </Card>
            <Card title="Chart series">
              <div className="flex items-end gap-2" aria-hidden="true">
                {SAMPLE_BARS.map((height, index) => (
                  <div
                    key={index}
                    className="w-full rounded-t-md"
                    style={{
                      height: `${height * 1.2}px`,
                      background: CHART_COLORS.series[index],
                    }}
                  />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {CHART_COLORS.series.map((color, index) => (
                  <span
                    key={color}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: color }}
                    />
                    Series {index + 1}
                  </span>
                ))}
              </div>
            </Card>
          </div>
        </Section>

        <Section
          title="Sliders"
          description="Sliders use the step accent for the thumb and track, with the live value shown beside the label."
        >
          <Card>
            <Slider
              label="Sample slider"
              min={0}
              max={1}
              step={0.1}
              value={sampleValue}
              accent="dekho"
              onChange={setSampleValue}
            />
          </Card>
        </Section>
      </div>
    </main>
  );
}
