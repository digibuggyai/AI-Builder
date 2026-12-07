import type { MetadataRoute } from "next";
import { PREBUILD_PAGES } from "@/lib/prebuilds";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const builds = ["/builds", ...PREBUILD_PAGES.map((p) => `/builds/${p.path}`)];
  return ["", "/get-quote", "/beginner", "/pro", "/advanced", ...builds].map((path) => ({
    url: `${SITE.url}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : path.startsWith("/builds/") ? 0.7 : 0.8,
  }));
}
