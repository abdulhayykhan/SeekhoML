import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ChallengePanel } from "./ChallengePanel";
import type { Challenge } from "@/lib/content/model-content";
import type { ChallengeLabState } from "@/lib/challenges/challenge-checks";

const LOSS_CHALLENGE: Challenge = {
  id: "reach-mse-below-0-05",
  title: "Reach MSE below 0.05",
  description: "Train the line until its mean squared error falls below 0.05.",
  target: 0.01,
  targetLabel: "MSE below 0.05",
  maxSteps: 100,
  check: "checkLossBelowTarget",
  hint: "Start with a learning rate of 0.01 and use Step to watch the loss fall.",
};

const HIDDEN_CHALLENGE: Challenge = {
  id: "fit-hidden-dataset",
  title: "Fit the hidden dataset",
  description:
    "Fit a line to a hidden dataset until its mean squared error falls below 0.05.",
  target: 0.05,
  targetLabel: "MSE below 0.05 on the hidden dataset",
  maxSteps: 50,
  check: "checkFitHiddenDataset",
  hint: "Move the slope and intercept sliders in Khelo until the hidden loss falls below 0.05. Training does not change the hidden loss.",
};

const ACCURACY_CHALLENGE: Challenge = {
  id: "reach-accuracy",
  title: "Reach accuracy above 0.9",
  description: "Classify the points until accuracy rises above 0.9.",
  target: 0.9,
  targetLabel: "Accuracy above 0.9",
  maxSteps: 50,
  check: "checkAccuracyAboveTarget",
  hint: "Accuracy challenges need a classifier model.",
};

function renderPanel(
  challenges: Challenge[] = [LOSS_CHALLENGE],
  labState: ChallengeLabState = { loss: 0.005, stepCount: 10 },
  passedChallengeIds: string[] = [],
) {
  const handlers = {
    onChallengeComplete: vi.fn(),
    onAttempt: vi.fn(),
  };
  render(
    <ChallengePanel
      challenges={challenges}
      labState={labState}
      passedChallengeIds={passedChallengeIds}
      {...handlers}
    />,
  );
  return handlers;
}

