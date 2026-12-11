import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import robots from "./robots";
import sitemap from "./sitemap";
import {
  FEEDBACK_URL,
  FOUNDATION_PATHS,
  GITHUB_URL,
  MODEL_PATHS,
  SITE_URL,
} from "@/lib/site";

describe("Phase 7 launch metadata", () => {
  it("site constants point at the live site and the real repository", () => {
    expect(SITE_URL).toBe("https://seekhoml.vercel.app");
    expect(GITHUB_URL).toBe("https://github.com/abdulhayykhan/SeekhoML");
    expect(FEEDBACK_URL).toBe(`${GITHUB_URL}/issues`);
  });

  it("sitemap lists home, About, all 5 model labs, and all 4 mini-labs once", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(11);
    expect(new Set(urls).size).toBe(11);
    expect(urls[0]).toBe(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/about`);
    for (const labPath of [...MODEL_PATHS, ...FOUNDATION_PATHS]) {
      expect(urls).toContain(`${SITE_URL}${labPath}`);
    }
    expect(urls.some((url) => url.includes("?"))).toBe(false);
    expect(urls.some((url) => url.includes("design-system"))).toBe(false);
  });

  it("robots allows crawling, keeps the design reference out, names the sitemap", () => {
    const result = robots();
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(result.rules).toMatchObject({
      userAgent: "*",
      allow: "/",
      disallow: "/design-system",
    });
  });

  it("layout metadata carries canonical, share cards, and icons", () => {
    const layout = readFileSync(
      path.join(process.cwd(), "src/app/layout.tsx"),
      "utf-8",
    );
    expect(layout).toContain("metadataBase");
    expect(layout).toContain("openGraph");
    expect(layout).toContain("summary_large_image");
    expect(layout).toContain("/og-image.svg");
    expect(layout).toContain("/icon.svg");
    expect(layout).toContain("/apple-icon.svg");
  });

  it("share image is a valid 1200 by 630 mark with the five step colours", () => {
    const text = readFileSync(
      path.join(process.cwd(), "public/og-image.svg"),
      "utf-8",
    );
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    const svg = doc.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 1200 630");
    const fills = Array.from(doc.querySelectorAll("circle")).map((circle) =>
      circle.getAttribute("fill"),
    );
    expect(fills).toEqual([
      "#2dd4bf",
      "#818cf8",
      "#a78bfa",
      "#fbbf24",
      "#4ade80",
    ]);
    expect(text).toContain("Seekho");
    expect(text).not.toContain("\u2014");
  });

  it("share pack states only shipped counts and live links", () => {
    const pack = readFileSync(
      path.join(process.cwd(), "docs/share-pack.md"),
      "utf-8",
    );
    expect(pack).toContain("https://seekhoml.vercel.app/");
    expect(pack).toContain("https://seekhoml.vercel.app/about");
    expect(pack).toContain(FEEDBACK_URL);
    expect(pack).toContain("56 quiz questions");
    expect(pack).toContain("19 interactive challenges");
    expect(pack).toContain("Nothing here has been posted anywhere.");
    expect(pack).not.toContain("\u2014");
  });

  it("README opens with logo, live links, and the share pack", () => {
    const readme = readFileSync(path.join(process.cwd(), "README.md"), "utf-8");
    const head = readme.slice(0, 600);
    expect(head).toContain("public/seekhoml-logo.svg");
    expect(head).toContain("https://seekhoml.vercel.app/");
    expect(head).toContain("docs/share-pack.md");
  });
});
