import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  expectLabRoute,
  renderLabRoute,
} from "@/test/lab-test-helpers";

import LabPage from "./page";

function renderLab(slug: string, step?: string) {
  return renderLabRoute(LabPage, slug, step);
}

describe("lab route", () => {
  it("renders the Linear Regression lab with its real title and tagline", async () => {
    await renderLab("linear");

    expectLabRoute(
      "Linear Regression",
      "Fit one straight line through the points.",
    );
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

    expect(screen.getByText("Linear regression in one formula")).toBeInTheDocument();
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
        "Linear regression fits one straight line through the points. The slope m sets how steep the line is.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
  });

  it("renders the Logistic Regression lab with its real title and tagline", async () => {
    await renderLab("logistic");

    expectLabRoute(
      "Logistic Regression",
      "Draw a boundary that separates two classes.",
    );
  });

  it("renders the K-Nearest Neighbours lab with its real title and tagline", async () => {
    await renderLab("knn");

    expectLabRoute(
      "K-Nearest Neighbours",
      "Let the nearest points vote on the answer.",
    );
  });

  it("renders the Decision Tree lab with its real title and tagline", async () => {
    await renderLab("decision-tree");

    expectLabRoute(
      "Decision Tree",
      "Split the data with a short series of yes or no questions.",
    );
  });

  it("renders the K-Means lab with its real title and tagline", async () => {
    await renderLab("kmeans");

    expectLabRoute(
      "K-Means",
      "Group points around shared centres.",
    );
  });

  it("throws not found for an unknown slug, audit group 7", async () => {
    await expect(
      LabPage({
        params: Promise.resolve({ slug: "not-a-model" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });
});
