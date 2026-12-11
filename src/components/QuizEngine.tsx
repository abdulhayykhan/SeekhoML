"use client";

/**
 * QuizEngine, Phase 1 Step 1.4.
 *
 * One question at a time, with instant feedback. The learner picks one
 * of four options, sees Correct or Incorrect with feedback on the
 * option they picked and the explanation, and only then moves on.
 * After the last question the results screen shows the score out of
 * the total, the percentage, and the time taken, plus a review of
 * every question with the learner answer, the correct answer, the
 * explanation, and, for wrong answers, the feedback on the option
 * they picked.
 *
 * Results are reported through onAnswer and onComplete callbacks only.
 * This component never writes to storage: the lab saves the reported
 * results to progress.
 */

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { Button } from "./ui/Button";
import type { QuizQuestion } from "@/lib/content/model-content";

export interface QuizAnswer {
  questionId: string;
  selectedOptionIndex: number;
  correctOptionIndex: number;
  correct: boolean;
}

export interface QuizResult {
  score: number;
  total: number;
  percentage: number;
  timeTakenSeconds: number;
  answers: QuizAnswer[];
}

export interface QuizEngineProps {
  questions: QuizQuestion[];
  onAnswer?: (answer: QuizAnswer) => void;
  onComplete?: (result: QuizResult) => void;
}

