import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

function request(path: string) {
  return new NextRequest(`https://seekhoml.vercel.app${path}`);
}

describe("unknown slug proxy, audit group 7", () => {
  it("only runs on model and foundations lab paths", () => {
    expect(config.matcher).toEqual([
      "/models/:slug",
      "/foundations/:slug",
    ]);
  });

  it("passes every valid lab slug through untouched", () => {
    for (const path of [
      "/models/linear",
      "/models/logistic",
      "/models/decision-tree",
      "/models/knn",
      "/models/kmeans",
      "/models/k-means",
      "/foundations/train-test-split",
      "/foundations/overfitting-underfitting",
      "/foundations/bias-variance",
      "/foundations/loss-curve",
    ]) {
      const response = proxy(request(path));
      expect(
        response.headers.get("x-middleware-rewrite"),
        path,
      ).toBeNull();
    }
  });

  it("rewrites unknown slugs to the not found route", () => {
    for (const path of ["/models/not-a-model", "/foundations/nope"]) {
      const response = proxy(request(path));
      expect(response.headers.get("x-middleware-rewrite")).toContain(
        "/seekhoml-not-found",
      );
    }
  });
});
