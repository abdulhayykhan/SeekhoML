import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * Robots rules for the public launch, Phase 7 Step 7.1.
 *
 * Every public page may be crawled. The design system reference is a
 * build tool, not learner content, so it stays out of search results.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/design-system",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
