import type { Catalog } from "@pcb/shared";
import Link from "next/link";
import { connection } from "next/server";
import { RetryButton } from "@/components/RetryButton";
import { getCatalog } from "@/lib/catalog";
import { whatsappWith } from "@/lib/site";
import { WA_TEXT } from "@/lib/whatsapp-text";

export async function CatalogLoader({ children }: { children: (catalog: Catalog) => React.ReactNode }) {
  await connection();

  let catalog: Catalog;
  try {
    catalog = await getCatalog();
  } catch (err) {
    console.error("Could not load parts:", err);
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center sm:py-24">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">We can&apos;t load parts right now</h1>
        <p className="mt-2 text-muted">
          Our parts list isn&apos;t answering. Try again in a minute, or message us and we&apos;ll put a build together for you.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <RetryButton />
          <a href={whatsappWith(WA_TEXT.catalogDown)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-accent-text hover:underline">
            Message us on WhatsApp
          </a>
          <Link href="/" className="text-sm text-muted hover:text-foreground">
            Back to the home page
          </Link>
        </div>
      </div>
    );
  }
  return children(catalog);
}
