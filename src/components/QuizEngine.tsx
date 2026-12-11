"use client";

/**
 * QuizEngine, Phase 1 Step 1.4.
 *
 * One question at a time, with instant feedback. The learner picks one
 * of four options, sees Correct or Incorrect with feedback on the
 * option they picked and the explanation, and only then moves on.
 * After the last question the results screen shows the score out of
 * the total, the percentage, and the time taken, plus a per-topic
 * breakdown with missed topics marked and a review link for every
 * missed question back to the lab step that teaches its topic
 * (Phase 5 Step 5.4, mapping in src/lib/content/quiz-review.ts),
 * and a review of every question with the learner answer, the
 * correct answer, the explanation, and, for wrong answers, the
 * feedback on the option they picked.
 *
 * Focus management, Phase 6 Step 6.4: answering disables the option
 * buttons, so focus moves to the Next or See results button instead
 * of being lost. Moving to a new question or retaking focuses the
 * question text, and finishing focuses the results heading. The
 * feedback itself is a status region, so it is announced as well.
 *
 * In-session state, audit fix pass group 1: inside a LabShell the
 * quiz saves a snapshot to the lab session on every change and
 * restores it on remount, so leaving the Test step and coming back
 * keeps the current question, the picked answer, and finished
 * results. Review links then switch step in page through the
 * session instead of reloading the page and destroying the results.
 * Standalone, with no session, review links stay plain anchors.
 *
 * Results are reported through onAnswer and onComplete callbacks only.
 * This component never writes to storage: the lab saves the reported
 * results to progress.
 */

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { Button } from "./ui/Button";
import type { QuizQuestion } from "@/lib/content/model-content";
import {
  reviewHref,
  reviewStepFor,
  topicBreakdown,
} from "@/lib/content/quiz-review";
import { STEP_ACCENTS } from "@/lib/design-tokens";
import { useLabSession } from "./lab/lab-session";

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
  /** Best saved quiz percentage for this lab, audit B16. */
  bestScore?: number | null;
  /** Most recent saved quiz percentage for this lab, audit B16. */
  lastScore?: number | null;
  onAnswer?: (answer: QuizAnswer) => void;
  onComplete?: (result: QuizResult) => void;
}

function ScoreLine({
  bestScore,
  lastScore,
}: {
  bestScore?: number | null;
  lastScore?: number | null;
}) {
  if (bestScore == null && lastScore == null) {
    return null;
  }
  return (
    <p className="mt-1 text-sm font-semibold text-muted">
      {[
        bestScore != null ? `Best score: ${bestScore}%` : null,
        lastScore != null ? `Last score: ${lastScore}%` : null,
      ]
        .filter(Boolean)
        .join(". ")}
      .
    </p>
  );
}

