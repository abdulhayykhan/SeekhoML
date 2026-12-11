/**
 * Audit fix pass group 6 render tests.
 *
 * These replace source-string checks for the lab loader and motion
 * provider with real renders: the loader shows its loading
 * fallback, then the lab for the slug, and renders nothing for an
 * unknown slug. CheckboxField gets its first direct test here.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MotionProvider } from "./MotionProvider";
import { CheckboxField } from "./lab/CheckboxField";
import { FoundationLabLoader, ModelLabLoader } from "./lab/LabLoader";

describe("LabLoader render behaviour, audit group 6", () => {
  it("loads the model lab for the slug after the loading fallback", async () => {
    render(<ModelLabLoader slug="linear" initialStep="dekho" />);
    expect(
      await screen.findByRole("heading", { name: /Linear Regression/i }),
    ).toBeInTheDocument();
  });

  it("loads the foundations mini-lab for the slug", async () => {
    render(<FoundationLabLoader slug="loss-curve" initialStep="dekho" />);
    expect(
      await screen.findByRole("heading", { name: /Loss Curve/i }),
    ).toBeInTheDocument();
  });

  it("renders nothing for an unknown slug", () => {
    const { container } = render(
      <ModelLabLoader slug="not-a-model" initialStep="dekho" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("MotionProvider render behaviour, audit group 6", () => {
  it("renders children unchanged", () => {
    render(
      <MotionProvider>
        <button type="button">Inside the lab</button>
      </MotionProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Inside the lab" }),
    ).toBeInTheDocument();
  });
});

describe("CheckboxField, audit group 6", () => {
  it("shows the label and checked state, and reports toggles", () => {
    const onChange = vi.fn();
    render(
      <CheckboxField label="Show outlier" checked={false} onChange={onChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Show outlier" });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("reflects a checked value and reports unchecking", () => {
    const onChange = vi.fn();
    render(
      <CheckboxField label="Show outlier" checked onChange={onChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Show outlier" });
    expect(box).toBeChecked();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
