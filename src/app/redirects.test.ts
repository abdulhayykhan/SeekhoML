import { describe, expect, it } from "vitest";

import nextConfig from "../../next.config";

describe("slug alias redirects", () => {
  it("redirects the hyphenated K-Means slug to the canonical slug", async () => {
    expect(nextConfig.redirects).toBeDefined();

    const redirects = await nextConfig.redirects?.();

    expect(redirects).toContainEqual({
      source: "/models/k-means",
      destination: "/models/kmeans",
      permanent: true,
    });
  });
});
