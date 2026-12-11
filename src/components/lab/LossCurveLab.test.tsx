import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { PROGRESS_STORAGE_KEY, readProgress } from "@/lib/progress/progress";

import { LossCurveLab } from "./LossCurveLab";

describe("How to Read a Loss Curve mini-lab", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("Dekho shows the four curve shapes with exact end values", () => {
    render(<LossCurveLab initialStep="dekho" />);
    expect(
      screen.getByRole("heading", { name: "How to Read a Loss Curve" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Falling well/ })).toBeInTheDocument();
    expect(screen.getByText(/Train loss at epoch 10: 0\.1537/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Flat or plateau/ }));
    expect(screen.getByText(/Train loss at epoch 10: 1\.1870/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Rising or diverging/ }));
    expect(screen.getByText(/Train loss at epoch 10: 10\.0533/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Train falling, validation rising/ }),
    );
    expect(screen.getByText(/Validation loss at epoch 10: 2\.0000/)).toBeInTheDocument();
    expect(screen.getByText(/lowest validation loss.*epoch 5.*0\.5000/i)).toBeInTheDocument();
  });

  it("Khelo switches curve and scrubs epochs with live diagnosis", () => {
    render(<LossCurveLab initialStep="khelo" />);
    expect(screen.getByText(/Epoch 0 of 10/)).toBeInTheDocument();
    expect(screen.getByText(/Train loss: 2\.0000/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Train falling, validation rising/ }),
    );
    fireEvent.change(screen.getByLabelText("Epoch"), {
      target: { value: "5" },
    });
    expect(screen.getByText(/Epoch 5 of 10/)).toBeInTheDocument();
    expect(screen.getByText(/Train loss: 0\.5356/)).toBeInTheDocument();
    expect(screen.getByText(/Validation loss: 0\.5000/)).toBeInTheDocument();
    expect(screen.getByText(/Validation change from previous epoch: -0\.0600/)).toBeInTheDocument();
    expect(screen.getAllByText(/lowest validation/i).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText("Epoch"), {
      target: { value: "10" },
    });
    expect(screen.getByText(/Validation loss: 2\.0000/)).toBeInTheDocument();
    expect(screen.getByText(/overfitting signal/i)).toBeInTheDocument();
  });

  it("Samjho shows the live formula numbers for the chosen curve and epoch", () => {
    render(<LossCurveLab initialStep="samjho" />);
    expect(
      screen.getByText(/train loss at epoch 0 = 0\.10 \+ 1\.90 x 0\.70\^0 = 2\.0000/),
    ).toBeInTheDocument();
    expect(screen.getByText(/change from previous epoch/i)).toBeInTheDocument();
  });

  it("Train Karo steps epoch by epoch with live loss and diagnosis", () => {
    render(<LossCurveLab initialStep="train" />);
    expect(screen.getAllByText(/Epoch 0 of 10/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Train loss: 2\.0000/).length).toBeGreaterThan(0);
    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Step" }));
    }
    expect(screen.getAllByText(/Epoch 5 of 10/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Train loss: 0\.4193/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Validation loss: 0\.4838/)).toBeInTheDocument();
    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Step" }));
    }
    expect(screen.getAllByText(/Epoch 10 of 10/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Train loss: 0\.1537/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/falling well/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Reset to start" }));
    expect(screen.getAllByText(/Epoch 0 of 10/).length).toBeGreaterThan(0);
  });

  it("Test Karo challenge fails at the default choice", async () => {
    render(<LossCurveLab initialStep="test" />);
    expect(screen.getByText("Question 1 of 4")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the epoch with the lowest validation loss",
      }),
    );
    expect(await screen.findByText(/Not yet/)).toBeInTheDocument();
    expect(readProgress()["loss-curve"]).toBeUndefined();
  });

  it("challenge passes after choosing epoch 5 on the overfitting curve in Khelo", async () => {
    render(<LossCurveLab initialStep="khelo" />);
    fireEvent.click(
      screen.getByRole("button", { name: /Train falling, validation rising/ }),
    );
    fireEvent.change(screen.getByLabelText("Epoch"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/ }));
    expect(screen.getAllByText(/epoch 5/i).length).toBeGreaterThan(0);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Choose the epoch with the lowest validation loss",
      }),
    );
    expect(await screen.findByText("Passed")).toBeInTheDocument();
    expect(readProgress()["loss-curve"]?.challengesPassed).toEqual([
      "choose-epoch-with-lowest-validation-loss",
    ]);
  });

  it("curve chart reads any epoch on hover and marks the best validation loss", () => {
    render(<LossCurveLab initialStep="dekho" />);
    fireEvent.click(
      screen.getByRole("button", { name: /Train falling, validation rising/ }),
    );
    // Validation loss is 0.50 + 0.06 x (e - 5)^2, lowest at epoch 5
    // with 0.5000. Train loss there is 0.08 + 1.92 x 0.75^5 =
    // 0.5356 to four places.
    expect(screen.getByTestId("best-validation-marker")).toBeInTheDocument();
    expect(
      screen.getByText(/Best validation loss: 0\.5000 at epoch 5/),
    ).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getAllByTestId("validation-point")[5]);
    expect(screen.getByTestId("curve-readout")).toHaveTextContent(
      "Epoch 5: train loss 0.5356, validation loss 0.5000",
    );
    expect(screen.getByTestId("curve-status")).toHaveTextContent(
      /Validation loss is rising/,
    );
  });

  it("leaving Dekho through Next saves the step for the mini-lab", () => {
    render(<LossCurveLab initialStep="dekho" />);
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    expect(readProgress()["loss-curve"]?.completedSteps).toEqual(["dekho"]);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toContain(
      "loss-curve",
    );
  });
});