function formatTimeTaken(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

export function QuizEngine({
  questions,
  onAnswer,
  onComplete,
}: QuizEngineProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [showReview, setShowReview] = useState(false);
  const startedAtRef = useRef<number>(0);

  // The quiz clock starts after mount, so render stays pure.
  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  if (questions.length === 0) {
    return (
      <div className="lab-card">
        <h3 className="lab-card-title">Quiz</h3>
        <p className="text-base leading-7 text-muted">
          No quiz questions yet.
        </p>
      </div>
    );
  }

  const question = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answered = selectedOption !== null;
  const isCorrect =
    answered && selectedOption === question?.correctOptionIndex;

  function selectOption(optionIndex: number) {
    if (answered || !question) {
      return;
    }
    const answer: QuizAnswer = {
      questionId: question.id,
      selectedOptionIndex: optionIndex,
      correctOptionIndex: question.correctOptionIndex,
      correct: optionIndex === question.correctOptionIndex,
    };
    setSelectedOption(optionIndex);
    setAnswers((previous) => [...previous, answer]);
    onAnswer?.(answer);
  }

  function goNext() {
    if (!answered) {
      return;
    }
    if (!isLastQuestion) {
      setCurrentIndex((previous) => previous + 1);
      setSelectedOption(null);
      return;
    }
    const score = answers.filter((answer) => answer.correct).length;
    const completed: QuizResult = {
      score,
      total: questions.length,
      percentage: Math.round((score / questions.length) * 100),
      timeTakenSeconds: Math.max(
        0,
        Math.round((Date.now() - startedAtRef.current) / 1000),
      ),
      answers,
    };
    setResult(completed);
    setFinished(true);
    onComplete?.(completed);
  }

  function retake() {
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setFinished(false);
    setResult(null);
    setShowReview(false);
    startedAtRef.current = Date.now();
  }

  if (finished && result) {
    return (
      <motion.div
        data-testid="quiz-results"
        className="lab-card"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <h3 className="lab-card-title">Quiz results</h3>
        <p className="text-2xl font-bold text-foreground">
          {`${result.score} out of ${result.total} correct`}
        </p>
        <p className="mt-1 text-xl font-semibold" style={{ color: "#4ade80" }}>
          {`${result.percentage}%`}
        </p>
        <p className="mt-2 text-base text-muted">
          {`Time taken: ${formatTimeTaken(result.timeTakenSeconds)}`}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            variant="primary"
            accent="test"
            onClick={() => setShowReview((previous) => !previous)}
            aria-expanded={showReview}
          >
            {showReview ? "Hide review" : "Review answers"}
          </Button>
          <Button variant="secondary" accent="test" onClick={retake}>
            Retake quiz
          </Button>
        </div>
        {showReview ? (
          <div data-testid="quiz-review" className="mt-6 space-y-4">
            {questions.map((reviewQuestion, index) => {
              const answer = result.answers[index];
              const learnerOption =
                answer === undefined
                  ? "No answer"
                  : reviewQuestion.options[answer.selectedOptionIndex];
              return (
                <div
                  key={reviewQuestion.id}
                  className="rounded-lg border border-border bg-surface-raised px-4 py-3"
                >
                  <p className="text-sm font-semibold text-muted">
                    {`Question ${index + 1}: ${reviewQuestion.topic}`}
                  </p>
                  <p className="mt-1 font-semibold text-foreground">
                    {reviewQuestion.question}
                  </p>
                  <p className="mt-2 text-base text-foreground">
                    {`Your answer: ${learnerOption}`}
                  </p>
                  <p className="mt-1 text-base text-foreground">
                    {`Correct answer: ${reviewQuestion.options[reviewQuestion.correctOptionIndex]}`}
                  </p>
                  <p
                    className="mt-1 text-sm font-semibold"
                    style={{
                      color: answer?.correct ? "#4ade80" : "#fb7185",
                    }}
                  >
                    {answer?.correct ? "Correct" : "Incorrect"}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {reviewQuestion.explanation}
                  </p>
                  {answer && !answer.correct ? (
                    <>
                      <p className="mt-2 text-sm font-semibold text-foreground">
                        Feedback on your answer
                      </p>
                      <p className="mt-1 text-sm leading-6 text-foreground">
                        {
                          reviewQuestion.optionFeedback[
                            answer.selectedOptionIndex
                          ]
                        }
                      </p>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </motion.div>
    );
  }

  return (
    <div className="lab-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="lab-card-title">Quiz</h3>
        <p className="text-sm font-semibold text-muted">
          {`Question ${currentIndex + 1} of ${questions.length}`}
        </p>
      </div>
      <motion.div
        key={question.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <p
          className="mt-1 inline-block rounded-full border border-border bg-surface-raised px-3 py-1 text-xs font-semibold"
          style={{ color: "#4ade80" }}
        >
          {question.topic}
        </p>
        <p className="mt-3 text-lg font-semibold leading-8 text-foreground">
          {question.question}
        </p>
        <div className="mt-4 grid gap-3" role="group" aria-label="Answer options">
          {question.options.map((option, optionIndex) => {
            const isSelected = selectedOption === optionIndex;
            const isCorrectOption =
              optionIndex === question.correctOptionIndex;
            let optionClass =
              "w-full rounded-lg border-2 border-border bg-surface-raised px-4 py-3 text-left text-base font-medium text-foreground transition hover:border-[#4ade80]";
            if (answered && isCorrectOption) {
              optionClass =
                "w-full rounded-lg border-2 px-4 py-3 text-left text-base font-medium text-foreground transition";
            } else if (answered && isSelected && !isCorrectOption) {
              optionClass =
                "w-full rounded-lg border-2 px-4 py-3 text-left text-base font-medium text-foreground transition";
            }
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                aria-pressed={isSelected}
                onClick={() => selectOption(optionIndex)}
                className={optionClass}
                style={
                  answered && isCorrectOption
                    ? { borderColor: "#4ade80", background: "rgba(74, 222, 128, 0.12)" }
                    : answered && isSelected
                      ? { borderColor: "#fb7185", background: "rgba(251, 113, 133, 0.12)" }
                      : undefined
                }
              >
                <span aria-hidden="true" className="mr-2 font-bold text-muted">
                  {String.fromCodePoint(65 + optionIndex)}
                </span>
                {option}
              </button>
            );
          })}
        </div>
        {answered ? (
          <motion.div
            role="status"
            className="mt-4 rounded-lg border px-4 py-3"
            style={
              isCorrect
                ? {
                    borderColor: "#4ade80",
                    background: "rgba(74, 222, 128, 0.10)",
                  }
                : {
                    borderColor: "#fb7185",
                    background: "rgba(251, 113, 133, 0.10)",
                  }
            }
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <p
              className="font-bold"
              style={{ color: isCorrect ? "#4ade80" : "#fb7185" }}
            >
              {isCorrect ? "Correct" : "Incorrect"}
            </p>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Feedback on your answer
            </p>
            <p className="mt-1 text-base leading-7 text-foreground">
              {question.optionFeedback[selectedOption]}
            </p>
            <p className="mt-2 text-base leading-7 text-muted">
              {question.explanation}
            </p>
          </motion.div>
        ) : null}
        {answered ? (
          <div className="mt-5">
            <Button variant="primary" accent="test" onClick={goNext}>
              {isLastQuestion ? "See results" : "Next question"}
            </Button>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}
