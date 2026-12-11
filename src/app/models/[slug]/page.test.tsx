import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LabPage from "./page";

async function renderLab(
  slug: string,
  step?: string,
) {
  const element = await LabPage({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve(step ? { step } : {}),
  });
  return render(element);
}

describe("lab route", () => {
  it("renders the Linear Regression lab with its real title and tagline", async () => {
    await renderLab("linear");

    expect(
      screen.getByRole("heading", { name: "Linear Regression" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Fit one straight line through the points."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("renders the Dekho panel first, with the real Dekho stages", async () => {
    await renderLab("linear");

    expect(screen.getByText("Watch a line learn to fit")).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(
      screen.getByText(/A scatter of points appears/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Move the line yourself")).not.toBeInTheDocument();
  });

  it("starts on the step given by the search param", async () => {
    await renderLab("linear", "samjho");

    expect(screen.getByText("The line in one formula")).toBeInTheDocument();
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
  });

  it("falls back to Dekho for an unknown step param", async () => {
    await renderLab("linear", "bogus");

    expect(screen.getByText("Watch a line learn to fit")).toBeInTheDocument();
  });

  it("shows the real Samjho sentences and formula in the Samjho panel", async () => {
    await renderLab("linear", "samjho");

    expect(
      screen.getByText(
        "Linear regression fits one straight line through the points.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
  });

  it("renders the Logistic Regression lab with its real title and tagline", async () => {
    await renderLab("logistic");

    expect(
      screen.getByRole("heading", { name: "Logistic Regression" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Draw a boundary that separates two classes."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("renders the K-Nearest Neighbours lab with its real title and tagline", async () => {
    await renderLab("knn");

    expect(
      screen.getByRole("heading", { name: "K-Nearest Neighbours" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Let the nearest points vote on the answer."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("renders the Decision Tree lab with its real title and tagline", async () => {
    await renderLab("decision-tree");

    expect(
      screen.getByRole("heading", { name: "Decision Tree" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Split the data with a short series of yes or no questions."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("shows a Coming soon page for another model slug, not a crash", async () => {
    await renderLab("kmeans");

    expect(
      screen.getByRole("heading", { name: /Coming soon/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/K-Means/)).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Lab steps" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to model map/i }),
    ).toHaveAttribute("href", "/");
  });

  it("shows a Coming soon page for an unknown slug", async () => {
    await renderLab("not-a-model");

    expect(
      screen.getByRole("heading", { name: /Coming soon/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Lab steps" }),
    ).not.toBeInTheDocument();
  });
});
