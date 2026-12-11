import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { PROGRESS_STORAGE_KEY, readProgress } from "@/lib/progress/progress";

import { BiasVarianceLab } from "./BiasVarianceLab";

describe("Bias and Variance mini-lab", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows the Dekho stages with exact bias squared, variance, and total", () => {
    render(<BiasVarianceLab initialStep="dekho" />);
    expect(
      screen.getByRole("heading", { name: "Bias and Variance" }),
    ).toBeInTheDocument();
    // Starts on the balanced stage, flexibility 3.
    expect(screen.getByText(/Flexibility 3: balanced/)).toBeInTheDocument();
    expect(screen.getByText(/Bias squared: 1\.0000/)).toBeInTheDocument();
    expect(screen.getByText(/Variance: 1\.3333/)).toBeInTheDocument();
    expect(screen.getByText(/Total expected squared error: 6\.3333/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Flexibility 1: too simple/ }),
    );
    expect(screen.getByText(/Bias squared: 2\.2500/)).toBeInTheDocument();
    expect(screen.getByText(/Variance: 0\.8000/)).toBeInTheDocument();
    expect(screen.getByText(/Total expected squared error: 7\.0500/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Flexibility 5: too flexible/ }),
    );
    expect(screen.getByText(/Bias squared: 0\.2500/)).toBeInTheDocument();
    expect(screen.getByText(/Variance: 4\.0000/)).toBeInTheDocument();
    expect(screen.getByText(/Total expected squared error: 8\.2500/)).toBeInTheDocument();
  });

  it("Khelo slider changes flexibility and the stacked parts live", () => {
    render(<BiasVarianceLab initialStep="khelo" />);
    expect(
      screen.getByText(/Current flexibility: 1 \(high bias\), averaging 5 nearest points/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Flexibility"), {
      target: { value: "3" },
    });
    expect(
      screen.getByText(/Current flexibility: 3 \(balanced\), averaging 3 nearest points/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Total expected squared error: 6\.3333 \(lowest\)/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Flexibility"), {
      target: { value: "5" },
    });
    expect(
      screen.getByText(/Current flexibility: 5 \(high variance\), averaging 1 nearest point/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Variance: 4\.0000/)).toBeInTheDocument();
  });

  it("Samjho shows the live decomposition numbers", () => {
    render(<BiasVarianceLab initialStep="samjho" />);
    // Default flexibility is 1: 2.2500 + 0.8000 + 4.0000 = 7.0500.
    expect(
      screen.getByText(/total = 2\.2500 \+ 0\.8000 \+ 4\.0000 = 7\.0500 at flexibility 1/),
    ).toBeInTheDocument();
    expect(screen.getByText(/bias = 1\.5000 - 0\.0000 = 1\.5000/)).toBeInTheDocument();
  });

  it("Train Karo steps through the 8 training sets to the exact total", () => {
    render(<BiasVarianceLab initialStep="train" />);
    expect(screen.getByText(/Step 0 of 8: no training sets yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText(/Step 1 of 8: training set 1/)).toBeInTheDocument();
    // Flexibility 1 on set 1 averages 2.5, 3, 3.5, 4, 4.5 to 3.5.
    expect(screen.getByText(/Prediction at x = 0 from this set: 3\.5000/)).toBeInTheDocument();
    for (let index = 0; index < 7; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Step" }));
    }
    expect(screen.getByText(/Step 8 of 8: training set 8/)).toBeInTheDocument();
    expect(screen.getByText(/Running mean prediction: 1\.5000/)).toBeInTheDocument();
    expect(screen.getByText(/Running total: 7\.0500/)).toBeInTheDocument();
  });

  it("Test Karo challenge fails at flexibility 1 and passes at flexibility 3", async () => {
    render(<BiasVarianceLab initialStep="test" />);
    expect(screen.getByText("Question 1 of 4")).toBeInTheDocument();
    expect(screen.getByText(/Current flexibility: 1/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the flexibility with the lowest total error",
      }),
    );
    expect(await screen.findByText(/Not yet/)).toBeInTheDocument();
    expect(readProgress()["bias-variance"]).toBeUndefined();
  });

  it("challenge passes after choosing flexibility 3 in Khelo", async () => {
    render(<BiasVarianceLab initialStep="khelo" />);
    fireEvent.change(screen.getByLabelText("Flexibility"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/ }));
    expect(screen.getByText(/Current flexibility: 3/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the flexibility with the lowest total error",
      }),
    );
    expect(await screen.findByText("Passed")).toBeInTheDocument();
    expect(readProgress()["bias-variance"]?.challengesPassed).toEqual([
      "choose-flexibility-with-lowest-total-error",
    ]);
  });

  it("leaving Dekho through Next saves the step for the mini-lab", () => {
    render(<BiasVarianceLab initialStep="dekho" />);
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    expect(readProgress()["bias-variance"]?.completedSteps).toEqual(["dekho"]);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toContain(
      "bias-variance",
    );
  });
});
