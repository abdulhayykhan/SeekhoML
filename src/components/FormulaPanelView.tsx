/**
 * FormulaPanelView, audit fix pass group 6.
 *
 * The KaTeX-free shell of the formula panel: container, plain text,
 * and live values. FormulaPanel renders this immediately with the
 * plain text while the KaTeX chunk loads, and FormulaPanelKatex
 * renders it with the typeset formula once that chunk arrives, so
 * the live numbers never wait for KaTeX.
 */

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

export interface FormulaPanelViewProps extends FormulaPanelProps {
  /**
   * Typeset KaTeX HTML, null when KaTeX could not parse the latex,
   * or undefined while the KaTeX chunk is still loading.
   */
  rendered?: string | null;
}

export function FormulaPanelView({
  plain,
  liveValues = [],
  rendered,
}: FormulaPanelViewProps) {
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
      ) : rendered === null ? (
        <p data-testid="formula-fallback" className="font-mono text-base text-foreground">
          {plain}
        </p>
      ) : (
        <p className="font-mono text-base text-foreground">{plain}</p>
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
