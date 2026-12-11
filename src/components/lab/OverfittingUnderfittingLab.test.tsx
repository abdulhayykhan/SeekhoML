import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { PROGRESS_STORAGE_KEY, readProgress } from "@/lib/progress/progress";

import { OverfittingUnderfittingLab } from "./OverfittingUnderfittingLab";

describe("Overfitting vs Underfitting mini-lab", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows the Dekho zones with exact train and test MSE", () => {
    render(<OverfittingUnderfittingLab initialStep="dekho" />);
    expect(
      screen.getByRole("heading", { name: "Overfitting vs Underfitting" }),
    ).toBeInTheDocument();
    // Starts on the good fit stage, degree 2.
    expect(screen.getByText(/Degree 2: good fit/)).toBeInTheDocument();
    expect(screen.getByText(/Train MSE: 0\.4345/)).toBeInTheDocument();
    expect(screen.getAllByText(/Test MSE: 0\.0179/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Degree 1: underfitting/ }));
    expect(screen.getByText(/Train MSE: 5\.6845/)).toBeInTheDocument();
    expect(screen.getByText(/Test MSE: 3\.5648/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Degree 7: overfitting/ }));
    expect(screen.getByText(/Train MSE: 0\.0000/)).toBeInTheDocument();
    expect(screen.getByText(/Test MSE: 1\.1021/)).toBeInTheDocument();
  });

  it("Khelo slider changes degree, zone, and both errors live", () => {
    render(<OverfittingUnderfittingLab initialStep="khelo" />);
    expect(screen.getByText(/Current degree: 1 \(underfitting\)/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Polynomial degree"), {
      target: { value: "2" },
    });
    expect(screen.getByText(/Current degree: 2 \(good fit\)/)).toBeInTheDocument();
    expect(screen.getByText(/Test MSE: 0\.0179.*\(lowest\)/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Polynomial degree"), {
      target: { value: "7" },
    });
    expect(screen.getByText(/Current degree: 7 \(overfitting\)/)).toBeInTheDocument();
    expect(screen.getByText(/Train MSE: 0\.0000/)).toBeInTheDocument();
  });

  it("Samjho shows the live MSE numbers for the chosen degree", () => {
    render(<OverfittingUnderfittingLab initialStep="samjho" />);
    // Default degree is 1: test SSE 24.9534 over 7 points.
    expect(screen.getByText(/test MSE = 24\.9534 \/ 7 = 3\.5648/)).toBeInTheDocument();
    expect(screen.getByText(/train MSE = 45\.4762 \/ 8 = 5\.6845/)).toBeInTheDocument();
  });

  it("Train Karo steps the degree up and shows the test error U", () => {
    render(<OverfittingUnderfittingLab initialStep="train" />);
    expect(screen.getByText(/Step 0 of 7: degree 0/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText(/Step 2 of 7: degree 2, good fit/)).toBeInTheDocument();
    expect(screen.getByText(/Train MSE: 0\.4345/)).toBeInTheDocument();
    expect(screen.getAllByText(/Test MSE: 0\.0179/).length).toBeGreaterThan(0);
    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Step" }));
    }
    expect(screen.getByText(/Step 7 of 7: degree 7, overfitting/)).toBeInTheDocument();
    expect(screen.getByText(/Test MSE: 1\.1021/)).toBeInTheDocument();
  });

  it("Test Karo challenge fails at degree 1 and passes at degree 2", async () => {
    render(<OverfittingUnderfittingLab initialStep="test" />);
    expect(screen.getByText("Question 1 of 4")).toBeInTheDocument();
    expect(screen.getByText(/Current degree: 1/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the degree with the lowest test error",
      }),
    );
    expect(await screen.findByText(/Not yet/)).toBeInTheDocument();
    expect(readProgress()["overfitting-underfitting"]).toBeUndefined();
  });

  it("challenge passes after choosing degree 2 in Khelo", async () => {
    render(<OverfittingUnderfittingLab initialStep="khelo" />);
    fireEvent.change(screen.getByLabelText("Polynomial degree"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/ }));
    expect(screen.getByText(/Current degree: 2/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the degree with the lowest test error",
      }),
    );
    expect(await screen.findByText("Passed")).toBeInTheDocument();
    expect(
      readProgress()["overfitting-underfitting"]?.challengesPassed,
    ).toEqual(["choose-degree-with-lowest-test-error"]);
  });

  it("leaving Dekho through Next saves the step for the mini-lab", () => {
    render(<OverfittingUnderfittingLab initialStep="dekho" />);
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    expect(readProgress()["overfitting-underfitting"]?.completedSteps).toEqual([
      "dekho",
    ]);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toContain(
      "overfitting-underfitting",
    );
  });
});
