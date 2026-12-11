import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrainTestSplitLab } from "./lab/TrainTestSplitLab";
import { LinearLab } from "./lab/LinearLab";
import { KnnLab } from "./lab/KnnLab";
import AboutPage from "@/app/about/page";

describe("audit group 5 part 4", () => {
  it("foundations Khelo has Words guide and Train has a goal", () => {
    const { unmount } = render(<TrainTestSplitLab initialStep="khelo" />);
    expect(screen.getAllByText(/Words in this step/).length).toBeGreaterThan(0);
    expect(screen.getByText(/What carries over/)).toBeInTheDocument();
    unmount();
    render(<TrainTestSplitLab initialStep="train" />);
    expect(screen.getByText(/split first, memorise train labels/i)).toBeInTheDocument();
  });

  it("Samjho live input updates numbers at once", () => {
    render(<LinearLab initialStep="samjho" />);
    expect(screen.getByText(/Try it here/)).toBeInTheDocument();
    const slopes = screen.getAllByLabelText("Slope m");
    fireEvent.change(slopes[slopes.length - 1], { target: { value: "2" } });
    expect(screen.getAllByText(/slope m = 2|m = 2/).length).toBeGreaterThan(0);
  });

  it("KNN Samjho says a stored point votes for itself", () => {
    render(<KnnLab initialStep="samjho" />);
    expect(screen.getByText(/votes for itself/)).toBeInTheDocument();
    expect(screen.getAllByLabelText("K").length).toBeGreaterThan(0);
  });

  it("About secondary links use the secondary variant", () => {
    render(<AboutPage />);
    expect(screen.getByRole("link", { name: "View the code" })).toHaveClass("lab-btn-secondary");
    expect(screen.getByRole("link", { name: "Open the labs" })).toHaveClass("lab-btn-secondary");
  });
});
