import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
      screen.getAllByText(
        "Learn core machine learning by seeing it, playing with it, and training it yourself.",
      ),
    ).toHaveLength(2);
  });

  it("renders top navigation with section links and a Start learning action", () => {
    render(<Home />);

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).getByRole("link", { name: "SeekhoML" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      within(nav).getByRole("link", { name: "How it works" }),
    ).toHaveAttribute("href", "#how-it-works");
    expect(within(nav).getByRole("link", { name: "Models" })).toHaveAttribute(
      "href",
      "#models",
    );
    expect(
      within(nav).getByRole("link", { name: "Why SeekhoML" }),
    ).toHaveAttribute("href", "#why-seekhoml");
    expect(within(nav).getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "#faq",
    );
    expect(
      within(nav).getByRole("link", { name: "Start learning" }),
    ).toHaveAttribute("href", "#models");
  });

  it("renders the hero with both calls to action and honest facts", async () => {
    render(<Home />);

    // The third start link is in the progress area, which shows a
    // loading placeholder until saved progress loads.
    await waitFor(() =>
      expect(
        screen.getAllByRole("link", { name: "Start with Linear Regression" }),
      ).toHaveLength(3),
    );
    expect(
      screen.getByRole("link", { name: "Browse the model map" }),
    ).toHaveAttribute("href", "#models");
    for (const fact of [
      "5 models",
      "5 steps per lab",
      "In-browser models",
      "Free to use",
    ]) {
      // "Free to use" also appears as the heading of the free section,
      // so it matches more than one element on the page.
      expect(screen.getAllByText(fact).length).toBeGreaterThanOrEqual(1);
    }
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
    const modelsSection = document.getElementById("models");
    expect(modelsSection).not.toBeNull();
    const headings = within(modelsSection as HTMLElement)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(titles);

    expect(screen.getByText("Fit one straight line through the points."))
      .toBeInTheDocument();
    expect(screen.getByText("Draw a boundary that separates two classes."))
      .toBeInTheDocument();
    expect(screen.getByText("Regression")).toBeInTheDocument();
    expect(screen.getAllByText("Classification")).toHaveLength(3);
    expect(screen.getByText("Clustering")).toBeInTheDocument();

    for (const step of ["Dekho", "Khelo", "Samjho", "Train Karo", "Test Karo"]) {
      expect(screen.getAllByText(step)).toHaveLength(6);
    }
  });

  it("renders How it works cards in step order with a description and a learner action", () => {
    render(<Home />);

    const section = document.getElementById("how-it-works");
    expect(section).not.toBeNull();
    const headings = within(section as HTMLElement)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual([
      "Dekho",
      "Khelo",
      "Samjho",
      "Train Karo",
      "Test Karo",
    ]);
    expect(
      screen.getByText("Watch the model work on real points before you touch anything."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Change the settings yourself and see the model react."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Take the quiz and complete challenges to check what you learned."),
    ).toBeInTheDocument();
  });

  it("renders at least six features drawn from the product", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "Features" }),
    ).toBeInTheDocument();
    for (const title of [
      "Interactive sliders, and drag where it fits",
      "Live formulas",
      "Step by step training",
      "Live score charts",
      "Exam-style quiz",
      "Interactive challenges",
      "Models that run in the browser",
      "Progress saved in the browser",
    ]) {
      expect(
        screen.getByRole("heading", { name: title }),
      ).toBeInTheDocument();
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

  it("links the Train / Test Split card to its mini-lab with progress", async () => {
    saveProgress({
      "train-test-split": {
        completedSteps: ["dekho", "khelo", "samjho"],
        bestQuizScore: 75,
        challengesPassed: ["set-test-share-to-20-percent"],
      },
    });
    render(<Home />);
    const card = screen
      .getByRole("heading", { name: "Train / Test Split" })
      .closest("article");
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByRole("link", { name: "Open mini-lab" }),
    ).toHaveAttribute("href", "/foundations/train-test-split");
    expect(
      await within(card as HTMLElement).findByText(/3 of 5 mini-lab steps/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByText(/Best quiz score: 75%/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByRole("progressbar", {
        name: "Train / Test Split progress",
      }),
    ).toHaveAttribute("aria-valuenow", "3");
  });

  it("links the Overfitting vs Underfitting card to its mini-lab with progress", async () => {
    saveProgress({
      "overfitting-underfitting": {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 100,
        challengesPassed: ["choose-degree-with-lowest-test-error"],
      },
    });
    render(<Home />);
    const card = screen
      .getByRole("heading", { name: "Overfitting vs Underfitting" })
      .closest("article");
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByRole("link", { name: "Open mini-lab" }),
    ).toHaveAttribute("href", "/foundations/overfitting-underfitting");
    expect(within(card as HTMLElement).getByText("Available")).toBeInTheDocument();
    expect(
      await within(card as HTMLElement).findByText(/2 of 5 mini-lab steps/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByText(/Best quiz score: 100%/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByRole("progressbar", {
        name: "Overfitting vs Underfitting progress",
      }),
    ).toHaveAttribute("aria-valuenow", "2");
  });

  it("links the Bias and Variance card to its mini-lab with progress", async () => {
    saveProgress({
      "bias-variance": {
        completedSteps: ["dekho", "khelo", "samjho"],
        bestQuizScore: 75,
        challengesPassed: ["choose-flexibility-with-lowest-total-error"],
      },
    });
    render(<Home />);
    const card = screen
      .getByRole("heading", { name: "Bias and Variance" })
      .closest("article");
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByRole("link", { name: "Open mini-lab" }),
    ).toHaveAttribute("href", "/foundations/bias-variance");
    expect(within(card as HTMLElement).getByText("Available")).toBeInTheDocument();
    expect(
      await within(card as HTMLElement).findByText(/3 of 5 mini-lab steps/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByText(/Best quiz score: 75%/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByRole("progressbar", {
        name: "Bias and Variance progress",
      }),
    ).toHaveAttribute("aria-valuenow", "3");
    const lossCurve = screen
      .getByRole("heading", { name: "How to Read a Loss Curve" })
      .closest("article");
    expect(
      within(lossCurve as HTMLElement).getByRole("link", {
        name: "Open mini-lab",
      }),
    ).toHaveAttribute("href", "/foundations/loss-curve");
  });

  it("links the How to Read a Loss Curve card to its mini-lab with progress", async () => {
    saveProgress({
      "loss-curve": {
        completedSteps: ["dekho", "khelo", "samjho", "train"],
        bestQuizScore: 100,
        challengesPassed: ["choose-epoch-with-lowest-validation-loss"],
      },
    });
    render(<Home />);
    const card = screen
      .getByRole("heading", { name: "How to Read a Loss Curve" })
      .closest("article");
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByRole("link", { name: "Open mini-lab" }),
    ).toHaveAttribute("href", "/foundations/loss-curve");
    expect(within(card as HTMLElement).getByText("Available")).toBeInTheDocument();
    expect(
      await within(card as HTMLElement).findByText(/4 of 5 mini-lab steps/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByText(/Best quiz score: 100%/),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByRole("progressbar", {
        name: "How to Read a Loss Curve progress",
      }),
    ).toHaveAttribute("aria-valuenow", "4");
  });

  it("renders Why SeekhoML is different and the free to use note", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "Why SeekhoML is different" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/the same five steps for every model/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Free to use" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/no account needed/i)).toBeInTheDocument();
    expect(screen.getByText(/saved in your browser/i)).toBeInTheDocument();
  });

  it("shows 0 of 5 steps for every model when no progress exists", async () => {
    render(<Home />);

    expect(await screen.findAllByText(/0 of 5 steps/)).toHaveLength(5);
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

  it("shows a start action linking to the Linear Regression lab when no progress exists", async () => {
    render(<Home />);

    await screen.findByText(/No progress yet/);
    const startLinks = screen.getAllByRole("link", {
      name: /Start with Linear Regression/i,
    });
    expect(startLinks).toHaveLength(3);
    for (const link of startLinks) {
      expect(link).toHaveAttribute("href", "/models/linear");
    }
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
    const continueLinks = screen.getAllByRole("link", {
      name: /Continue Linear Regression/i,
    });
    expect(continueLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of continueLinks) {
      expect(link).toHaveAttribute("href", "/models/linear?step=samjho");
    }
    expect(screen.getByText(/Next up: Samjho/)).toBeInTheDocument();
    expect(screen.getByText(/2 of 5 steps/)).toBeInTheDocument();
    expect(screen.getAllByText(/0 of 5 steps/)).toHaveLength(4);
    expect(
      screen.getByRole("progressbar", { name: "Linear Regression progress" }),
    ).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByText(/Best quiz score: 80%/)).toBeInTheDocument();
    expect(
      screen.queryByText("No progress yet. Your first lab is Linear Regression."),
    ).not.toBeInTheDocument();
  });

  it("shows corrupt saved progress as 0 of 5 with no error", async () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, "not json {");
    render(<Home />);

    expect(await screen.findAllByText(/0 of 5 steps/)).toHaveLength(5);
    expect(
      screen.getAllByRole("link", { name: /Start with Linear Regression/i }),
    ).toHaveLength(3);
  });

  it("links all five model cards to their labs", () => {
    render(<Home />);

    expect(screen.getAllByText("Available")).toHaveLength(9);
    expect(screen.queryAllByText("Coming soon")).toHaveLength(0);
    const linearCard = screen
      .getByRole("heading", { name: "Linear Regression" })
      .closest("article");
    expect(linearCard).not.toBeNull();
    expect(within(linearCard as HTMLElement).queryByText("Coming soon")).toBeNull();
    const openLab = within(linearCard as HTMLElement).getByRole("link", {
      name: "Open lab",
    });
    expect(openLab).toHaveAttribute("href", "/models/linear");
    const logisticCard = screen
      .getByRole("heading", { name: "Logistic Regression" })
      .closest("article");
    expect(logisticCard).not.toBeNull();
    expect(
      within(logisticCard as HTMLElement).queryByText("Coming soon"),
    ).toBeNull();
    const openLogisticLab = within(logisticCard as HTMLElement).getByRole(
      "link",
      { name: "Open lab" },
    );
    expect(openLogisticLab).toHaveAttribute("href", "/models/logistic");
    const knnCard = screen
      .getByRole("heading", { name: "K-Nearest Neighbours" })
      .closest("article");
    expect(knnCard).not.toBeNull();
    expect(
      within(knnCard as HTMLElement).queryByText("Coming soon"),
    ).toBeNull();
    const openKnnLab = within(knnCard as HTMLElement).getByRole("link", {
      name: "Open lab",
    });
    expect(openKnnLab).toHaveAttribute("href", "/models/knn");
    const treeCard = screen
      .getByRole("heading", { name: "Decision Tree" })
      .closest("article");
    expect(treeCard).not.toBeNull();
    expect(
      within(treeCard as HTMLElement).queryByText("Coming soon"),
    ).toBeNull();
    const openTreeLab = within(treeCard as HTMLElement).getByRole("link", {
      name: "Open lab",
    });
    expect(openTreeLab).toHaveAttribute("href", "/models/decision-tree");
    const kmeansCard = screen
      .getByRole("heading", { name: "K-Means" })
      .closest("article");
    expect(kmeansCard).not.toBeNull();
    expect(
      within(kmeansCard as HTMLElement).queryByText("Coming soon"),
    ).toBeNull();
    const openKmeansLab = within(kmeansCard as HTMLElement).getByRole(
      "link",
      {
        name: "Open lab",
      },
    );
    expect(openKmeansLab).toHaveAttribute("href", "/models/kmeans");
    const labLinks = screen
      .getAllByRole("link")
      .filter((link) =>
        (link.getAttribute("href") ?? "").startsWith("/models/"),
      );
    const labHrefs = labLinks.map((link) => link.getAttribute("href"));
    expect(labHrefs).toContain("/models/linear");
    expect(labHrefs).toContain("/models/logistic");
    expect(labHrefs).toContain("/models/knn");
    expect(labHrefs).toContain("/models/decision-tree");
    expect(labHrefs).toContain("/models/kmeans");
    for (const href of labHrefs) {
      expect([
        "/models/linear",
        "/models/logistic",
        "/models/decision-tree",
        "/models/knn",
        "/models/kmeans",
      ]).toContain(href);
    }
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

  it("opens and closes FAQ answers with accessible disclosure controls", () => {
    render(<Home />);

    const questions = [
      "Is SeekhoML free?",
      "Do I need an account?",
      "Do I need to know Python?",
      "Which models can I learn?",
      "How long does one lab take?",
      "Does my progress save?",
    ];
    for (const question of questions) {
      const button = screen.getByRole("button", { name: question });
      expect(button).toHaveAttribute("aria-expanded", "false");
    }

    const freeButton = screen.getByRole("button", { name: "Is SeekhoML free?" });
    fireEvent.click(freeButton);
    expect(freeButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText("Yes. SeekhoML is free to use, and there is no paid plan in V1."),
    ).toBeInTheDocument();

    fireEvent.click(freeButton);
    expect(freeButton).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByText("Yes. SeekhoML is free to use, and there is no paid plan in V1."),
    ).not.toBeInTheDocument();
  });

  it("renders the footer with section links, the GitHub link, and the browser note", () => {
    render(<Home />);

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "#how-it-works",
    );
    expect(within(footer).getByRole("link", { name: "Models" })).toHaveAttribute(
      "href",
      "#models",
    );
    expect(within(footer).getByRole("link", { name: "Why SeekhoML" })).toHaveAttribute(
      "href",
      "#why-seekhoml",
    );
    expect(within(footer).getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "#faq",
    );
    expect(within(footer).getByRole("link", { name: /GitHub/i })).toHaveAttribute(
      "href",
      "https://github.com/abdulhayykhan/SeekhoML",
    );
    expect(
      within(footer).getByText(/models run in your browser/i),
    ).toBeInTheDocument();
    expect(
      within(footer).getByText(/Your progress is saved in this browser only/i),
    ).toBeInTheDocument();
  });

  it("renders the hero inside a glass panel with neubrutalist buttons", () => {
    render(<Home />);

    const heading = screen.getByRole("heading", { name: "SeekhoML" });
    const heroPanel = heading.closest(".lab-glass");
    expect(heroPanel).not.toBeNull();
    // Before progress loads the hero is neutral, with no false
    // start message flash for a returning learner.
    const startLink = within(heroPanel as HTMLElement).getByRole("link", {
      name: "Start learning",
    });
    expect(startLink).toHaveClass("lab-btn");
    expect(startLink).toHaveClass("lab-btn-primary");
  });

  it("renders the continue panel and the free panel as glass panels", async () => {
    saveProgress({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: [],
      },
    });
    render(<Home />);

    const continueHeading = await screen.findByText(
      "Continue where you left off",
    );
    expect(continueHeading.closest(".lab-glass")).not.toBeNull();
    const freeHeading = screen.getByRole("heading", { name: "Free to use" });
    expect(freeHeading.closest(".lab-glass")).not.toBeNull();
  });

  it("renders How it works, Features, Model map, and Foundations cards with neubrutalist card styling", () => {
    render(<Home />);

    for (const sectionId of [
      "how-it-works",
      "features",
      "models",
      "foundations",
    ]) {
      const section = document.getElementById(sectionId);
      expect(section).not.toBeNull();
      const cards = within(section as HTMLElement).getAllByRole("article");
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) {
        expect(card).toHaveClass("lab-card");
      }
    }
    const whySection = document.getElementById("why-seekhoml");
    expect(whySection).not.toBeNull();
    const whyCards = within(whySection as HTMLElement).getAllByRole("article");
    expect(whyCards).toHaveLength(3);
    for (const card of whyCards) {
      expect(card).toHaveClass("lab-card");
    }
  });

  it("renders FAQ items as neubrutalist cards", () => {
    render(<Home />);

    const faqSection = document.getElementById("faq");
    expect(faqSection).not.toBeNull();
    const question = screen.getByRole("button", { name: "Is SeekhoML free?" });
    expect(question.closest(".lab-card")).not.toBeNull();
  });
});

