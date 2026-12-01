export const SITE = {
  name: "Digibuggy PC Builder",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://ai-builder-one-vert.vercel.app",
  description:
    "Plan your PC online and pick it up from our Nehru Place store. Every part is checked for socket, memory, power and case fit, with prices in rupees and a 3-year warranty.",
  phone: { display: "+91 93114 47394", href: "tel:+919311447394" },
  whatsapp: "https://wa.me/919311447394",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || null,
  store: "Nehru Place, New Delhi",
  hours: "Mon–Sat, 11 AM – 7 PM",
  warrantyYears: 3,
  assemblyRupees: 2_000,
};

export const whatsappWith = (text: string) => `${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

export function openWhatsApp(text: string) {
  const url = whatsappWith(text);
  if (window.matchMedia("(pointer: coarse)").matches) window.location.href = url;
  else window.open(url, "_blank", "noopener,noreferrer");
}

export const storeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ComputerStore",
      "@id": `${SITE.url}/#store`,
      name: "Digibuggy",
      url: SITE.url,
      logo: `${SITE.url}/apple-icon.png`,
      image: `${SITE.url}/builds/white.jpg`,
      description: SITE.description,
      telephone: "+91-9311447394",
      priceRange: "₹₹₹",
      currenciesAccepted: "INR",
      address: { "@type": "PostalAddress", addressLocality: "Nehru Place, New Delhi", addressRegion: "Delhi", addressCountry: "IN" },
      areaServed: { "@type": "Country", name: "India" },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          opens: "11:00",
          closes: "19:00",
        },
      ],
      sameAs: ["https://digibuggy.com"],
      contactPoint: { "@type": "ContactPoint", telephone: "+91-9311447394", contactType: "sales", areaServed: "IN", availableLanguage: ["English", "Hindi"] },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE.url}/#store` },
    },
    {
      "@type": "WebApplication",
      name: SITE.name,
      url: SITE.url,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      provider: { "@id": `${SITE.url}/#store` },
    },
  ],
};
