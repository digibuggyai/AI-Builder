import { lakhLabel, PREBUILD_PAGES, rangeFor } from "@/lib/prebuilds";
import { SITE } from "@/lib/site";

export function GET() {
  const builds = PREBUILD_PAGES.map((p) => {
    const prices = rangeFor(p).builds.map((b) => b.lakh);
    return `- [${p.heading}](${SITE.url}/builds/${p.path}): from ${lakhLabel(Math.min(...prices))}. ${p.intro}`;
  }).join("\n");
  const body = `# Digibuggy AI PC Builder

> ${SITE.description}

Digibuggy AI PC Builder (also called the Digibuggy PC Builder) is a free AI PC builder for India. Digibuggy is a computer store at ${SITE.address.street}, ${SITE.address.city} ${SITE.address.postalCode}, India. Customers plan a custom desktop PC on this site, send the build to the store on WhatsApp, then see it and pay in person.

## Key facts
- Store: ${SITE.store}. Open ${SITE.hours}.
- Phone and WhatsApp: ${SITE.phone.display}. Email: ${SITE.email}
- Warranty: ${SITE.warrantyYears} years on every build.
- Assembly, testing and in-store service: ₹${SITE.assemblyRupees.toLocaleString("en-IN")}.
- Minimum build budget: ₹1,10,000 (PC only).
- Prices are in Indian rupees, checked against live retail listings by SKU. Parts are marked In stock or Pre-book.
- Every build is checked for CPU socket, memory type, cooler fit and heat, GPU and radiator clearance, board size and power supply headroom.

## Pages
- [Home](${SITE.url}/): what the builder checks, the three ways to build, questions and answers.
- [Beginner](${SITE.url}/beginner): pick a use (gaming, streaming, video editing, 3D, AI, coding, office) and a budget; get a complete compatible build.
- [Pro](${SITE.url}/pro): build part by part with a recommended pick and the reason at each step.
- [Advanced](${SITE.url}/advanced): choose every part with filters for brand, socket, chipset, memory and price, or import an existing quote.
- [PC builds](${SITE.url}/builds): tested builds by use and budget.

## Ready builds
${builds}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
