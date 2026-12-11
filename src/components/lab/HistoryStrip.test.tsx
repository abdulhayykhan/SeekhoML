import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HistoryStrip } from "./HistoryStrip";

describe("HistoryStrip, Step 4.5", () => {
  it("renders an accessible table with the last five rows, latest marked, in a keyboard scroll region", () => {
    const rows = Array.from({ length: 7 }, (_, index) => ({
      step: index + 1,
      parameters: `m ${(index + 1).toFixed(4)}`,
      parameterChange: "m +1.0000",
      loss: 10 - index,
      lossChange: index === 0 ? null : -1,
    }));
    render(
      <HistoryStrip
        title="History strip"
        caption="Last steps of this run"
        stepLabel="Step"
        parameterLabel="Parameters after step"
        parameterChangeLabel="Parameter change"
        lossLabel="MSE"
        rows={rows}
        emptyText="No steps yet."
      />,
    );
    const table = screen.getByRole("table", { name: /Last steps/ });
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    expect(within(table).getByRole("rowheader", { name: /7 \(latest\)/ })).toBeInTheDocument();
    expect(within(table).queryByRole("rowheader", { name: /^1/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing the last 5 of 7 steps/)).toBeInTheDocument();
    const region = screen.getByRole("region", { name: /History strip table/ });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(table).getAllByText("-1.0000")).toHaveLength(5);
  });

  it("shows the empty state and n/a for a first row with no previous loss", () => {
    const { rerender } = render(
      <HistoryStrip
        title="History strip"
        caption="Last steps"
        stepLabel="Epoch"
        parameterLabel="Parameters"
        parameterChangeLabel="Change"
        lossLabel="Train loss"
        rows={[]}
        emptyText="No epochs yet. Press Step."
      />,
    );
    expect(screen.getByText("No epochs yet. Press Step.")).toBeInTheDocument();
    rerender(
      <HistoryStrip
        title="History strip"
        caption="Last steps"
        stepLabel="Epoch"
        parameterLabel="Parameters"
        parameterChangeLabel="Change"
        lossLabel="Train loss"
        rows={[
          {
            step: 0,
            parameters: "validation 2.0000",
            parameterChange: "start",
            loss: 2,
            lossChange: null,
          },
        ]}
        emptyText="No epochs yet."
      />,
    );
    expect(screen.getByText("n/a")).toBeInTheDocument();
  });
});
