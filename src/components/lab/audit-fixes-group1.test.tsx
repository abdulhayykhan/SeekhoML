"use client";

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ChallengePanel } from "@/components/ChallengePanel";
import { QuizEngine } from "@/components/QuizEngine";
import { TrainControls, type TrainSpeed } from "@/components/TrainControls";
import type { Challenge, QuizQuestion } from "@/lib/content/model-content";
import { PROGRESS_STORAGE_KEY } from "@/lib/progress/progress";

import { LabShell } from "./LabShell";

function question(id: string, index: number): QuizQuestion {
  return {
    id,
    topic: `Topic ${index}`,
    question: `Question text ${index}?`,
    options: [
      `Right ${index}`,
      `Wrong ${index} a`,
      `Wrong ${index} b`,
      `Wrong ${index} c`,
    ],
    correctOptionIndex: 0,
    explanation: `Explanation ${index}.`,
    optionFeedback: [
      `Right feedback ${index}.`,
      `Wrong feedback ${index} a.`,
      `Wrong feedback ${index} b.`,
      `Wrong feedback ${index} c.`,
    ],
  };
}

const EIGHT_QUESTIONS = [
  "definition",
  "formula-use",
  "squared-error",
  "perfect-fit-mse",
  "gradient-direction",
  "learning-rate",
  "numerical-mse",
  "common-mistake-doubled-error",
].map((id, index) => question(id, index + 1));

const CHALLENGE: Challenge = {
  id: "reach-mse-below-0-05",
  title: "Reach a low loss",
  description: "Train until the loss is low.",
  check: "checkLossBelowTarget",
  target: 0.05,
  targetLabel: "MSE below 0.05",
  maxSteps: 100,
  hint: "Train more steps.",
};

function panels(testPanel: React.ReactNode) {
  return {
    dekho: <p>Dekho panel body</p>,
    khelo: <p>Khelo panel body</p>,
    samjho: <p>Samjho panel body</p>,
    train: <p>Train panel body</p>,
    test: testPanel,
  };
}

function renderShell(testPanel: React.ReactNode = <p>Test panel body</p>) {
  return render(
    <LabShell
      modelId="linear"
      title="Linear Regression"
      tagline="Fit one straight line."
      steps={panels(testPanel)}
      initialStep="test"
    />,
  );
}

function stepButton(label: string) {
  const nav = screen.getByRole("navigation", { name: "Lab steps" });
  return within(nav).getByRole("button", { name: new RegExp(label, "i") });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  window.localStorage.clear();
  window.history.pushState({}, "", "/");
});

