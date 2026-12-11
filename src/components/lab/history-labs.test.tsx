import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { BiasVarianceLab } from "./BiasVarianceLab";
import { DecisionTreeLab } from "./DecisionTreeLab";
import { KMeansLab } from "./KMeansLab";
import { KnnLab } from "./KnnLab";
import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";
import { LossCurveLab } from "./LossCurveLab";
import { OverfittingUnderfittingLab } from "./OverfittingUnderfittingLab";
import { TrainTestSplitLab } from "./TrainTestSplitLab";
import type { StepId } from "@/lib/design-tokens";
import { resetLabTestState } from "@/test/lab-test-helpers";

const train = "train" as StepId;

function historyTable() {
  return screen.getByRole("table", { name: /Last .* this run|Last .* drawn|Last epochs|Last revealed|Last splits|Last Lloyd|Last degrees/ });
}

describe("history strip in the Train steps, Step 4.5", () => {
  beforeEach(resetLabTestState);

  it("linear records one exact step, compare does not pollute it, reset clears it", () => {
    render(<LinearLab initialStep={train} />);
    expect(screen.getByText(/No training steps yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    let table = historyTable();
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(within(table).getByRole("rowheader", { name: /1 \(latest\)/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    table = historyTable();
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Reset to start" }));
    expect(screen.getByText(/No training steps yet/)).toBeInTheDocument();
  });

  it("linear Jump to End shows the last five of the full run", () => {
    render(<LinearLab initialStep={train} />);
    fireEvent.click(screen.getByRole("button", { name: "Jump to End" }));
    const table = historyTable();
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    expect(screen.getByText(/Showing the last 5 of 100 steps/)).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: /100 \(latest\)/ })).toBeInTheDocument();
  });

  it("logistic records w and b after one step", () => {
    render(<LogisticLab initialStep={train} />);
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    const table = historyTable();
    expect(within(table).getByText(/w 0\.0000 to/)).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Log loss" })).toBeInTheDocument();
  });

  it.each([
    ["KNN vote margin, not a loss", () => <KnnLab initialStep={train} />, /Vote margin \(not a loss\)/],
    ["Decision Tree splits and error", () => <DecisionTreeLab initialStep={train} />, /Classification error/],
    ["K-Means centroids and WCSS", () => <KMeansLab initialStep={train} />, /WCSS/],
    ["Overfitting degrees and test MSE", () => <OverfittingUnderfittingLab initialStep={train} />, /Test MSE/],
    ["Bias and Variance running total", () => <BiasVarianceLab initialStep={train} />, /Running total/],
    ["Loss Curve epochs", () => <LossCurveLab initialStep={train} />, /Train loss/],
  ])("%s reaches its history end with Jump to End", (_name, make, lossHeader) => {
    render(make());
    fireEvent.click(screen.getByRole("button", { name: "Jump to End" }));
    const table = historyTable();
    expect(within(table).getByRole("columnheader", { name: lossHeader })).toBeInTheDocument();
    expect(within(table).getAllByRole("row").length).toBeGreaterThan(2);
    expect(within(table).getByText(/\(latest\)/)).toBeInTheDocument();
  });

  it("Train / Test Split has no faked history strip", () => {
    render(<TrainTestSplitLab initialStep={train} />);
    fireEvent.click(screen.getByRole("button", { name: "Jump to End" }));
    expect(screen.queryByText("History strip")).not.toBeInTheDocument();
  });
});
