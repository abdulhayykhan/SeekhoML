import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { PROGRESS_STORAGE_KEY } from "@/lib/progress/progress";

import Home from "./page";

function saveProgress(value: unknown) {
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(value));
}

describe("SeekhoML home page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the SeekhoML title and tagline", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "SeekhoML" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Learn core machine learning by seeing it, playing with it, and training it yourself.",
      ),
    ).toBeInTheDocument();
  });

  it("renders all five models in order with type, tagline, and five steps", () => {
    render(<Home />);

    const titles = [
      "Linear Regression",
      "Logistic Regression",
      "Decision Tree",
      "K-Nearest Neighbours",
      "K-Means",
    ];
    for (const title of titles) {
      expect(
        screen.getByRole("heading", { name: title }),
      ).toBeInTheDocument();
    }
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings.slice(0, 5)).toEqual(titles);

    expect(screen.getByText("Fit one straight line through the points."))
      .toBeInTheDocument();
    expect(screen.getByText("Draw a boundary that separates two classes."))
      .toBeInTheDocument();
    expect(screen.getByText("Regression")).toBeInTheDocument();
    expect(screen.getAllByText("Classification")).toHaveLength(3);
    expect(screen.getByText("Clustering")).toBeInTheDocument();

    for (const step of ["Dekho", "Khelo", "Samjho", "Train Karo", "Test Karo"]) {
      expect(screen.getAllByText(step)).toHaveLength(5);
    }
  });

  it("renders all four foundations as short mini-labs", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "Foundations" }),
    ).toBeInTheDocument();
    for (const title of [
      "Train / Test Split",
      "Overfitting vs Underfitting",
      "Bias and Variance",
      "How to Read a Loss Curve",
    ]) {
      expect(
        screen.getByRole("heading", { name: title }),
      ).toBeInTheDocument();
    }
    expect(screen.getAllByText("Short mini-lab")).toHaveLength(4);
    expect(screen.getAllByText("Mini-lab")).toHaveLength(4);
  });

  it("shows 0 of 5 steps for every model when no progress exists", () => {
    render(<Home />);

    expect(screen.getAllByText("0 of 5 steps")).toHaveLength(5);
    for (const title of [
      "Linear Regression",
      "Logistic Regression",
      "Decision Tree",
      "K-Nearest Neighbours",
      "K-Means",
    ]) {
      const bar = screen.getByRole("progressbar", {
        name: `${title} progress`,
      });
      expect(bar).toHaveAttribute("aria-valuenow", "0");
    }
  });

  it("shows a start action linking to the Linear Regression lab when no progress exists", () => {
    render(<Home />);

    expect(
      screen.getByRole("link", { name: /Start with Linear Regression/i }),
    ).toHaveAttribute("href", "/models/linear");
    expect(
      screen.queryByText("Continue where you left off"),
    ).not.toBeInTheDocument();
  });

  it("shows progress, a continue card, and the next step when progress exists", async () => {
    saveProgress({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: [],
      },
    });
    render(<Home />);

    expect(
      await screen.findByText("Continue where you left off"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Continue Linear Regression/i }),
    ).toHaveAttribute("href", "/models/linear?step=samjho");
    expect(screen.getByText(/Next up: Samjho/)).toBeInTheDocument();
    expect(screen.getByText(/2 of 5 steps/)).toBeInTheDocument();
    expect(screen.getAllByText("0 of 5 steps")).toHaveLength(4);
    expect(
      screen.getByRole("progressbar", { name: "Linear Regression progress" }),
    ).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByText(/Best quiz score: 80%/)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Start with Linear Regression/i }),
    ).not.toBeInTheDocument();
  });

  it("shows corrupt saved progress as 0 of 5 with no error", async () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, "not json {");
    render(<Home />);

    expect(await screen.findAllByText("0 of 5 steps")).toHaveLength(5);
    expect(
      screen.getByRole("link", { name: /Start with Linear Regression/i }),
    ).toBeInTheDocument();
  });

  it("links only the Linear Regression card to its lab, and the rest stay Coming soon", () => {
    render(<Home />);

    expect(screen.getByText("Available")).toBeInTheDocument();
    expect(screen.getAllByText("Coming soon")).toHaveLength(8);
    const linearCard = screen
      .getByRole("heading", { name: "Linear Regression" })
      .closest("article");
    expect(linearCard).not.toBeNull();
    expect(within(linearCard as HTMLElement).queryByText("Coming soon")).toBeNull();
    const openLab = within(linearCard as HTMLElement).getByRole("link", {
      name: "Open lab",
    });
    expect(openLab).toHaveAttribute("href", "/models/linear");
    for (const title of [
      "Logistic Regression",
      "Decision Tree",
      "K-Nearest Neighbours",
      "K-Means",
    ]) {
      const card = screen
        .getByRole("heading", { name: title })
        .closest("article");
      expect(within(card as HTMLElement).queryByRole("link")).toBeNull();
    }
    const labLinks = screen
      .getAllByRole("link")
      .filter((link) =>
        (link.getAttribute("href") ?? "").startsWith("/models/"),
      );
    expect(labLinks).toHaveLength(2);
    expect(labLinks[0]).toHaveAttribute("href", "/models/linear");
    expect(labLinks[1]).toHaveAttribute("href", "/models/linear");
  });

  it("marks completed steps on a model card", async () => {
    saveProgress({
      linear: {
        completedSteps: ["dekho"],
        bestQuizScore: null,
        challengesPassed: [],
      },
    });
    render(<Home />);

    await screen.findByText("Continue where you left off");
    const linearCard = screen
      .getByRole("heading", { name: "Linear Regression" })
      .closest("article");
    expect(within(linearCard as HTMLElement).getByText("Done")).toBeInTheDocument();
  });
});
