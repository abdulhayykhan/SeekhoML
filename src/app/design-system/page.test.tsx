import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DesignSystemPage from "./page";

describe("design system check page", () => {
  it("renders every step accent label", () => {
    render(<DesignSystemPage />);

    for (const label of [
      "Dekho",
      "Khelo",
      "Samjho",
      "Train Karo",
      "Test Karo",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("renders the shared button, card, and slider components", () => {
    render(<DesignSystemPage />);

    expect(
      screen.getByRole("button", { name: "Primary button" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Secondary button" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sample card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Sample slider" }),
    ).toBeInTheDocument();
  });

  it("renders the theme and chart colour tokens", () => {
    render(<DesignSystemPage />);

    expect(screen.getByText("Background")).toBeInTheDocument();
    expect(screen.getByText("Surface")).toBeInTheDocument();
    expect(screen.getByText("Text")).toBeInTheDocument();
    expect(screen.getByText("Muted text")).toBeInTheDocument();
    expect(screen.getByText("Chart series")).toBeInTheDocument();
  });

  it("shows the new neubrutalism and glassmorphism theme", () => {
    const { container } = render(<DesignSystemPage />);

    expect(
      screen.getByRole("heading", { name: "Glass panels" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Neubrutalism" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Glass panel example")).toBeInTheDocument();
    expect(screen.getByText("Neubrutalist card example")).toBeInTheDocument();
    expect(container.querySelector(".lab-glass")).not.toBeNull();
    expect(container.querySelector(".lab-card")).not.toBeNull();
  });

  it("shows each step accent in the new style", () => {
    render(<DesignSystemPage />);

    for (const step of ["dekho", "khelo", "samjho", "train", "test"]) {
      expect(
        screen.getAllByRole("button", { name: new RegExp(step, "i") }).length,
      ).toBeGreaterThanOrEqual(1);
    }
  });
});
