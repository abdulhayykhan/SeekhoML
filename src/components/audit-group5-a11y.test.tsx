import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TrainControls } from "./TrainControls";
import { TreeView } from "./lab/TreeView";
import { LossChart } from "./LossChart";
import { Slider } from "./ui/Slider";
import { FormulaPanel } from "./FormulaPanel";

function Harness() {
  const [playing, setPlaying] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  const [rate, setRate] = useState(0.01);
  return (
    <TrainControls
      playing={playing}
      speed={1}
      atEnd={atEnd}
      learningRate={rate}
      learningRateMin={0.001}
      learningRateMax={1}
      onStep={() => setAtEnd(true)}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onReset={() => setAtEnd(false)}
      onJumpToEnd={() => setAtEnd(true)}
      onSpeedChange={vi.fn()}
      onLearningRateChange={setRate}
    />
  );
}

describe("audit group 5 accessibility", () => {
  it("focus moves to Pause when Play disables itself, and back", () => {
    render(<Harness />);
    const play = screen.getByRole("button", { name: "Play" });
    play.focus();
    fireEvent.click(play);
    expect(screen.getByRole("button", { name: "Pause" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toHaveFocus();
  });

  it("focus moves to Reset when Step reaches the end", () => {
    render(<Harness />);
    const step = screen.getByRole("button", { name: "Step" });
    step.focus();
    fireEvent.click(step);
    expect(screen.getByRole("button", { name: "Reset to start" })).toHaveFocus();
  });

  it("learning rate presets set exact small values", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Set learning rate to 0.001" }));
    expect(screen.getByLabelText("Learning rate")).toHaveValue("0.001");
    expect(screen.getByRole("button", { name: "Set learning rate to 0.001" })).toHaveAttribute("aria-pressed", "true");
  });

  it("slider id has no spaces and no redundant aria-label", () => {
    render(<Slider label="Slope m" min={-5} max={5} step={0.1} value={1} onChange={vi.fn()} />);
    const slider = screen.getByLabelText("Slope m");
    expect(slider.id).not.toContain(" ");
    expect(slider).not.toHaveAttribute("aria-label");
  });

  it("TreeView and LossChart use plain regions, FormulaPanel hides KaTeX", async () => {
    render(
      <TreeView
        tree={{ prediction: 1, samples: 3, classCounts: [1, 2], entropy: 0.9, gini: 0.4, depth: 0 }}
      />,
    );
    expect(screen.getByRole("region", { name: "Decision tree" })).toBeInTheDocument();
    expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    render(<LossChart lossHistory={[]} />);
    expect(screen.getByText("No training data yet.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    render(<FormulaPanel latex="x" plain="x plain" />);
    expect(await screen.findByTestId("formula-katex")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("x plain")).toBeInTheDocument();
  });
});