describe("ChallengePanel", () => {
  it("renders each challenge with title, description, target label, and a Check button", () => {
    renderPanel([LOSS_CHALLENGE, HIDDEN_CHALLENGE]);

    expect(screen.getByText("Reach MSE below 0.05")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Train the line until its mean squared error falls below 0.05.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("MSE below 0.05")).toBeInTheDocument();
    expect(screen.getByText("Fit the hidden dataset")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check Fit the hidden dataset" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Start with a learning rate of 0.01 and use Step to watch the loss fall.",
      ),
    ).not.toBeInTheDocument();
  });

  it("passes checkLossBelowTarget when the current loss is below the target", () => {
    const { onChallengeComplete, onAttempt } = renderPanel();

    fireEvent.click(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(screen.getByText(/is below the target/)).toBeInTheDocument();
    expect(onAttempt).toHaveBeenCalledWith(
      "reach-mse-below-0-05",
      true,
      expect.any(String),
    );
    expect(onChallengeComplete).toHaveBeenCalledWith(
      "reach-mse-below-0-05",
      true,
    );
    expect(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).toBeDisabled();
  });

  it("fails checkLossBelowTarget when the current loss is above the target", () => {
    const { onChallengeComplete, onAttempt } = renderPanel(
      [LOSS_CHALLENGE],
      { loss: 2.5, stepCount: 3 },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(onAttempt).toHaveBeenCalledWith(
      "reach-mse-below-0-05",
      false,
      expect.any(String),
    );
    expect(onChallengeComplete).not.toHaveBeenCalled();
  });

  it("shows the hint after two failed attempts", () => {
    renderPanel([LOSS_CHALLENGE], { loss: 2.5, stepCount: 3 });
    const checkButton = screen.getByRole("button", {
      name: "Check Reach MSE below 0.05",
    });

    fireEvent.click(checkButton);
    expect(
      screen.queryByText(
        "Start with a learning rate of 0.01 and use Step to watch the loss fall.",
      ),
    ).not.toBeInTheDocument();

    fireEvent.click(checkButton);
    expect(
      screen.getByText(
        "Start with a learning rate of 0.01 and use Step to watch the loss fall.",
      ),
    ).toBeInTheDocument();
  });

  it("passes checkFitHiddenDataset when the hidden loss is below its target", () => {
    const { onChallengeComplete } = renderPanel([HIDDEN_CHALLENGE], {
      loss: 2.5,
      hiddenLoss: 0.04,
      stepCount: 5,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Check Fit the hidden dataset" }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(onChallengeComplete).toHaveBeenCalledWith(
      "fit-hidden-dataset",
      true,
    );
  });

  it("fails checkFitHiddenDataset when the visible loss passes but the hidden loss does not", () => {
    const { onChallengeComplete } = renderPanel([HIDDEN_CHALLENGE], {
      loss: 0.005,
      hiddenLoss: 3.5,
      stepCount: 5,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Check Fit the hidden dataset" }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(onChallengeComplete).not.toHaveBeenCalled();
  });

  it("passes checkAccuracyAboveTarget in the panel when accuracy is at the target", () => {
    const { onChallengeComplete } = renderPanel([ACCURACY_CHALLENGE], {
      loss: 0.01,
      accuracy: 0.95,
      stepCount: 5,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach accuracy above 0.9",
      }),
    );

    expect(screen.getByText(/at or above the target/)).toBeInTheDocument();
    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(onChallengeComplete).toHaveBeenCalledWith(
      "reach-accuracy",
      true,
    );
  });

  it("shows a solution view with the target after giving up", () => {
    renderPanel([LOSS_CHALLENGE], { loss: 2.5, stepCount: 3 });

    fireEvent.click(
      screen.getByRole("button", { name: "Give up on Reach MSE below 0.05" }),
    );

    expect(screen.getByText("Solution")).toBeInTheDocument();
    expect(screen.getAllByText("MSE below 0.05").length).toBeGreaterThan(0);
    expect(screen.getByText(/train in small steps/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).not.toBeInTheDocument();
  });

  it("shows Passed for challenges already passed in saved progress", () => {
    const { onChallengeComplete, onAttempt } = renderPanel(
      [LOSS_CHALLENGE, HIDDEN_CHALLENGE],
      { loss: 0.005, stepCount: 10 },
      ["reach-mse-below-0-05"],
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Check Fit the hidden dataset",
      }),
    ).not.toBeDisabled();
    expect(onChallengeComplete).not.toHaveBeenCalled();
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("seeds passed state when the saved ids arrive after mount", () => {
    const onChallengeComplete = vi.fn();
    const { rerender } = render(
      <ChallengePanel
        challenges={[LOSS_CHALLENGE]}
        labState={{ loss: 0.005, stepCount: 10 }}
        onChallengeComplete={onChallengeComplete}
      />,
    );

    expect(screen.queryByText("Passed")).not.toBeInTheDocument();

    rerender(
      <ChallengePanel
        challenges={[LOSS_CHALLENGE]}
        labState={{ loss: 0.005, stepCount: 10 }}
        passedChallengeIds={["reach-mse-below-0-05"]}
        onChallengeComplete={onChallengeComplete}
      />,
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(onChallengeComplete).not.toHaveBeenCalled();
  });

  it("does not report a seeded pass again when Check is clicked", () => {
    const { onChallengeComplete, onAttempt } = renderPanel(
      [LOSS_CHALLENGE],
      { loss: 0.005, stepCount: 10 },
      ["reach-mse-below-0-05"],
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(onChallengeComplete).not.toHaveBeenCalled();
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("shows the hidden hint after two failed attempts, and the hint says to use the sliders", () => {
    renderPanel([HIDDEN_CHALLENGE], {
      loss: 2.5,
      hiddenLoss: 3.5,
      stepCount: 5,
    });
    const checkButton = screen.getByRole("button", {
      name: "Check Fit the hidden dataset",
    });

    fireEvent.click(checkButton);
    expect(
      screen.queryByText(/Move the slope and intercept sliders/),
    ).not.toBeInTheDocument();

    fireEvent.click(checkButton);
    expect(
      screen.getByText(/Move the slope and intercept sliders/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Training does not change the hidden loss/),
    ).toBeInTheDocument();
  });

  it("handles an empty challenge list without crashing", () => {
    const onChallengeComplete = vi.fn();
    render(
      <ChallengePanel
        challenges={[]}
        labState={{ loss: 0.005, stepCount: 1 }}
        onChallengeComplete={onChallengeComplete}
      />,
    );

    expect(screen.getByText("No challenges yet.")).toBeInTheDocument();
    expect(onChallengeComplete).not.toHaveBeenCalled();
  });
});
