import { readFileSync } from "node:fs";
import path from "node:path";

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AboutPage, { metadata } from "./page";
import { FEEDBACK_URL, GITHUB_URL } from "@/lib/site";

describe("About page, Phase 7 Step 7.2", () => {
  it("states what SeekhoML is with the five locked steps", () => {
    render(<AboutPage />);
    expect(
      screen.getByRole("heading", { name: "About SeekhoML" }),
    ).toBeInTheDocument();
    for (const label of [
      "Dekho",
      "Khelo",
      "Samjho",
      "Train Karo",
      "Test Karo",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText(/plain TypeScript/)).toBeInTheDocument();
    expect(screen.getByText(/no black box/i)).toBeInTheDocument();
  });

  it("counts only what shipped: 5 labs, 4 mini-labs, 56 questions, 19 challenges", () => {
    render(<AboutPage />);
    for (const title of [
      "5 model labs",
      "4 foundations mini-labs",
      "56 quiz questions",
      "19 challenges",
    ]) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    }
    expect(screen.getByText(/free to use/i)).toBeInTheDocument();
    expect(screen.getByText(/saved\s+in this browser only/)).toBeInTheDocument();
  });

  it("feedback goes to the repository issue tracker, code link to the repo", () => {
    render(<AboutPage />);
    expect(
      screen.getByRole("link", { name: "Send feedback on GitHub" }),
    ).toHaveAttribute("href", FEEDBACK_URL);
    expect(screen.getByRole("link", { name: "View the code" })).toHaveAttribute(
      "href",
      GITHUB_URL,
    );
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "Feedback" })).toHaveAttribute(
      "href",
      FEEDBACK_URL,
    );
    expect(within(footer).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("metadata names the page and its canonical path", () => {
    expect(metadata.title).toBe("About");
    expect(metadata.alternates?.canonical).toBe("/about");
  });

  it("analytics is wired in the root layout, page views only", () => {
    const layout = readFileSync(
      path.join(process.cwd(), "src/app/layout.tsx"),
      "utf-8",
    );
    expect(layout).toContain('from "@vercel/analytics/next"');
    expect(layout).toContain("<Analytics />");
    const pkg = JSON.parse(
      readFileSync(path.join(process.cwd(), "package.json"), "utf-8"),
    ) as { dependencies: Record<string, string> };
    expect(pkg.dependencies["@vercel/analytics"]).toBeTruthy();
  });
});
