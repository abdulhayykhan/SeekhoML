import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { QuizEngine } from "./QuizEngine";
import type { QuizQuestion } from "@/lib/content/model-content";

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    topic: "What linear regression does",
    question: "What does linear regression learn from the data?",
    options: [
      "One straight line that best fits the points",
      "One curved boundary between two classes",
      "A set of clusters around centroids",
      "A tree of yes or no splits",
    ],
    correctOptionIndex: 0,
    explanation: "It fits a single straight line, y = mx + c.",
  },
  {
    id: "q2",
    topic: "Using y = mx + c",
    question: "With m = 2 and c = 1, what is y when x = 3?",
    options: ["5", "6", "7", "8"],
    correctOptionIndex: 2,
    explanation: "y = 2 * 3 + 1 = 7.",
  },
];

describe("QuizEngine", () => {
  it("renders one question at a time with topic, text, and 4 options", () => {
    render(<QuizEngine questions={SAMPLE_QUESTIONS} />);

    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("What linear regression does")).toBeInTheDocument();
    expect(
      screen.getByText("What does linear regression learn from the data?"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("With m = 2 and c = 1, what is y when x = 3?"),
    ).not.toBeInTheDocument();
  });

  it("shows Correct feedback with the explanation for a correct answer", () => {
    const onAnswer = vi.fn();
    render(<QuizEngine questions={SAMPLE_QUESTIONS} onAnswer={onAnswer} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(
      screen.getByText("It fits a single straight line, y = mx + c."),
    ).toBeInTheDocument();
    expect(onAnswer).toHaveBeenCalledWith({
      questionId: "q1",
      selectedOptionIndex: 0,
      correctOptionIndex: 0,
      correct: true,
    });
  });

  it("shows Incorrect feedback with the explanation for a wrong answer", () => {
    const onAnswer = vi.fn();
    render(<QuizEngine questions={SAMPLE_QUESTIONS} onAnswer={onAnswer} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One curved boundary between two classes",
      }),
    );

    expect(screen.getByText("Incorrect")).toBeInTheDocument();
    expect(
      screen.getByText("It fits a single straight line, y = mx + c."),
    ).toBeInTheDocument();
    expect(onAnswer).toHaveBeenCalledWith({
      questionId: "q1",
      selectedOptionIndex: 1,
      correctOptionIndex: 0,
      correct: false,
    });
  });

  it("only allows Next after answering, and moves to the next question", () => {
    render(<QuizEngine questions={SAMPLE_QUESTIONS} />);

    expect(
      screen.queryByRole("button", { name: "Next question" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));

    expect(screen.getByText("Question 2 of 2")).toBeInTheDocument();
    expect(
      screen.getByText("With m = 2 and c = 1, what is y when x = 3?"),
    ).toBeInTheDocument();
  });

  it("ignores a second option click after answering", () => {
    const onAnswer = vi.fn();
    render(<QuizEngine questions={SAMPLE_QUESTIONS} onAnswer={onAnswer} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "One curved boundary between two classes",
      }),
    );

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Correct")).toBeInTheDocument();
  });

  it("shows a results screen with score, percentage, and time taken", () => {
    const onComplete = vi.fn();
    render(
      <QuizEngine questions={SAMPLE_QUESTIONS} onComplete={onComplete} />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));

    expect(screen.getByTestId("quiz-results")).toBeInTheDocument();
    expect(screen.getByText("1 out of 2 correct")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText(/Time taken:/)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0]).toMatchObject({
      score: 1,
      total: 2,
      percentage: 50,
    });
    expect(onComplete.mock.calls[0][0].answers).toHaveLength(2);
  });

  it("shows a review screen with learner answers, correct answers, and explanations", () => {
    render(<QuizEngine questions={SAMPLE_QUESTIONS} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One curved boundary between two classes",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    fireEvent.click(screen.getByRole("button", { name: "Review answers" }));

    expect(screen.getByTestId("quiz-review")).toBeInTheDocument();
    expect(
      screen.getByText("What does linear regression learn from the data?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your answer: One curved boundary between two classes",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Correct answer: One straight line that best fits the points",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("It fits a single straight line, y = mx + c."),
    ).toBeInTheDocument();
    expect(screen.getByText("Your answer: 7")).toBeInTheDocument();
    expect(screen.getByText("Correct answer: 7")).toBeInTheDocument();
  });

  it("retakes the quiz from the first question", () => {
    render(<QuizEngine questions={SAMPLE_QUESTIONS} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));

    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument();
    expect(
      screen.queryByTestId("quiz-results"),
    ).not.toBeInTheDocument();
  });

  it("handles an empty question list without crashing", () => {
    const onComplete = vi.fn();
    render(<QuizEngine questions={[]} onComplete={onComplete} />);

    expect(screen.getByText("No quiz questions yet.")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });
});
