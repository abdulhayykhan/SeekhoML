"use client";

/**
 * FormulaPanel, Phase 1 Step 1.3.
 *
 * Renders a formula with KaTeX and shows the live values underneath, so
 * the numbers change as the learner moves a slider or trains the model.
 * When KaTeX cannot parse the latex, the panel falls back to the plain
 * text instead of crashing or showing a broken formula.
 */

import katex from "katex";

import { formatNumber } from "@/lib/lab/format-number";

export interface LiveValue {
  key: string;
  label: string;
  value: number;
}

export interface FormulaPanelProps {
  latex: string;
  plain: string;
  liveValues?: LiveValue[];
}

export function FormulaPanel({ latex, plain, liveValues = [] }: FormulaPanelProps) {
  let rendered: string | null = null;
  try {
    rendered = katex.renderToString(latex, {
      throwOnError: true,
      displayMode: true,
    });
  } catch {
    rendered = null;
  }

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-3">
      {rendered ? (
        <>
          <span
            aria-hidden="true"
            data-testid="formula-katex"
            className="block overflow-x-auto text-base text-foreground sm:text-lg"
            dangerouslySetInnerHTML={{ __html: rendered }}
          />
          <p className="mt-2 font-mono text-sm text-muted">{plain}</p>
        </>
      ) : (
        <p data-testid="formula-fallback" className="font-mono text-base text-foreground">
          {plain}
        </p>
      )}
      {liveValues.length > 0 ? (
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {liveValues.map((item) => (
            <div
              key={item.key}
              className="rounded-lg border border-border bg-surface-raised px-3 py-2"
            >
              <dt className="text-xs font-medium text-muted">{item.label}</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold text-foreground">
                {formatNumber(item.value, 2)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
