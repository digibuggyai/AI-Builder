import { checkReadyBuilds } from "@pcb/shared";
import { cacheLife } from "next/cache";
import { fetchCatalog } from "./catalog";
import { listedRupees, type ReadyLine, type ReadyPrices } from "./prebuilds";
import { SITE } from "./site";

export async function getReadyPrices(): Promise<ReadyPrices | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  let catalog;
  try {
    catalog = await fetchCatalog();
  } catch {
    return null;
  }
  const { builds } = checkReadyBuilds(catalog);
  return Object.fromEntries(
    builds.map((c) => {
      const lines: ReadyLine[] = c.parts.map(({ slot, checked }) => ({
        slot,
        name: checked.part.name,
        priceRupees: checked.status === "ready" ? checked.found!.priceRupees : null,
        inStock: checked.found ? checked.found.inStock : null,
      }));
      const selection = Object.fromEntries(c.parts.filter((p) => p.checked.found).map((p) => [p.slot, p.checked.found!.slug]));
      return [
        c.build.id,
        {
          lines,
          liveRupees: c.complete ? c.totalRupees + SITE.assemblyRupees : null,
          listedRupees: listedRupees(c.build.lakh),
          onDemand: c.onDemand,
          query: new URLSearchParams(selection).toString(),
        },
      ];
    }),
  );
}