describe("audit fixes group 1", () => {
  it("browser back to a URL with no step param returns to Dekho", () => {
    window.history.pushState({}, "", "/models/linear");
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line."
        steps={panels(<p>Test panel body</p>)}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(screen.getByText("Khelo panel body")).toBeInTheDocument();
    window.history.pushState({}, "", "/models/linear");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    // An invalid param is treated the same way.
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    window.history.pushState({}, "", "/models/linear?step=bogus");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
  });

  it("re-entering at Dekho keeps completed steps and their successor reachable", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo", "samjho"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    );
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line."
        steps={panels(<p>Test panel body</p>)}
      />,
    );
    expect(await screen.findAllByText("Done")).toHaveLength(3);
    expect(stepButton("Samjho")).not.toBeDisabled();
    expect(stepButton("Train Karo")).not.toBeDisabled();
    expect(stepButton("Test Karo")).toBeDisabled();
    fireEvent.click(stepButton("Train Karo"));
    expect(screen.getByText("Train panel body")).toBeInTheDocument();
  });

  it("quiz progress survives leaving the Test step and coming back", () => {
    window.history.pushState({}, "", "/models/linear?step=test");
    renderShell(<QuizEngine questions={EIGHT_QUESTIONS} />);
    for (let index = 1; index <= 7; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: `Right ${index}` }));
      fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    }
    expect(screen.getByText("Question 8 of 8")).toBeInTheDocument();
    fireEvent.click(stepButton("Dekho"));
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    fireEvent.click(stepButton("Test Karo"));
    expect(screen.getByText("Question 8 of 8")).toBeInTheDocument();
    // An answered but not yet submitted last question also survives.
    fireEvent.click(screen.getByRole("button", { name: "Right 8" }));
    fireEvent.click(stepButton("Khelo"));
    fireEvent.click(stepButton("Test Karo"));
    expect(
      screen.getByRole("button", { name: "See results" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Right feedback 8.")).toBeInTheDocument();
  });

  it("challenge give-up survives step changes and is reported for saving", () => {
    const onGivenUp = vi.fn();
    window.history.pushState({}, "", "/models/linear?step=test");
    renderShell(
      <ChallengePanel
        challenges={[CHALLENGE]}
        labState={{ loss: 1, stepCount: 0 }}
        onChallengeGivenUp={onGivenUp}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Give up on Reach a low loss" }),
    );
    expect(onGivenUp).toHaveBeenCalledWith("reach-mse-below-0-05");
    expect(screen.getByTestId("challenge-solution")).toBeInTheDocument();
    fireEvent.click(stepButton("Dekho"));
    fireEvent.click(stepButton("Test Karo"));
    expect(screen.getByTestId("challenge-solution")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Give up on Reach a low loss" }),
    ).not.toBeInTheDocument();
  });

  it("a saved given-up challenge shows its solution after a reload", () => {
    render(
      <ChallengePanel
        challenges={[CHALLENGE]}
        labState={{ loss: 1, stepCount: 0 }}
        givenUpChallengeIds={["reach-mse-below-0-05"]}
      />,
    );
    expect(screen.getByTestId("challenge-solution")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Check Reach a low loss" }),
    ).not.toBeInTheDocument();
  });

  it("review links switch step in page and keep the results", () => {
    window.history.pushState({}, "", "/models/linear?step=test");
    renderShell(
      <QuizEngine questions={[question("definition", 1), question("formula-use", 2)]} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Wrong 1 a" }));
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    fireEvent.click(screen.getByRole("button", { name: "Wrong 2 a" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    expect(screen.getByText("0 out of 2 correct")).toBeInTheDocument();
    const review = screen.getByRole("button", {
      name: "Review question 2 in Samjho",
    });
    fireEvent.click(review);
    expect(screen.getByText("Samjho panel body")).toBeInTheDocument();
    expect(window.location.search).toContain("step=samjho");
    fireEvent.click(stepButton("Test Karo"));
    expect(screen.getByText("0 out of 2 correct")).toBeInTheDocument();
    expect(screen.getByTestId("quiz-results")).toBeInTheDocument();
  });

  it("step change moves focus, scrolls to the shell, and announces the step", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as typeof window.matchMedia;
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line."
        steps={panels(<p>Test panel body</p>)}
      />,
    );
    const dekhoHeading = screen.getByRole("heading", { name: "Dekho" });
    expect(dekhoHeading).not.toHaveFocus();
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(screen.getByRole("heading", { name: "Khelo" })).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "auto" }),
    );
    expect(screen.getByTestId("step-announcement")).toHaveTextContent(
      "Step 2 of 5: Khelo",
    );
    expect(screen.getByTestId("step-announcement")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("clicking the current step adds no duplicate history entry", () => {
    const pushState = vi.spyOn(window.history, "pushState");
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line."
        steps={panels(<p>Test panel body</p>)}
      />,
    );
    fireEvent.click(stepButton("Dekho"));
    expect(pushState).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    const callsAfterNext = pushState.mock.calls.length;
    fireEvent.click(stepButton("Khelo"));
    expect(pushState.mock.calls.length).toBe(callsAfterNext);
  });

  it("labs have a skip link and locked steps explain how to unlock", () => {
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line."
        steps={panels(<p>Test panel body</p>)}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Skip to lab content" }),
    ).toHaveAttribute("href", "#lab-content");
    expect(stepButton("Samjho")).toBeDisabled();
    expect(stepButton("Samjho")).toHaveTextContent(
      "Finish earlier steps to unlock",
    );
    expect(stepButton("Samjho")).toHaveAttribute(
      "title",
      "Finish earlier steps to unlock",
    );
  });

  it("training pauses when leaving the Train step and does not resume alone", () => {
    vi.useFakeTimers();
    const onStep = vi.fn();
    function Harness() {
      const [playing, setPlaying] = useState(false);
      const [speed, setSpeed] = useState<TrainSpeed>(1);
      return (
        <LabShell
          modelId="linear"
          title="Linear Regression"
          tagline="Fit one straight line."
          initialStep="train"
          steps={{
            dekho: <p>Dekho panel body</p>,
            khelo: <p>Khelo panel body</p>,
            samjho: <p>Samjho panel body</p>,
            train: (
              <TrainControls
                playing={playing}
                speed={speed}
                onStep={onStep}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onReset={() => {}}
                onJumpToEnd={() => {}}
                onSpeedChange={setSpeed}
              />
            ),
            test: <p>Test panel body</p>,
          }}
        />
      );
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onStep).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(onStep).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /^Back$/i }));
    expect(screen.getByRole("button", { name: "Pause" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Play" })).not.toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(onStep).toHaveBeenCalledTimes(1);
  });

  it("training announces pause and completion, not every step", () => {
    const props = {
      speed: 1 as TrainSpeed,
      onStep: () => {},
      onPlay: () => {},
      onPause: () => {},
      onReset: () => {},
      onJumpToEnd: () => {},
      onSpeedChange: () => {},
    };
    const { rerender } = render(<TrainControls {...props} playing />);
    expect(screen.getByTestId("train-announcement")).toHaveTextContent("");
    rerender(<TrainControls {...props} playing={false} />);
    expect(screen.getByTestId("train-announcement")).toHaveTextContent(
      "Training paused",
    );
    rerender(<TrainControls {...props} playing />);
    rerender(<TrainControls {...props} playing={false} atEnd />);
    expect(screen.getByTestId("train-announcement")).toHaveTextContent(
      "Training complete",
    );
  });
});