describe("home overall progress, Phase 5 Step 5.5", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the ring, challenge total, and streak at zero progress", async () => {
    render(<Home />);
    await screen.findByText("0% complete");
    const section = screen.getByRole("region", { name: "Your overall progress" });
    const ring = within(section).getByRole("progressbar", {
      name: "Overall completion",
    });
    expect(ring).toHaveAttribute("aria-valuenow", "0");
    expect(within(section).getByText("0% complete")).toBeInTheDocument();
    expect(
      within(section).getByText(/0 of 45 steps complete across 9 labs/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/0 of 19 challenges passed/),
    ).toBeInTheDocument();
    expect(within(section).getByText(/No streak yet/)).toBeInTheDocument();
  });

  it("renders partial ring percent, totals, and streak from saved progress", async () => {
    const today = new Date();
    const key = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    saveProgress({
      linear: {
        completedSteps: ["dekho", "khelo", "samjho", "train", "test"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-05", "unknown-id"],
      },
      "train-test-split": {
        completedSteps: ["dekho", "khelo", "samjho", "train"],
        bestQuizScore: null,
        challengesPassed: ["set-test-share-to-20-percent"],
      },
      activityDates: [key(yesterday), key(today)],
    });
    render(<Home />);
    await screen.findByText("20% complete");
    const section = screen.getByRole("region", { name: "Your overall progress" });
    expect(
      within(section).getByRole("progressbar", { name: "Overall completion" }),
    ).toHaveAttribute("aria-valuenow", "20");
    expect(
      within(section).getByText(/9 of 45 steps complete across 9 labs/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/2 of 19 challenges passed/),
    ).toBeInTheDocument();
    expect(within(section).getByText(/2 day streak/)).toBeInTheDocument();
  });

  it("renders old saved progress with no dates as streak zero, keeping totals", async () => {
    saveProgress({
      linear: {
        completedSteps: ["dekho", "khelo"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-05"],
      },
    });
    render(<Home />);
    await screen.findByText(/2 of 45 steps complete across 9 labs/);
    const section = screen.getByRole("region", { name: "Your overall progress" });
    expect(
      within(section).getByText(/1 of 19 challenges passed/),
    ).toBeInTheDocument();
    expect(within(section).getByText(/No streak yet/)).toBeInTheDocument();
  });
});
