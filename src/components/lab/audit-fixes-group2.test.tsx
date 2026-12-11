/**
 * Audit fix pass group 2 regression tests.
 *
 * Covers progress writes that must not erase another tab, continue
 * and empty states, the false zero-progress flash, storage failure
 * notices, Test completion by quiz or challenge evidence only, known
 * challenge counts on home cards, reset and export, and skip links.
 */

import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import AboutPage from "@/app/about/page";
import {
  PROGRESS_STORAGE_KEY,
  readProgress,
  type LabId,
} from "@/lib/progress/progress";

import { LinearLab } from "./LinearLab";
import { TrainTestSplitLab } from "./TrainTestSplitLab";
import { useLabProgress } from "./use-lab-progress";
import { TRAIN_TEST_QUIZ } from "@/lib/foundations/train-test-split";
import { answerQuizCorrectly } from "@/test/lab-test-helpers";

const ALL_LAB_IDS: LabId[] = [
  "linear",
  "logistic",
  "decision-tree",
  "knn",
  "kmeans",
  "train-test-split",
  "overfitting-underfitting",
  "bias-variance",
  "loss-curve",
];

function saveProgress(value: unknown) {
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(value));
}

const partial = (steps: string[]) => ({
  completedSteps: steps,
  bestQuizScore: null,
  challengesPassed: [],
});
const complete = {
  completedSteps: ["dekho", "khelo", "samjho", "train", "test"],
  bestQuizScore: 80,
  challengesPassed: [],
};

beforeEach(() => {
  window.localStorage.clear();
  window.history.pushState({}, "", "/");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("two-tab progress writes, finding 5", () => {
  it.each(ALL_LAB_IDS)(
    "%s preserves an external write made between mount and a local write",
    async (labId) => {
      const { result } = renderHook(() => useLabProgress(labId));
      await waitFor(() => expect(result.current.progress).toEqual({}));
      // Another tab writes a different lab after this tab mounted.
      const other = labId === "knn" ? "linear" : "knn";
      saveProgress({ [other]: partial(["dekho", "khelo"]) });
      act(() => result.current.handleStepComplete("dekho"));
      const saved = readProgress();
      expect(saved[other]?.completedSteps).toEqual(["dekho", "khelo"]);
      expect(saved[labId]?.completedSteps).toEqual(["dekho"]);
      expect(saved.lastActive).toEqual({ labId, step: "dekho" });
    },
  );

  it("a lab step change preserves external progress and records last active", async () => {
    render(<LinearLab initialStep="dekho" />);
    await screen.findByRole("button", { name: /Next: Khelo/ });
    saveProgress({ knn: partial(["dekho", "khelo"]) });
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    const saved = readProgress();
    expect(saved.knn?.completedSteps).toEqual(["dekho", "khelo"]);
    expect(saved.linear?.completedSteps).toEqual(["dekho"]);
    expect(saved.lastActive).toEqual({ labId: "linear", step: "khelo" });
  });
});

describe("Test completion rule, finding 32", () => {
  it("clicking Finish lab alone does not complete Test or stamp a streak day", async () => {
    render(<LinearLab initialStep="test" />);
    expect(
      await screen.findByText(/Test Karo completes when you submit the quiz/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Finish lab/i }));
    const saved = readProgress();
    expect(saved.linear?.completedSteps ?? []).not.toContain("test");
    expect(saved.activityDates).toBeUndefined();
    expect(saved.lastActive).toEqual({ labId: "linear", step: "test" });
  });

  it("submitting the quiz completes Test", async () => {
    render(<TrainTestSplitLab initialStep="test" />);
    await screen.findByText("Question 1 of 4");
    expect(
      readProgress()["train-test-split"]?.completedSteps ?? [],
    ).not.toContain("test");
    answerQuizCorrectly(
      TRAIN_TEST_QUIZ.map(
        (question) => question.options[question.correctOptionIndex],
      ),
    );
    const saved = readProgress();
    expect(saved["train-test-split"]?.completedSteps).toContain("test");
    expect(saved["train-test-split"]?.bestQuizScore).toBe(100);
    expect(saved.activityDates).toHaveLength(1);
  });

  it("giving up on a challenge completes Test", async () => {
    render(<TrainTestSplitLab initialStep="test" />);
    const giveUp = await screen.findByRole("button", {
      name: /Give up on Set the test share for a standard split/i,
    });
    fireEvent.click(giveUp);
    const saved = readProgress();
    expect(saved["train-test-split"]?.completedSteps).toContain("test");
    expect(saved["train-test-split"]?.challengesGivenUp).toEqual([
      "set-test-share-to-20-percent",
    ]);
    expect(saved.activityDates).toHaveLength(1);
  });
});

describe("storage failure notice, finding 15", () => {
  it("shows one notice in a lab when storage writes throw, without repeating it", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<LinearLab initialStep="dekho" />);
    expect(
      await screen.findByText(/Progress will not be saved in this browser/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    expect(
      screen.getAllByText(/Progress will not be saved in this browser/),
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(
      screen.queryByText(/Progress will not be saved in this browser/),
    ).not.toBeInTheDocument();
  });

  it("shows one notice on home when storage writes throw", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<Home />);
    expect(
      await screen.findByText(/Progress will not be saved in this browser/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Progress will not be saved in this browser/),
    ).toHaveLength(1);
  });
});

