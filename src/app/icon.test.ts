import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const DOT_COLORS = ["#2dd4bf", "#818cf8", "#a78bfa", "#fbbf24", "#4ade80"];

function readSvg(relativePath: string): string {
  return readFileSync(path.join(process.cwd(), relativePath), "utf-8");
}

function readSvgFile(name: string): string {
  return readSvg(path.join("src/app", name));
}

function parseSvg(text: string): Document {
  const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
  expect(parsed.querySelector("parsererror")).toBeNull();
  return parsed;
}

function expectMark(doc: Document, viewBox = "0 0 512 512") {
  const svg = doc.querySelector("svg");
  expect(svg).not.toBeNull();
  expect(svg?.getAttribute("viewBox")).toBe(viewBox);
  const circles = Array.from(doc.querySelectorAll("circle"));
  expect(circles).toHaveLength(5);
  expect(circles.map((circle) => circle.getAttribute("fill"))).toEqual(
    DOT_COLORS,
  );
  const line = doc.querySelector("line");
  expect(line).not.toBeNull();
  expect(line?.getAttribute("stroke")).toBe("#ffffff");
  expect(doc.querySelector("polygon")).not.toBeNull();
}

describe("SeekhoML icon files", () => {
  it("icon.svg is a valid 512 viewBox mark with five dots and a line", () => {
    const doc = parseSvg(readSvgFile("icon.svg"));
    expectMark(doc);
    const background = doc.querySelector("rect");
    expect(background?.getAttribute("fill")).toBe("#0a0f1e");
  });

  // Next.js serves the Apple icon from public/, because its apple-icon
  // file convention does not accept SVG files in app/.
  it("apple-icon.svg is a valid padded mark with a full navy background", () => {
    const doc = parseSvg(readSvg("public/apple-icon.svg"));
    expectMark(doc);
    const background = doc.querySelector("rect");
    expect(background?.getAttribute("width")).toBe("512");
    expect(background?.getAttribute("height")).toBe("512");
    expect(background?.getAttribute("fill")).toBe("#0a0f1e");
  });

  it("the lockup carries the SeekhoML wordmark with ML in teal", () => {
    const text = readSvg("public/seekhoml-logo.svg");
    const doc = parseSvg(text);
    expectMark(doc, "0 0 1460 512");
    const wordmark = doc.querySelector("text");
    expect(Number(wordmark?.getAttribute("x"))).toBeLessThanOrEqual(560);
    expect(Number(wordmark?.getAttribute("font-size"))).toBeLessThanOrEqual(
      150,
    );
    expect(doc.querySelector("svg")?.textContent).toContain("Seekho");
    expect(doc.querySelector("svg")?.textContent).toContain("ML");
    const ml = Array.from(doc.querySelectorAll("tspan")).find(
      (span) => span.textContent === "ML",
    );
    expect(ml?.getAttribute("fill")).toBe("#2dd4bf");
  });

  it("layout metadata points at the new icon files", () => {
    const layout = readSvg("src/app/layout.tsx");
    expect(layout).toContain("/icon.svg");
    expect(layout).toContain("/apple-icon.svg");
    expect(layout).toContain("SeekhoML");
  });

  it("the mark stays legible at small sizes: dots and line fit the viewBox", () => {
    const doc = parseSvg(readSvgFile("icon.svg"));
    const circles = Array.from(doc.querySelectorAll("circle"));
    for (const circle of circles) {
      const cx = Number(circle.getAttribute("cx"));
      const cy = Number(circle.getAttribute("cy"));
      const r = Number(circle.getAttribute("r"));
      expect(cx - r).toBeGreaterThanOrEqual(0);
      expect(cx + r).toBeLessThanOrEqual(512);
      expect(cy - r).toBeGreaterThanOrEqual(0);
      expect(cy + r).toBeLessThanOrEqual(512);
    }
    const line = doc.querySelector("line");
    expect(Number(line?.getAttribute("stroke-width"))).toBeGreaterThanOrEqual(
      20,
    );
  });
});
