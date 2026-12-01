import { SITE } from "@/lib/site";

export function GET() {
  const body = `# Digibuggy PC Builder

> ${SITE.description}

Digibuggy is a computer store in ${SITE.store}, India. Customers plan a custom desktop PC on this site, send the build to the store on WhatsApp, then see it and pay in person.

## Key facts
- Store: ${SITE.store}. Open ${SITE.hours}.
- Phone and WhatsApp: ${SITE.phone.display}
- Warranty: ${SITE.warrantyYears} years on every build.
- Assembly, testing and in-store service: ₹${SITE.assemblyRupees.toLocaleString("en-IN")}.
- Minimum build budget: ₹1,10,000 (PC only).
- Prices are in Indian rupees and synced from the store's stock list every 30 minutes. Parts are marked In stock or Pre-book.
- Every build is checked for CPU socket, memory type, cooler fit and heat, GPU and radiator clearance, board size and power supply headroom.

## Pages
- [Home](${SITE.url}/): what the builder checks, the three ways to build, questions and answers.
- [Beginner](${SITE.url}/beginner): pick a use (gaming, streaming, video editing, 3D, AI, coding, office) and a budget; get a complete compatible build.
- [Pro](${SITE.url}/pro): build part by part with a recommended pick and the reason at each step.
- [Advanced](${SITE.url}/advanced): choose every part with filters for brand, socket, chipset, memory and price, or import an existing quote.
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
