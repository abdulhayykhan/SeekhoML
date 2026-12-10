import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("SeekhoML home page", () => {
  it("renders the SeekhoML title and tagline", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "SeekhoML" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Learn core machine learning by seeing it, playing with it, and training it yourself.",
      ),
    ).toBeInTheDocument();
  });
});