describe("home progress states, findings 7, 14, and 33", () => {
  it("shows a neutral loading placeholder instead of a false zero flash", async () => {
    saveProgress({ linear: complete });
    render(<Home />);
    expect(screen.getByText("Loading your progress...")).toBeInTheDocument();
    expect(screen.queryByText("0% complete")).not.toBeInTheDocument();
    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
    expect(await screen.findByText(/11% complete/)).toBeInTheDocument();
  });

  it("continues a foundations-only partial lab", async () => {
    saveProgress({ "bias-variance": partial(["dekho", "khelo"]) });
    render(<Home />);
    expect(
      await screen.findByText("Continue where you left off"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /Continue Bias and Variance/i })[0],
    ).toHaveAttribute("href", "/foundations/bias-variance?step=samjho");
    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
  });

  it("continues the last active lab instead of the first partial in map order", async () => {
    saveProgress({
      linear: partial(["dekho"]),
      knn: partial(["dekho", "khelo"]),
      lastActive: { labId: "knn", step: "samjho" },
    });
    render(<Home />);
    expect(
      (await screen.findAllByRole("link", {
        name: /Continue K-Nearest Neighbours/i,
      }))[0],
    ).toHaveAttribute("href", "/models/knn?step=samjho");
  });

  it("shows a distinct all-complete message to a finisher", async () => {
    saveProgress(
      Object.fromEntries(ALL_LAB_IDS.map((labId) => [labId, complete])),
    );
    render(<Home />);
    expect(await screen.findByText("All labs complete")).toBeInTheDocument();
    expect(screen.getByText(/You finished all 9 labs/)).toBeInTheDocument();
    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("Continue where you left off"),
    ).not.toBeInTheDocument();
  });

  it("does not say no progress yet when a lab is finished and none is partial", async () => {
    saveProgress({ linear: complete });
    render(<Home />);
    expect(await screen.findByText("Nice work so far")).toBeInTheDocument();
    expect(screen.getByText(/You finished 1 lab\./)).toBeInTheDocument();
    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
  });

  it("counts only known challenge ids on model and foundations cards", async () => {
    saveProgress({
      linear: {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: [
          "reach-mse-below-0-05",
          "unknown-id",
          "another-unknown",
        ],
      },
      "train-test-split": {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: ["set-test-share-to-20-percent", "unknown-id"],
      },
      knn: {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: ["unknown-only"],
      },
    });
    render(<Home />);
    const linearCard = (
      await screen.findByRole("heading", { name: "Linear Regression" })
    ).closest("article") as HTMLElement;
    expect(
      await within(linearCard).findByText(/1 of 3 challenges passed/),
    ).toBeInTheDocument();
    const splitCard = screen
      .getByRole("heading", { name: "Train / Test Split" })
      .closest("article") as HTMLElement;
    expect(
      within(splitCard).getByText(/1 of 1 challenges passed/),
    ).toBeInTheDocument();
    const knnCard = screen
      .getByRole("heading", { name: "K-Nearest Neighbours" })
      .closest("article") as HTMLElement;
    expect(
      within(knnCard).getByText(/0 of 3 challenges passed/),
    ).toBeInTheDocument();
  });
});

describe("reset, export, and skip links", () => {
  it("resets progress only after confirm, and cancel keeps it", async () => {
    saveProgress({ linear: partial(["dekho", "khelo"]) });
    render(<Home />);
    await screen.findByText("Continue where you left off");
    fireEvent.click(screen.getByRole("button", { name: "Reset progress" }));
    expect(screen.getByText(/Reset all progress\?/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(readProgress().linear?.completedSteps).toEqual(["dekho", "khelo"]);
    fireEvent.click(screen.getByRole("button", { name: "Reset progress" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
    expect(
      window.localStorage.getItem(PROGRESS_STORAGE_KEY),
    ).toBeNull();
    expect(await screen.findByText(/No progress yet/)).toBeInTheDocument();
    expect(screen.getByText("0% complete")).toBeInTheDocument();
  });

  it("exports progress JSON in the saved shape", async () => {
    const store = {
      linear: partial(["dekho"]),
      activityDates: ["2026-12-11"],
      lastActive: { labId: "linear", step: "khelo" },
    };
    saveProgress(store);
    let exported: Blob | null = null;
    const createObjectURL = vi.fn((blob: Blob) => {
      exported = blob;
      return "blob:seekhoml-progress";
    });
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL: vi.fn(),
    });
    render(<Home />);
    await screen.findByText("Continue where you left off");
    fireEvent.click(screen.getByRole("button", { name: "Export progress" }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(exported).not.toBeNull();
    const text = await (exported as unknown as Blob).text();
    expect(JSON.parse(text)).toEqual(store);
    vi.unstubAllGlobals();
  });

  it("home and About start with a skip link to main content", () => {
    const { unmount } = render(<Home />);
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveAttribute("href", "#main-content");
    expect(document.getElementById("main-content")?.tagName).toBe("MAIN");
    unmount();
    render(<AboutPage />);
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveAttribute("href", "#main-content");
    expect(document.getElementById("main-content")?.tagName).toBe("MAIN");
  });
});
