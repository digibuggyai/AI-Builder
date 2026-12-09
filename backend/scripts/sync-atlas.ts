import { config } from "dotenv";
import { closeAtlas, refreshAtlasPrices } from "../src/prices/atlas";
import { createDb } from "../src/db";

config({ path: "../.env", quiet: true });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL missing in .env");
  if (!process.env.ATLAS_URI) throw new Error("ATLAS_URI missing in .env");
  const result = await refreshAtlasPrices(createDb(process.env.DATABASE_URL));
  await closeAtlas();
  if (!result.ok) throw new Error(result.error);
  console.log(`✅ Atlas: ${result.components} components read, ${result.usable} usable, ${result.matched} matched to our parts, ${result.changed} prices changed.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("❌", err instanceof Error ? err.message : err);
  process.exit(1);
});
