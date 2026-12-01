export const SITE = {
  name: "Digibuggy PC Builder",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://ai-builder-one-vert.vercel.app",
  description:
    "Plan your PC online and pick it up from our Nehru Place store. Every part is checked for socket, memory, power and case fit, with prices in rupees and a 3-year warranty.",
  phone: { display: "+91 93114 47394", href: "tel:+919311447394" },
  whatsapp: "https://api.whatsapp.com/send?phone=919311447394",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || null,
  store: "Nehru Place, New Delhi",
  hours: "Mon–Sat, 11 AM – 7 PM",
  warrantyYears: 3,
  assemblyRupees: 2_000,
};

export const whatsappWith = (text: string) => `${SITE.whatsapp}&text=${encodeURIComponent(text)}`;
