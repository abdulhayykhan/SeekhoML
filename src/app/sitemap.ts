import type { MetadataRoute } from "next";

import { FOUNDATION_PATHS, MODEL_PATHS, SITE_URL } from "@/lib/site";

/**
 * Sitemap for the public launch surface, Phase 7 Step 7.1.
 *
 * Lists the home page, the About page, every model lab, and every foundations
 * mini-lab. Lab step query strings are not listed, the lab route
 * itself is the shareable URL.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...MODEL_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...FOUNDATION_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
