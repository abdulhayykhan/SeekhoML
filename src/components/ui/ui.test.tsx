import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./Button";
import { Card } from "./Card";
import { Slider } from "./Slider";

describe("Button", () => {
  it("renders its label and defaults to the Dekho accent", () => {
    render(<Button>Start lab</Button>);

    const button = screen.getByRole("button", { name: "Start lab" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass("lab-btn");
    expect(button).toHaveAttribute("data-accent", "dekho");
  });

  it("renders each step accent on request", () => {
    render(
      <Button accent="train" variant="primary">
        Train
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Train" });
    expect(button).toHaveAttribute("data-accent", "train");
    expect(button).toHaveClass("lab-btn-primary");
  });

  it("renders secondary and ghost variants", () => {
    const { rerender } = render(<Button variant="secondary">Back</Button>);
    expect(screen.getByRole("button", { name: "Back" })).toHaveClass(
      "lab-btn-secondary",
    );

    rerender(<Button variant="ghost">Skip</Button>);
    expect(screen.getByRole("button", { name: "Skip" })).toHaveClass(
      "lab-btn-ghost",
    );
  });

  it("forwards clicks and the disabled state", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Locked
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Locked" });
    expect(button).toBeDisabled();
    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Card", () => {
  it("renders a title and children", () => {
    render(
      <Card title="Loss curve">
        <p>Chart goes here.</p>
      </Card>,
    );

    expect(
      screen.getByRole("heading", { name: "Loss curve" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Chart goes here.")).toBeInTheDocument();
  });

  it("renders without a title", () => {
    const { container } = render(
      <Card>
        <p>Plain card body.</p>
      </Card>,
    );

    expect(screen.getByText("Plain card body.")).toBeInTheDocument();
    expect(container.querySelector(".lab-card")).not.toBeNull();
  });
});

describe("Slider", () => {
  it("renders a labelled range input with its value", () => {
    render(
      <Slider
        label="Learning rate"
        min={0}
        max={1}
        step={0.1}
        value={0.3}
        onChange={() => undefined}
      />,
    );

    const slider = screen.getByRole("slider", { name: "Learning rate" });
    expect(slider).toHaveAttribute("type", "range");
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "1");
    expect(slider).toHaveAttribute("step", "0.1");
    expect(slider).toHaveValue("0.3");
    expect(screen.getByText("0.3")).toBeInTheDocument();
  });

  it("renders each step accent on request", () => {
    render(
      <Slider
        label="K value"
        min={1}
        max={9}
        step={1}
        value={3}
        accent="khelo"
        onChange={() => undefined}
      />,
    );

    expect(screen.getByRole("slider", { name: "K value" })).toHaveAttribute(
      "data-accent",
      "khelo",
    );
  });
});
