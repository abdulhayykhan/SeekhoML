import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QuizEngine } from "./QuizEngine";
import { LinearLab } from "./lab/LinearLab";
import type { QuizQuestion } from "@/lib/content/model-content";
import { generateMetadata as modelMetadata } from "@/app/models/[slug]/page";
import { generateMetadata as foundationMetadata } from "@/app/foundations/[slug]/page";

const QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    topic: "Topic",
    question: "Pick the right one?",
    options: ["Wrong", "Right", "Also wrong", "No"],
    correctOptionIndex: 1,
    explanation: "Right is right.",
    optionFeedback: ["No.", "Yes.", "No.", "No."],
  },
];

describe("audit group 5 part 2", () => {
  it("quiz shows best and last score, highlights correct in text, retake clears", () => {
    render(<QuizEngine questions={QUESTIONS} bestScore={80} lastScore={60} />);
    expect(screen.getByText(/Best score: 80%\. Last score: 60%\./)).toBeInTheDocument();
    const wrong = screen.getByRole("button", { name: /Wrong/ });
    expect(wrong).not.toHaveAttribute("aria-pressed");
    fireEvent.click(wrong);
    expect(screen.getByText("Correct answer")).toBeInTheDocument();
    expect(screen.getByText("Your answer")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    expect(screen.getByText(/Best score: 80%\. Last score: 0%\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    expect(screen.queryByText("Correct answer")).not.toBeInTheDocument();
    expect(screen.queryByText("Your answer")).not.toBeInTheDocument();
  });

  it("hidden dataset has blind search controls in Test, B15", () => {
    render(<LinearLab initialStep="test" />);
    expect(screen.getByText(/blind search/i)).toBeInTheDocument();
    expect(screen.getByText(/hidden points stay hidden/i)).toBeInTheDocument();
    const slopes = screen.getAllByLabelText("Slope m");
    expect(slopes.length).toBeGreaterThan(0);
    const before = screen.getByText(/Hidden dataset loss \(MSE\):/).textContent;
    fireEvent.change(slopes[slopes.length - 1], { target: { value: "1" } });
    const intercepts = screen.getAllByLabelText("Intercept c");
    fireEvent.change(intercepts[intercepts.length - 1], { target: { value: "1" } });
    expect(screen.getByText(/Hidden dataset loss \(MSE\): 0\.0000/)).toBeInTheDocument();
    expect(before).not.toContain("0.0000");
  });

  it("lab titles do not duplicate the brand, B17", async () => {
    const model = await modelMetadata({ params: Promise.resolve({ slug: "linear" }) });
    expect(model.title).toBe("Linear Regression lab");
    const foundation = await foundationMetadata({
      params: Promise.resolve({ slug: "train-test-split" }),
    });
    expect(String(foundation.title)).not.toContain("SeekhoML");
    expect(String(foundation.title)).toMatch(/mini-lab$/);
  });
});
