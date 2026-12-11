import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import Home from "@/app/page";
import NotFound from "@/app/not-found";
import {
  PROGRESS_STORAGE_KEY,
  readProgress,
} from "@/lib/progress/progress";

import { BiasVarianceLab } from "./BiasVarianceLab";
import { LossCurveLab } from "./LossCurveLab";
import { OverfittingUnderfittingLab } from "./OverfittingUnderfittingLab";
import { TrainTestSplitLab } from "./TrainTestSplitLab";

describe("audit group 7, branded 404", () => {
  it("shows a branded not found page with a way back", () => {
    render(<NotFound />);
    expect(
      screen.getByRole("heading", { name: /page not found/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to the model map/i }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: /linear regression lab/i }),
    ).toHaveAttribute("href", "/models/linear");
  });
});

describe("audit group 7, foundations Khelo value persists", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("train test split restores the test share after a remount", async () => {
    const first = render(<TrainTestSplitLab initialStep="khelo" />);
    fireEvent.change(screen.getByLabelText("Test share percent"), {
      target: { value: "40" },
    });
    expect(
      readProgress()["train-test-split"]?.trainedState?.value,
    ).toBe(40);
    first.unmount();
    render(<TrainTestSplitLab initialStep="khelo" />);
    await waitFor(() =>
      expect(screen.getByText(/Test: 8 points \(40%\)/)).toBeInTheDocument(),
    );
  });

  it("overfitting restores the degree after a remount", async () => {
    const first = render(
      <OverfittingUnderfittingLab initialStep="khelo" />,
    );
    fireEvent.change(screen.getByLabelText("Polynomial degree"), {
      target: { value: "5" },
    });
    expect(
      readProgress()["overfitting-underfitting"]?.trainedState?.value,
    ).toBe(5);
    first.unmount();
    render(<OverfittingUnderfittingLab initialStep="khelo" />);
    await waitFor(() =>
      expect(screen.getByText(/Current degree: 5/)).toBeInTheDocument(),
    );
  });

  it("bias variance restores the flexibility after a remount", async () => {
    const first = render(<BiasVarianceLab initialStep="khelo" />);
    fireEvent.change(screen.getByLabelText("Flexibility"), {
      target: { value: "4" },
    });
    expect(readProgress()["bias-variance"]?.trainedState?.value).toBe(4);
    first.unmount();
    render(<BiasVarianceLab initialStep="khelo" />);
    await waitFor(() =>
      expect(screen.getByText(/Current flexibility: 4/)).toBeInTheDocument(),
    );
  });

  it("loss curve restores curve and epoch after a remount", async () => {
    const first = render(<LossCurveLab initialStep="khelo" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Train falling, validation rising" }),
    );
    fireEvent.change(screen.getByLabelText("Epoch"), {
      target: { value: "5" },
    });
    const snapshot = readProgress()["loss-curve"]?.trainedState;
    expect(snapshot?.value).toBe(5);
    expect(snapshot?.curve).toBe("overfitting");
    first.unmount();
    render(<LossCurveLab initialStep="khelo" />);
    await waitFor(() =>
      expect(
        screen.getByText(/Current curve: Train falling, validation rising, epoch 5/),
      ).toBeInTheDocument(),
    );
  });

  it("old progress without a snapshot still opens at the defaults", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        "train-test-split": {
          completedSteps: ["dekho"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    );
    render(<TrainTestSplitLab initialStep="khelo" />);
    await waitFor(() =>
      expect(screen.getByText(/Test: 4 points \(20%\)/)).toBeInTheDocument(),
    );
  });
});

describe("audit group 7, progress import on the home page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function importFile(contents: string) {
    const input = screen.getByLabelText(/import progress file/i);
    const file = new File([contents], "seekhoml-progress.json", {
      type: "application/json",
    });
    fireEvent.change(input, { target: { files: [file] } });
  }

  it("imports a valid file only after confirm, replacing progress", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        knn: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
      }),
    );
    render(<Home />);
    await screen.findByRole("button", { name: "Import progress" });
    importFile(
      JSON.stringify({
        linear: {
          completedSteps: ["dekho", "khelo"],
          bestQuizScore: null,
          challengesPassed: [],
        },
      }),
    );
    const confirm = await screen.findByRole("button", {
      name: "Confirm import",
    });
    // Nothing is replaced before the confirm.
    expect(readProgress().knn).toBeDefined();
    expect(readProgress().linear).toBeUndefined();
    fireEvent.click(confirm);
    await waitFor(() => expect(readProgress().linear).toBeDefined());
    expect(readProgress().knn).toBeUndefined();
    expect(
      await screen.findByText(/progress imported/i),
    ).toBeInTheDocument();
  });

  it("rejects a corrupt file and leaves progress untouched", async () => {
    const saved = JSON.stringify({
      knn: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
    });
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, saved);
    render(<Home />);
    await screen.findByRole("button", { name: "Import progress" });
    importFile("{broken json");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /not valid JSON/i,
    );
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(saved);
  });
});
