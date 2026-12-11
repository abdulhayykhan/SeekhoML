import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import FoundationPage from "./page";

async function renderFoundation(slug: string, step?: string) {
  const element = await FoundationPage({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve(step ? { step } : {}),
  });
  return render(element);
}

describe("foundations route", () => {
  it("renders the Train / Test Split mini-lab", async () => {
    await renderFoundation("train-test-split");
    expect(
      screen.getByRole("heading", { name: "Train / Test Split" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("renders the Overfitting vs Underfitting mini-lab", async () => {
    await renderFoundation("overfitting-underfitting");
    expect(
      screen.getByRole("heading", { name: "Overfitting vs Underfitting" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("starts on the step given by the search param", async () => {
    await renderFoundation("train-test-split", "khelo");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
  });

  it("renders the Bias and Variance mini-lab", async () => {
    await renderFoundation("bias-variance");
    expect(
      screen.getByRole("heading", { name: "Bias and Variance" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("renders the How to Read a Loss Curve mini-lab", async () => {
    await renderFoundation("loss-curve");
    expect(
      screen.getByRole("heading", { name: "How to Read a Loss Curve" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Lab steps" }),
    ).toBeInTheDocument();
  });

  it("shows Coming soon for an unknown slug instead of crashing", async () => {
    await renderFoundation("not-a-foundation");
    expect(
      screen.getByRole("heading", { name: /Coming soon/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Lab steps" }),
    ).not.toBeInTheDocument();
  });
});
