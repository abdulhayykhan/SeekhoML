"use client";

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { STEP_ACCENTS, STEP_ORDER, type StepId } from "@/lib/design-tokens";
import { PROGRESS_STORAGE_KEY } from "@/lib/progress/progress";

import { LabShell } from "./LabShell";
import { StepNav } from "./StepNav";

function panels() {
  return {
    dekho: <p>Dekho panel body</p>,
    khelo: <p>Khelo panel body</p>,
    samjho: <p>Samjho panel body</p>,
    train: <p>Train Karo panel body</p>,
    test: <p>Test Karo panel body</p>,
  };
}

function renderShell(props: {
  initialStep?: StepId;
  completedSteps?: StepId[];
  onStepComplete?: (step: StepId) => void;
} = {}) {
  return render(
    <LabShell
      modelId="linear"
      title="Linear Regression"
      tagline="Fit one straight line through the points."
      steps={panels()}
      {...props}
    />,
  );
}

function stepButton(label: string) {
  const nav = screen.getByRole("navigation", { name: "Lab steps" });
  return within(nav).getByRole("button", {
    name: new RegExp(label, "i"),
  });
}

describe("StepNav", () => {
  it("renders all five steps in the locked order with numbers and accents", () => {
    render(
      <StepNav
        currentStep="dekho"
        furthestStep="dekho"
        completedSteps={[]}
        onSelect={() => {}}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Lab steps" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    const labels = ["Dekho", "Khelo", "Samjho", "Train Karo", "Test Karo"];
    buttons.forEach((button, index) => {
      expect(button).toHaveTextContent(labels[index]);
      expect(button).toHaveTextContent(String(index + 1));
    });
    for (const step of STEP_ORDER) {
      expect(
        within(nav).getByText(STEP_ACCENTS[step].label),
      ).toBeInTheDocument();
    }
  });

  it("highlights the current step, marks completed steps Done, and disables unreached steps", () => {
    render(
      <StepNav
        currentStep="khelo"
        furthestStep="khelo"
        completedSteps={["dekho"]}
        onSelect={() => {}}
      />,
    );

    expect(stepButton("Khelo")).toHaveAttribute("aria-current", "step");
    expect(stepButton("Dekho")).toHaveTextContent("Done");
    expect(stepButton("Dekho")).not.toBeDisabled();
    expect(stepButton("Khelo")).not.toBeDisabled();
    expect(stepButton("Samjho")).toBeDisabled();
    expect(stepButton("Train Karo")).toBeDisabled();
    expect(stepButton("Test Karo")).toBeDisabled();
  });

  it("calls onSelect for a reachable step and ignores a disabled forward step", () => {
    const selected: StepId[] = [];
    render(
      <StepNav
        currentStep="dekho"
        furthestStep="dekho"
        completedSteps={[]}
        onSelect={(step) => selected.push(step)}
      />,
    );

    fireEvent.click(stepButton("Samjho"));
    expect(selected).toEqual([]);
    fireEvent.click(stepButton("Dekho"));
    expect(selected).toEqual(["dekho"]);
  });
});

describe("LabShell", () => {
  it("renders the model title, tagline, and all five steps in order", () => {
    renderShell();

    expect(
      screen.getByRole("heading", { name: "Linear Regression" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Fit one straight line through the points."),
    ).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Lab steps" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    const labels = ["Dekho", "Khelo", "Samjho", "Train Karo", "Test Karo"];
    buttons.forEach((button, index) => {
      expect(button.textContent).toContain(labels[index]);
    });
  });

  it("starts on Dekho and shows only the Dekho panel", () => {
    renderShell();

    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    expect(screen.queryByText("Khelo panel body")).not.toBeInTheDocument();
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next: Khelo/i })).toBeInTheDocument();
  });

  it("starts on the given initial step and treats earlier steps as visited", () => {
    renderShell({ initialStep: "samjho" });

    expect(screen.getByText("Samjho panel body")).toBeInTheDocument();
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
    expect(stepButton("Dekho")).not.toBeDisabled();
    expect(stepButton("Khelo")).not.toBeDisabled();
    expect(stepButton("Train Karo")).toBeDisabled();
  });

  it("blocks a forward jump from StepNav but allows going back to a visited step", () => {
    renderShell();

    fireEvent.click(stepButton("Test Karo"));
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    expect(screen.queryByText("Test Karo panel body")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(screen.getByText("Khelo panel body")).toBeInTheDocument();
    fireEvent.click(stepButton("Dekho"));
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
  });

  it("advances one step at a time with Next Step and shows Finish lab on the last step", () => {
    renderShell();

    for (const label of ["Khelo", "Samjho", "Train Karo", "Test Karo"]) {
      fireEvent.click(
        screen.getByRole("button", { name: /^Next:/i }),
      );
      expect(screen.getByText(`${label} panel body`)).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("button", { name: /^Next:/i }),
    ).not.toBeInTheDocument();
    const finish = screen.getByRole("link", { name: /Finish lab/i });
    expect(finish).toHaveAttribute("href", "/");
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
  });

  it("goes back one step with the Back button and disables Back on the first step", () => {
    renderShell();

    expect(screen.getByRole("button", { name: /^Back$/i })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(screen.getByText("Khelo panel body")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Back$/i }));
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
  });

  it("marks completed steps Done and reads saved progress for the model", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    );
    renderShell();

    expect(await screen.findByText("Done")).toBeInTheDocument();
    window.localStorage.clear();
  });

  it("writes the current step to the URL and follows browser back", () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(window.location.search).toContain("step=khelo");
    window.history.pushState({}, "", "/models/linear?step=dekho");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    window.history.pushState({}, "", "/");
  });

  it("links back to the model map", () => {
    renderShell();

    expect(
      screen.getByRole("link", { name: /Back to model map/i }),
    ).toHaveAttribute("href", "/");
  });

  it("reports the step left as complete when Next is clicked", () => {
    const completed: StepId[] = [];
    renderShell({ onStepComplete: (step) => completed.push(step) });

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(completed).toEqual(["dekho"]);
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
    expect(completed).toEqual(["dekho", "khelo"]);
  });

  it("does not report a step as complete when going back", () => {
    const completed: StepId[] = [];
    renderShell({ onStepComplete: (step) => completed.push(step) });

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Back$/i }));
    expect(completed).toEqual(["dekho"]);
  });

  it("reports the test step as complete when Finish lab is clicked", () => {
    const completed: StepId[] = [];
    renderShell({ onStepComplete: (step) => completed.push(step) });

    for (let index = 0; index < 4; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: /^Next:/i }));
    }
    expect(completed).toEqual(["dekho", "khelo", "samjho", "train"]);
    fireEvent.click(screen.getByRole("link", { name: /Finish lab/i }));
    expect(completed).toEqual(["dekho", "khelo", "samjho", "train", "test"]);
  });

  it("shows Done for a step when the completed steps prop changes", () => {
    const { rerender } = renderShell({ completedSteps: [] });

    expect(stepButton("Dekho")).not.toHaveTextContent("Done");
    rerender(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit one straight line through the points."
        steps={panels()}
        completedSteps={["dekho"]}
      />,
    );
    expect(stepButton("Dekho")).toHaveTextContent("Done");
  });

  it("renders the current step area as a glass panel in the current step accent", () => {
    renderShell();

    const panel = screen.getByRole("region", { name: "Dekho step" });
    expect(panel).toHaveClass("lab-glass");
    expect(panel.style.borderColor).toBe("rgb(45, 212, 191)");
  });

  it("keeps the glass step panel and the current accent when the step changes", () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(screen.getByText("Khelo panel body")).toBeInTheDocument();
    const panel = screen.getByRole("region", { name: "Khelo step" });
    expect(panel).toHaveClass("lab-glass");
    expect(panel.style.borderColor).toBe("rgb(129, 140, 248)");
  });

  it("renders StepNav buttons with neubrutalist borders, hard shadows, and a 44px touch target", () => {
    render(
      <StepNav
        currentStep="khelo"
        furthestStep="khelo"
        completedSteps={["dekho"]}
        onSelect={() => {}}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Lab steps" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    for (const button of buttons) {
      expect(button).toHaveClass("lab-step-nav");
      expect(button.style.borderWidth).toBe("2px");
      expect(button.style.boxShadow).toMatch(/[34]px [34]px/);
      expect(button).toHaveClass("min-h-11");
    }
    expect(stepButton("Khelo").style.boxShadow).toContain("4px 4px");
    expect(stepButton("Khelo")).toHaveAttribute("aria-current", "step");
    expect(stepButton("Dekho")).toHaveTextContent("Done");
  });

  it("still blocks a forward jump from StepNav after a step change, and still allows going back", () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(stepButton("Train Karo")).toBeDisabled();
    fireEvent.click(stepButton("Train Karo"));
    expect(screen.getByText("Khelo panel body")).toBeInTheDocument();
    fireEvent.click(stepButton("Dekho"));
    expect(screen.getByText("Dekho panel body")).toBeInTheDocument();
    expect(stepButton("Dekho")).not.toBeDisabled();
  });
});
