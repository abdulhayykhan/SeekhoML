"use client";

/**
 * HistoryStrip, Phase 4 Step 4.5.
 *
 * The shared last steps table for Train Karo. It renders the last
 * five rows the caller built from its exact run state, with the
 * step, the parameters or their honest equivalent, how they
 * changed, the loss or its labelled equivalent, and the change in
 * that loss. Five rows keeps the trend visible on a phone; the
 * table scrolls sideways inside a keyboard focusable region on
 * narrow screens instead of squeezing the numbers. Real table
 * semantics throughout: a caption, column headers, and the step as
 * the row header, with the latest row marked in text.
 */

import { memo } from "react";

import {
  formatHistoryNumber,
  lastHistoryRows,
  type HistoryRow,
} from "@/lib/lab/history-strip";

export interface HistoryStripProps {
  title: string;
  /** Table caption, also the table accessible name. */
  caption: string;
  stepLabel: string;
  parameterLabel: string;
  parameterChangeLabel: string;
  lossLabel: string;
  /** Rows for the run so far. Only the last five show. */
  rows: HistoryRow[];
  /** Total steps in the run, when rows arrive already windowed. */
  totalRows?: number;
  emptyText: string;
  /** Decimals for the loss columns. Defaults to four. */
  lossDecimals?: number;
}

const HistoryTableRow = memo(function HistoryTableRow({
  row,
  latest,
  lossDecimals,
}: {
  row: HistoryRow;
  latest: boolean;
  lossDecimals: number;
}) {
  return (
    <tr className="border-b border-border last:border-b-0">
      <th
        scope="row"
        className="px-3 py-2 font-mono font-semibold text-foreground"
      >
        {latest ? `${row.step} (latest)` : row.step}
      </th>
      <td className="px-3 py-2 font-mono text-foreground">{row.parameters}</td>
      <td className="px-3 py-2 font-mono text-foreground">
        {row.parameterChange}
      </td>
      <td className="px-3 py-2 font-mono text-foreground">
        {row.loss === null
          ? "n/a"
          : formatHistoryNumber(row.loss, lossDecimals)}
      </td>
      <td className="px-3 py-2 font-mono text-foreground">
        {row.lossChange === null
          ? "n/a"
          : formatHistoryNumber(row.lossChange, lossDecimals, true)}
      </td>
    </tr>
  );
});

export function HistoryStrip({
  title,
  caption,
  stepLabel,
  parameterLabel,
  parameterChangeLabel,
  lossLabel,
  rows,
  totalRows,
  emptyText,
  lossDecimals = 4,
}: HistoryStripProps) {
  const shown = lastHistoryRows(rows);
  const total = totalRows ?? rows.length;
  return (
    <section aria-label={title}>
      <h3 className="text-lg font-semibold">{title}</h3>
      {shown.length === 0 ? (
        <p className="mt-2 text-base leading-7 text-muted">{emptyText}</p>
      ) : (
        <>
          <div
            role="region"
            aria-label={`${title} table, scroll sideways if needed`}
            tabIndex={0}
            className="mt-3 overflow-x-auto rounded-lg border border-border bg-surface focus:ring-2 focus:ring-[#fbbf24]"
          >
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="px-3 py-2 text-left text-base text-muted">
                {caption}
              </caption>
              <thead>
                <tr className="border-b border-border text-foreground">
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {stepLabel}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {parameterLabel}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {parameterChangeLabel}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {lossLabel}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {`Change in ${lossLabel.toLowerCase()}`}
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row, index) => (
                  <HistoryTableRow
                    key={row.step}
                    row={row}
                    latest={index === shown.length - 1}
                    lossDecimals={lossDecimals}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            {total > shown.length
              ? `Showing the last ${shown.length} of ${total} ${total === 1 ? "step" : "steps"}. A negative change means the ${lossLabel.toLowerCase()} fell in that step.`
              : `A negative change means the ${lossLabel.toLowerCase()} fell in that step.`}
          </p>
        </>
      )}
    </section>
  );
}
