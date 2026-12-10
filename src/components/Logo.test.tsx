import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { Logo } from "./Logo";

const DOT_COLORS = ["#2dd4bf", "#818cf8", "#a78bfa", "#fbbf24", "#4ade80"];

describe("Logo", () => {
  it("renders five dots in the step accent colours and a rising line", () => {
    const { container } = render(<Logo />);

    const mark = container.querySelector("svg");
    expect(mark).not.toBeNull();
    const circles = mark?.querySelectorAll("circle") ?? [];
    expect(circles).toHaveLength(5);
    expect(
      Array.from(circles).map((circle) => circle.getAttribute("fill")),
    ).toEqual(DOT_COLORS);
    const line = mark?.querySelector("line");
    expect(line).not.toBeNull();
    expect(line?.getAttribute("stroke")).toBe("#ffffff");
    expect(mark?.querySelector("polygon")).not.toBeNull();
  });

  it("renders the wordmark with ML in teal", () => {
    render(<Logo />);
    expect(screen.getByText("Seekho")).toBeInTheDocument();
    const ml = screen.getByText("ML");
    expect(ml).toBeInTheDocument();
    expect(ml.getAttribute("style")).toContain("rgb(45, 212, 191)");
  });

  it("keeps the wordmark readable as one name, SeekhoML", () => {
    render(
      <Link href="/">
        <Logo />
      </Link>,
    );
    expect(screen.getByRole("link", { name: "SeekhoML" })).toBeInTheDocument();
  });

  it("sizes the mark from the size prop", () => {
    const { container } = render(<Logo size={48} />);
    const mark = container.querySelector("svg");
    expect(mark?.getAttribute("width")).toBe("48");
    expect(mark?.getAttribute("height")).toBe("48");
  });

  it("renders an accessible mark on its own when the wordmark is hidden", () => {
    render(<Logo showWordmark={false} />);
    expect(screen.queryByText("Seekho")).not.toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "SeekhoML logo" }),
    ).toBeInTheDocument();
  });
});
