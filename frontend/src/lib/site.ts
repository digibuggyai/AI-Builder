import { newRef, trackTap, withRef } from "./leads";

export const SITE = {
  name: "Digibuggy AI PC Builder",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://aipcbuilder.digibuggy.com",
  description:
    "Digibuggy AI PC Builder: build a custom PC online in India. AI picks compatible parts for gaming, editing and AI work, checks socket, memory, power and case fit, and shows live prices in rupees. Pick it up from our Nehru Place store with a 3-year warranty.",
  phone: { display: "+91 93114 47394", href: "tel:+919311447394" },
  storePhone: { display: "+91 92176 67394", href: "tel:+919217667394" },
  whatsapp: "https://wa.me/919311447394",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "sales@digibuggy.com",
  address: { street: "207, Second Floor, Mansarovar Building, 90 Nehru Place", city: "New Delhi", postalCode: "110019" },
  directions: "https://maps.app.goo.gl/ZedvpnrcnEBxHKpU8",
  social: {
    facebook: "https://www.facebook.com/digibuggy",
    instagram: "https://www.instagram.com/digibuggy/",
    youtube: "https://www.youtube.com/@digibuggy",
    linkedin: "https://www.linkedin.com/company/digibuggy",
  },
  store: "Nehru Place, New Delhi",
  hours: "Mon–Sat, 11 AM – 7 PM",
  warrantyYears: 3,
  assemblyRupees: 2_000,
  bookingRupees: 2_000,
  consultRupees: 99,
  upiId: process.env.NEXT_PUBLIC_UPI_ID || null,
  consultUrl: process.env.NEXT_PUBLIC_CONSULT_URL || null,
};

export const whatsappWith = (text: string) => `${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

export function openWhatsApp(text: string, track = true) {
  const ref = newRef();
  if (track) trackTap(text, ref);
  const url = whatsappWith(track ? withRef(text, ref) : text);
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
      address: {
        "@type": "PostalAddress",
        streetAddress: SITE.address.street,
        addressLocality: SITE.address.city,
        postalCode: SITE.address.postalCode,
        addressRegion: "Delhi",
        addressCountry: "IN",
      },
      email: SITE.email,
      areaServed: { "@type": "Country", name: "India" },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          opens: "11:00",
          closes: "19:00",
        },
      ],
      sameAs: ["https://digibuggy.com", "https://www.facebook.com/digibuggy", "https://www.instagram.com/digibuggy/", "https://www.youtube.com/@digibuggy", "https://www.linkedin.com/company/digibuggy"],
      contactPoint: { "@type": "ContactPoint", telephone: "+91-9311447394", contactType: "sales", areaServed: "IN", availableLanguage: ["English", "Hindi"] },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      alternateName: ["AI PC Builder by Digibuggy", "Digibuggy PC Builder"],
      url: SITE.url,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE.url}/#store` },
    },
    {
      "@type": "WebApplication",
      name: SITE.name,
      alternateName: ["AI PC Builder", "Digibuggy PC Builder", "PC Builder India"],
      url: SITE.url,
      description: SITE.description,
      featureList: ["AI build recommendations by use and budget", "Automatic compatibility checks", "Live part prices in INR", "Import a quote from text or a photo", "PDF and WhatsApp quotes"],
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      provider: { "@id": `${SITE.url}/#store` },
    },
  ],
};
