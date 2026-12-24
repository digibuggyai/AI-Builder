import type { Metadata, Viewport } from "next";
import { Archivo, Figtree } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ChatWidget } from "@/components/ChatWidget";
import { LeadTracker } from "@/components/LeadTracker";
import { Toaster } from "@/components/Toaster";
import { JsonLd } from "@/components/JsonLd";
import { SITE, storeSchema } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "AI PC Builder India · Build a Custom PC Online | Digibuggy",
    template: "%s | Digibuggy AI PC Builder",
  },
  description: SITE.description,
  keywords: [
    "AI PC builder",
    "AI PC builder India",
    "Digibuggy AI PC builder",
    "Digibuggy PC builder",
    "PC builder",
    "PC builder India",
    "custom PC builder",
    "build PC online India",
    "PC build checker",
    "PC compatibility checker",
    "gaming PC build India",
    "custom gaming PC Delhi",
    "PC parts price India",
    "Nehru Place PC build",
    "Digibuggy",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_IN",
    url: "/",
    title: "Digibuggy AI PC Builder · Build a custom PC online",
    description: SITE.description,
    images: [{ url: "/builds/white.jpg", width: 1200, height: 1200, alt: "A white custom PC built at Digibuggy" }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t="light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      data-theme="light"
      suppressHydrationWarning
      className={`${archivo.variable} ${figtree.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <JsonLd data={storeSchema} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />

        <main id="main" className="flex-1">
          {children}
        </main>

        <SiteFooter />
        <ChatWidget />
        <Toaster />
        <LeadTracker />
      </body>
    </html>
  );
}
