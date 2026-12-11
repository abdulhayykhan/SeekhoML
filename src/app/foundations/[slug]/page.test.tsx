import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  expectLabRoute,
  renderLabRoute,
} from "@/test/lab-test-helpers";

import FoundationPage from "./page";

describe("foundations route", () => {
  it("renders the Train / Test Split mini-lab", async () => {
    await renderLabRoute(FoundationPage, "train-test-split");
    expectLabRoute("Train / Test Split");
  });

  it("renders the Overfitting vs Underfitting mini-lab", async () => {
    await renderLabRoute(FoundationPage, "overfitting-underfitting");
    expectLabRoute("Overfitting vs Underfitting");
  });

  it("starts on the step given by the search param", async () => {
    await renderLabRoute(FoundationPage, "train-test-split", "khelo");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
  });

  it("renders the Bias and Variance mini-lab", async () => {
    await renderLabRoute(FoundationPage, "bias-variance");
    expectLabRoute("Bias and Variance");
  });

  it("renders the How to Read a Loss Curve mini-lab", async () => {
    await renderLabRoute(FoundationPage, "loss-curve");
    expectLabRoute("How to Read a Loss Curve");
  });

  it("throws not found for an unknown slug, audit group 7", async () => {
    await expect(
      FoundationPage({
        params: Promise.resolve({ slug: "not-a-foundation" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });
});
