import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { KheloGuide, TrainGoal } from "./FirstTimeGuide";

describe("KheloGuide, Phase 6 Step 6.3", () => {
  it("defines the words in the step and says what carries over", () => {
    render(
      <KheloGuide
        terms={[
          { term: "Slope m", meaning: "how steep the line is" },
          { term: "Outlier", meaning: "a point far from the others" },
        ]}
        carryOver="Your points are used again in Train Karo."
      />,
    );

    expect(screen.getByText("Words in this step")).toBeInTheDocument();
    expect(screen.getByText(/Slope m:/)).toBeInTheDocument();
    expect(screen.getByText(/how steep the line is/)).toBeInTheDocument();
    expect(screen.getByText("What carries over")).toBeInTheDocument();
    expect(
      screen.getByText(/Your points are used again in Train Karo/),
    ).toBeInTheDocument();
  });
});

describe("TrainGoal, Phase 6 Step 6.3", () => {
  it.each([
    ["gradient-descent", /gradient descent/i],
    ["greedy-splitting", /greedy splitting/i],
    ["distance-voting", /distance voting/i],
    ["lloyds-iterations", /Lloyd/i],
  ])("shows %s in plain words, never as a raw id", (method, plain) => {
    const { container } = render(
      <TrainGoal
        goal="Bring the loss below 0.05."
        method={method}
        lossName="MSE"
        detail="Press Step to run one step."
      />,
    );

    expect(screen.getByText("Your goal")).toBeInTheDocument();
    expect(screen.getByText(/Bring the loss below 0.05/)).toBeInTheDocument();
    expect(screen.getByText(plain)).toBeInTheDocument();
    expect(container.textContent).not.toContain(method);
  });

  it("turns an unknown method id into plain words too", () => {
    const { container } = render(
      <TrainGoal
        goal="Reach the target."
        method="some-new-method"
        lossName="loss"
      />,
    );

    expect(screen.getByText(/some new method/i)).toBeInTheDocument();
    expect(container.textContent).not.toContain("some-new-method");
  });
});
