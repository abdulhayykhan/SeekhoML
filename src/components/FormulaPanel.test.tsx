import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FormulaPanel } from "./FormulaPanel";

describe("FormulaPanel", () => {
  it("renders the formula and its plain fallback text", async () => {
    render(
      <FormulaPanel latex="y = mx + c" plain="y = m * x + c" />,
    );

    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
    expect(await screen.findByTestId("formula-katex")).toBeInTheDocument();
  });

  it("updates the rendered numbers when a live value changes", () => {
    const { rerender } = render(
      <FormulaPanel
        latex="y = mx + c"
        plain="y = m * x + c"
        liveValues={[
          { key: "m", label: "Slope", value: 2 },
          { key: "c", label: "Intercept", value: 1 },
        ]}
      />,
    );

    expect(screen.getByText("Slope")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();

    rerender(
      <FormulaPanel
        latex="y = mx + c"
        plain="y = m * x + c"
        liveValues={[
          { key: "m", label: "Slope", value: 3.5 },
          { key: "c", label: "Intercept", value: -0.25 },
        ]}
      />,
    );

    expect(screen.getByText("3.5")).toBeInTheDocument();
    expect(screen.getByText("-0.25")).toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });

  it("falls back to plain text when KaTeX cannot parse the latex", async () => {
    render(
      <FormulaPanel latex="\\frac{" plain="y = m * x + c" />,
    );

    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
    expect(screen.queryByTestId("formula-katex")).not.toBeInTheDocument();
    expect(await screen.findByTestId("formula-fallback")).toBeInTheDocument();
  });

  it("renders without live values", () => {
    render(<FormulaPanel latex="MSE" plain="MSE" />);
    expect(
      screen.getByText("MSE", { selector: "p" }),
    ).toBeInTheDocument();
  });
});