function formatTimeTaken(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

/**
 * Per-topic results breakdown, Phase 5 Step 5.4. Topics group in
 * first-appearance order with a correct count each. A missed topic
 * is marked in rose and lists one review link per missed question,
 * jumping to the exact lab step that teaches that topic on the
 * current lab path. A perfect score marks nothing missed and shows
 * no review links.
 */
function TopicBreakdown({
  questions,
  result,
}: {
  questions: QuizQuestion[];
  result: QuizResult;
}) {
  const session = useLabSession();
  const breakdown = topicBreakdown(questions, result.answers);
  const pathname =
    typeof window === "undefined" ? "" : window.location.pathname;
  const anyMissed = breakdown.some((entry) => entry.missed);
  return (
    <div className="mt-6">
      <h4 className="text-base font-bold text-foreground">
        Topic breakdown
      </h4>
      {anyMissed ? null : (
        <p className="mt-1 text-sm text-muted">
          No missed topics. Every topic is correct.
        </p>
      )}
      <ul data-testid="quiz-topic-breakdown" className="mt-3 space-y-3">
        {breakdown.map((entry) => {
          const missedQuestions = questions
            .map((question, index) => ({ question, index }))
            .filter(
              ({ question, index }) =>
                question.topic === entry.topic &&
                result.answers[index]?.correct !== true,
            );
          return (
            <li
              key={entry.topic}
              className="rounded-lg border px-4 py-3"
              style={{
                borderColor: entry.missed ? "#fb7185" : "#4ade80",
                background: entry.missed
                  ? "rgba(251, 113, 133, 0.08)"
                  : "rgba(74, 222, 128, 0.08)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {entry.topic}
                </span>
                <span className="text-sm font-semibold text-muted">
                  {`${entry.correct} of ${entry.total} correct`}
                </span>
                <span
                  className="text-sm font-bold"
                  style={{ color: entry.missed ? "#fb7185" : "#4ade80" }}
                >
                  {entry.missed ? "Missed" : "All correct"}
                </span>
              </div>
              {entry.missed ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {missedQuestions.map(({ question, index }) => {
                    const href = reviewHref(pathname, question.id);
                    const step = reviewStepFor(pathname, question.id);
                    if (href === null || step === null) {
                      return null;
                    }
                    const label = `Review question ${index + 1} in ${STEP_ACCENTS[step].label}`;
                    const className =
                      "inline-flex min-h-11 items-center rounded-lg border-2 border-border bg-surface-raised px-3 py-2 text-sm font-semibold text-foreground transition hover:border-[#a78bfa]";
                    // Inside a lab, switch step in page through the
                    // shell so the results survive the trip. A plain
                    // anchor would reload the page and destroy them.
                    return session ? (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => session.selectStep(step)}
                        className={className}
                      >
                        {label}
                      </button>
                    ) : (
                      <a key={question.id} href={href} className={className}>
                        {label}
                      </a>
                    );
                  })}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface QuizSnapshot {
  currentIndex: number;
  selectedOption: number | null;
  answers: QuizAnswer[];
  finished: boolean;
  result: QuizResult | null;
  showReview: boolean;
  startedAt: number;
}

export function QuizEngine({
  questions,
  bestScore,
  lastScore,
  onAnswer,
  onComplete,
}: QuizEngineProps) {
  const session = useLabSession();
  const sessionKey = `quiz:${questions.map((q) => q.id).join(",")}`;
  const [snapshot] = useState<QuizSnapshot | undefined>(() =>
    session?.getState<QuizSnapshot>(sessionKey),
  );
  const [currentIndex, setCurrentIndex] = useState(snapshot?.currentIndex ?? 0);
  const [selectedOption, setSelectedOption] = useState<number | null>(
    snapshot?.selectedOption ?? null,
  );
  const [answers, setAnswers] = useState<QuizAnswer[]>(snapshot?.answers ?? []);
  const [finished, setFinished] = useState(snapshot?.finished ?? false);
  const [result, setResult] = useState<QuizResult | null>(
    snapshot?.result ?? null,
  );
  const [showReview, setShowReview] = useState(snapshot?.showReview ?? false);
  const startedAtRef = useRef<number>(snapshot?.startedAt ?? 0);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousIndexRef = useRef(0);
  const focusQuestionRef = useRef(false);

  // The quiz clock starts after mount, so render stays pure. A
  // restored quiz keeps its original start time.
  useEffect(() => {
    if (startedAtRef.current === 0) {
      startedAtRef.current = Date.now();
    }
  }, []);

  // Save every change to the lab session, so unmounting on a step
  // change does not lose in-progress or finished quiz state.
  useEffect(() => {
    session?.setState(sessionKey, {
      currentIndex,
      selectedOption,
      answers,
      finished,
      result,
      showReview,
      startedAt: startedAtRef.current,
    } satisfies QuizSnapshot);
  }, [
    session,
    sessionKey,
    currentIndex,
    selectedOption,
    answers,
    finished,
    result,
    showReview,
  ]);

  const question = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answered = selectedOption !== null;
  const isCorrect =
    answered && selectedOption === question?.correctOptionIndex;

  // Step 6.4 focus moves. Effects run after the new element renders,
  // so the focus target exists.
  useEffect(() => {
    if (answered && !finished) {
      nextButtonRef.current?.focus();
    }
  }, [answered, currentIndex, finished]);
  useEffect(() => {
    if (previousIndexRef.current !== currentIndex) {
      previousIndexRef.current = currentIndex;
      questionRef.current?.focus();
    }
  }, [currentIndex]);
  useEffect(() => {
    if (finished) {
      resultsHeadingRef.current?.focus();
    } else if (focusQuestionRef.current) {
      focusQuestionRef.current = false;
      questionRef.current?.focus();
    }
  }, [finished]);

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
    focusQuestionRef.current = true;
    previousIndexRef.current = 0;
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
        <h3 ref={resultsHeadingRef} tabIndex={-1} className="lab-card-title">Quiz results</h3>
        <p className="text-2xl font-bold text-foreground">
          {`${result.score} out of ${result.total} correct`}
        </p>
        <p className="mt-1 text-xl font-semibold" style={{ color: "#4ade80" }}>
          {`${result.percentage}%`}
        </p>
        <p className="mt-2 text-base text-muted">
          {`Time taken: ${formatTimeTaken(result.timeTakenSeconds)}`}
        </p>
        <ScoreLine
          bestScore={
            bestScore == null
              ? result.percentage
              : Math.max(bestScore, result.percentage)
          }
          lastScore={result.percentage}
        />
        <TopicBreakdown questions={questions} result={result} />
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
      <ScoreLine bestScore={bestScore} lastScore={lastScore} />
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
        <p
          ref={questionRef}
          data-testid="quiz-question"
          tabIndex={-1}
          className="mt-2 text-base font-semibold leading-7 text-foreground sm:text-lg"
        >
          {question.question}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label="Answer options">
          {question.options.map((option, optionIndex) => {
            const isSelected = selectedOption === optionIndex;
            const isCorrectOption =
              optionIndex === question.correctOptionIndex;
            let optionClass =
              "min-h-11 w-full rounded-lg border-2 border-border bg-surface-raised px-3 py-2 text-left text-base font-medium text-foreground transition hover:border-[#4ade80]";
            if (answered && isCorrectOption) {
              optionClass =
                "min-h-11 w-full rounded-lg border-2 px-3 py-2 text-left text-base font-medium text-foreground transition";
            } else if (answered && isSelected && !isCorrectOption) {
              optionClass =
                "min-h-11 w-full rounded-lg border-2 px-3 py-2 text-left text-base font-medium text-foreground transition";
            }
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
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
                {answered && isCorrectOption ? (
                  <span className="ml-2 rounded-full bg-[#4ade80] px-2 py-0.5 text-xs font-bold text-[#0a0f1e]">
                    Correct answer
                  </span>
                ) : null}
                {answered && isSelected && !isCorrectOption ? (
                  <span className="ml-2 rounded-full bg-[#fb7185] px-2 py-0.5 text-xs font-bold text-[#0a0f1e]">
                    Your answer
                  </span>
                ) : null}
                {answered && isSelected && isCorrectOption ? (
                  <span className="ml-2 text-xs font-bold text-muted">
                    Your answer
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        {answered ? (
          <motion.div
            role="status"
            className="mt-3 rounded-lg border px-3 py-2"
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
            <p className="mt-1 text-sm leading-6 text-foreground sm:text-base">
              {question.optionFeedback[selectedOption]}
            </p>
            <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
              {question.explanation}
            </p>
          </motion.div>
        ) : null}
        {answered ? (
          <div className="mt-3">
            <Button ref={nextButtonRef} variant="primary" accent="test" onClick={goNext}>
              {isLastQuestion ? "See results" : "Next question"}
            </Button>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}
