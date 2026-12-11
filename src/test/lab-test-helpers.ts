/**
 * Shared helpers for lab component tests.
 *
 * Every lab test needs the same three things: a clean progress store
 * and URL before each test, a way to read the saved progress back,
 * and a way to answer the whole quiz correctly. They live here once
 * instead of being copied into each lab test file. Assertions stay
 * in the test files themselves.
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { expect } from "vitest";

import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

/** Clear saved progress and reset the URL, as a fresh visit would. */
export function resetLabTestState(): void {
  window.localStorage.clear();
  window.history.pushState({}, "", "/");
}

/** The progress store exactly as the lab saved it in localStorage. */
export function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

/** Click through the quiz choosing the correct answer every time. */
export function answerQuizCorrectly(correctAnswers: readonly string[]): void {
  for (const answer of correctAnswers) {
    fireEvent.click(screen.getByRole("button", { name: answer }));
    fireEvent.click(
      screen.getByRole("button", { name: /Next question|See results/i }),
    );
  }
}

/** Click the Check button of the named challenge. */
export function checkChallenge(title: string): void {
  fireEvent.click(screen.getByRole("button", { name: `Check ${title}` }));
}

/** Go from the Train step to the Test step. */
export function goToTestFromTrain(): void {
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
}

/** Walk forward from Khelo through Samjho and Train to Test. */
export function goToTestFromKhelo(): void {
  fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
  goToTestFromTrain();
}

/** A Next.js lab route page component, as the route tests call it. */
export type LabRoutePage = (props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ step?: string }>;
}) => Promise<ReactElement>;

/** Render a lab route page for a slug, optionally on a given step. */
export async function renderLabRoute(
  page: LabRoutePage,
  slug: string,
  step?: string,
) {
  const element = await page({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve(step ? { step } : {}),
  });
  const result = render(element);
  // Labs load through per slug dynamic imports (Step 6.4), so wait
  // for the loading fallback to be replaced by the lab, or for the
  // Coming soon heading on an unknown slug.
  await waitFor(
    () => {
      expect(screen.queryByText("Loading lab")).not.toBeInTheDocument();
    },
    { timeout: 10000 },
  );
  return result;
}

/**
 * Check a rendered lab route shows its title heading, its tagline
 * when it has one, and the lab step navigation.
 */
export function expectLabRoute(title: string, tagline?: string): void {
  expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
  if (tagline) {
    expect(screen.getByText(tagline)).toBeInTheDocument();
  }
  expect(
    screen.getByRole("navigation", { name: "Lab steps" }),
  ).toBeInTheDocument();
}

/** Check a rendered route is the Coming soon page, with no lab nav. */
export function expectComingSoonRoute(): void {
  expect(
    screen.getByRole("heading", { name: /Coming soon/i }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("navigation", { name: "Lab steps" }),
  ).not.toBeInTheDocument();
}
