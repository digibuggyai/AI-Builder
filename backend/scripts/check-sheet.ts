import { config } from "dotenv";
import { CATEGORIES, USE_CASE_IDS, USE_CASES, recommendBuild, type Case, type Catalog } from "@pcb/shared";
import { downloadSheet, readSheet } from "../src/sheet/read";
import { toPart } from "../src/sheet/specs";

config({ path: "../.env", quiet: true });

const sheetId = process.argv[2] ?? process.env.SHEET_ID;
if (!sheetId) {
  console.error("Give a sheet id: pnpm --filter backend sheet:check <sheet id>");
  process.exit(1);
}

const { products, missingTabs } = await readSheet(await downloadSheet(sheetId));
const catalog = Object.fromEntries(CATEGORIES.map((c) => [c, []])) as unknown as Catalog;
const unread: string[] = [];

console.log(`\nSheet ${sheetId}`);
if (missingTabs.length) console.log(`Missing tabs: ${missingTabs.join(", ")}`);

const byCategory = new Map<string, typeof products>();
for (const p of products) byCategory.set(p.category, [...(byCategory.get(p.category) ?? []), p]);

console.log("\nCategory      Rows  In stock  On demand  No price");
products.forEach((p, i) => {
  if (p.category === "peripheral") return;
  const parsed = toPart({ ...p, id: i + 1 });
  if (parsed) (catalog[parsed.category] as unknown[]).push(parsed.part);
  else unread.push(`${p.tab}: ${p.name}`);
});
for (const [category, rows] of byCategory) {
  const inStock = rows.filter((r) => r.inStock).length;
  const noPrice = rows.filter((r) => r.pricePaise == null).length;
  console.log(`${category.padEnd(12)} ${String(rows.length).padStart(5)} ${String(inStock).padStart(9)} ${String(rows.length - inStock).padStart(10)} ${String(noPrice).padStart(9)}`);
}

if (unread.length) {
  console.log(`\nSpecs could not be read, so these won't be offered (${unread.length}):`);
  for (const u of unread) console.log(`  ${u}`);
}

const unknownCases = (catalog.case as Case[]).filter((c) => c.motherboardSupport == null).map((c) => c.name);
if (unknownCases.length) {
  console.log(`\nCabinets with no motherboard size, so auto builds skip them (${unknownCases.length}):`);
  for (const n of unknownCases) console.log(`  ${n}`);
}

const budgets = [60_000, 100_000, 150_000, 250_000, 400_000];
console.log(`\nAuto builds (✓ = a build fits the budget)\n${"".padEnd(22)}${budgets.map((b) => `₹${b / 1000}k`.padStart(8)).join("")}   Cheapest`);
for (const id of USE_CASE_IDS) {
  const row = budgets.map((b) => (recommendBuild(catalog, id, b).ok ? "✓" : "–").padStart(8)).join("");
  const probe = recommendBuild(catalog, id, 1);
  const note = !probe.ok && probe.cheapestRupees != null ? `₹${probe.cheapestRupees.toLocaleString("en-IN")}` : !probe.ok ? probe.reason : "";
  console.log(`${USE_CASES[id].label.padEnd(22)}${row}   ${note}`);
}
process.exit(0);
