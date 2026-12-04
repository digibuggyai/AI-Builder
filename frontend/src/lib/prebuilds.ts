export type Prebuild = {
  lakh: number;
  cpu: string;
  gpu: string;
  ram: string;
  storage: string;
  board: string;
  psu: string;
  cooler: string;
  case: string;
};

export type PrebuildRange = {
  slug: string;
  name: string;
  use: string;
  builds: Prebuild[];
};

const ENTRY = {
  cpu: "AMD Ryzen 5 7500F",
  gpu: "MSI RTX 5060 Ventus 2X OC 8GB",
  ram: "Crucial Pro OC 16GB DDR5 6000 CL36",
  storage: "Crucial E100 1TB NVMe Gen4",
  board: "MSI B850M Gaming Plus WiFi 6E",
  psu: "MSI MAG A650BN 650W Bronze",
  cooler: "DeepCool AK400",
  case: "MSI MAG Forge 130A Airflow",
};

const MID = {
  cpu: "AMD Ryzen 7 7700X",
  gpu: "MSI RTX 5060 Ventus 2X OC 8GB",
  ram: "Crucial Pro OC 16GB DDR5 6000 CL36",
  storage: "WD Black SN7100 1TB NVMe Gen4",
  board: "MSI B850M Gaming Plus WiFi 6E",
  psu: "MSI MAG A750GL 750W Gold",
  cooler: "DeepCool LE360 V2 360mm liquid",
  case: "Cooler Master Elite 681 ARGB",
};

const TOP = {
  cpu: "AMD Ryzen 7 9700X",
  gpu: "Colorful RTX 5060 Ti Gaming Duo 16GB",
  ram: "Crucial Pro OC 16GB DDR5 6000 CL36",
  storage: "WD Black SN7100 1TB NVMe Gen4",
  board: "MSI B850M Gaming Plus WiFi 6E",
  psu: "MSI MAG A850GL 850W Gold",
  cooler: "DeepCool LE360 V2 360mm liquid",
  case: "Cooler Master Elite 681 ARGB",
};

export const PREBUILDS: PrebuildRange[] = [
  {
    slug: "gaming",
    name: "Gaming",
    use: "High-FPS 1080p and 1440p gaming",
    builds: [
      { ...ENTRY, lakh: 1.55, cpu: "AMD Ryzen 5 7600X", gpu: "MSI RTX 5050 Gaming OC 8GB" },
      { ...MID, lakh: 1.78, storage: "Crucial E100 1TB NVMe Gen4", board: "MSI B850 Gaming Plus WiFi 6E" },
      { ...TOP, lakh: 2.1, gpu: "MSI RTX 5060 Ti Ventus 2X OC Plus 8GB", board: "MSI MAG B850 Tomahawk Max WiFi" },
    ],
  },
  {
    slug: "editing",
    name: "Editing",
    use: "Video editing in Premiere and DaVinci",
    builds: [{ ...ENTRY, lakh: 1.6 }, { ...MID, lakh: 1.8 }, { ...TOP, lakh: 2.35 }],
  },
  {
    slug: "content",
    name: "Content creation",
    use: "Recording, editing and thumbnails",
    builds: [{ ...ENTRY, lakh: 1.6 }, { ...MID, lakh: 1.8 }, { ...TOP, lakh: 2.35, gpu: "MSI RTX 5060 Ti Gaming Duo 16GB" }],
  },
  {
    slug: "3d",
    name: "3D & animation",
    use: "Blender, Maya and rendering",
    builds: [
      { ...ENTRY, lakh: 1.61 },
      { ...MID, lakh: 1.8, board: "MSI B850 Gaming Plus WiFi 6E" },
      { ...TOP, lakh: 2.34, board: "MSI B850 Gaming Plus WiFi 6E" },
    ],
  },
  {
    slug: "vfx",
    name: "VFX & design",
    use: "After Effects, Photoshop and Illustrator",
    builds: [
      { ...ENTRY, lakh: 1.61, cpu: "AMD Ryzen 5 7500X" },
      { ...MID, lakh: 1.8, psu: "MSI MAG A750BN Gold" },
      { ...TOP, lakh: 2.35, gpu: "MSI RTX 5060 Ti Gaming Duo 16GB" },
    ],
  },
  {
    slug: "ai",
    name: "AI / ML",
    use: "Local models, Python and training",
    builds: [
      { ...ENTRY, lakh: 1.5 },
      { ...MID, lakh: 1.75 },
      { ...TOP, lakh: 2.1, gpu: "MSI RTX 5060 Ventus 2X OC 16GB" },
    ],
  },
  {
    slug: "streaming",
    name: "Streaming",
    use: "Game and stream from one PC",
    builds: [
      {
        lakh: 2.2,
        cpu: "Intel Core Ultra 5 245K",
        gpu: "MSI RTX 5060 Ti Ventus 2X OC Plus 16GB",
        ram: "Corsair Vengeance 16GB DDR5 6000 CL36",
        storage: "Corsair MP600 Pro NH 1TB NVMe Gen4",
        board: "MSI B860M Gaming Plus WiFi 6E",
        psu: "MSI MAG A750GN 750W Gold",
        cooler: "Arctic Freezer 36 ARGB",
        case: "MSI MAG Forge 120A Airflow",
      },
    ],
  },
  {
    slug: "white",
    name: "All-white",
    use: "Clean white setups",
    builds: [
      {
        lakh: 1.65,
        cpu: "AMD Ryzen 5 7600X",
        gpu: "MSI RTX 5060 Ventus 2X OC 8GB",
        ram: "ADATA XPG Lancer Blade White 16GB DDR5 6000",
        storage: "Crucial E100 1TB NVMe Gen4",
        board: "MSI B850M Gaming Plus WiFi 6E",
        psu: "MSI MAG A750GL 750W Gold",
        cooler: "MSI MAG CoreFrozr AA13 White",
        case: "Ant Esports Crystal Z2 White",
      },
      {
        lakh: 2.0,
        cpu: "AMD Ryzen 7 7700X",
        gpu: "MSI RTX 5060 Ti Ventus 2X OC Plus 8GB",
        ram: "ADATA XPG Lancer Blade White 16GB DDR5 6000",
        storage: "Crucial E100 1TB NVMe Gen4",
        board: "MSI B850M Gaming Plus WiFi 6E",
        psu: "MSI MAG A850GL 850W Gold",
        cooler: "MSI MAG CoreLiquid A13 360 White",
        case: "Thermaltake H570 TG White",
      },
      {
        lakh: 2.3,
        cpu: "AMD Ryzen 7 9700X",
        gpu: "Colorful RTX 5060 Ti Gaming Duo 16GB",
        ram: "ADATA XPG Lancer Blade White 16GB DDR5 6000",
        storage: "WD Black SN7100 1TB NVMe Gen4",
        board: "MSI B850 Gaming Plus WiFi 6E",
        psu: "MSI MAG A850GL White 850W Gold",
        cooler: "MSI MAG CoreLiquid A13 360 White",
        case: "Thermaltake H570 TG White",
      },
    ],
  },
  {
    slug: "budget",
    name: "Budget",
    use: "Strong value under ₹1.5 lakh",
    builds: [
      {
        lakh: 1.1,
        cpu: "AMD Ryzen 5 5600X",
        gpu: "MSI RTX 3050 Ventus 2X OC 6GB",
        ram: "Corsair Vengeance LPX 16GB DDR4 3200",
        storage: "Corsair MP600 Pro NH 1TB NVMe Gen4",
        board: "MSI B550M Pro-VDH WiFi",
        psu: "MSI MAG A750BN 750W Bronze",
        cooler: "MSI MAG CoreFrozr AA13",
        case: "MSI MAG Forge 120A Airflow",
      },
      {
        lakh: 1.25,
        cpu: "AMD Ryzen 5 5600X",
        gpu: "MSI RTX 5050 Shadow 2X OC 8GB",
        ram: "Corsair Vengeance LPX 16GB DDR4 3200",
        storage: "Corsair MP600 Pro NH 1TB NVMe Gen4",
        board: "MSI B550M Pro-VDH WiFi",
        psu: "MSI MAG A750BN 750W Bronze",
        cooler: "MSI MAG CoreFrozr AA13",
        case: "MSI MAG Forge 120A Airflow",
      },
      {
        lakh: 1.5,
        cpu: "AMD Ryzen 5 7600X",
        gpu: "MSI RTX 5050 Shadow 2X OC 8GB",
        ram: "Crucial Pro 16GB DDR5 6000",
        storage: "Corsair MP600 Pro NH 1TB NVMe Gen4",
        board: "MSI B850M Gaming Pro WiFi 6E",
        psu: "MSI MAG A750BN 750W Bronze",
        cooler: "MSI MAG CoreFrozr AA13",
        case: "Cooler Master Elite 681 ARGB",
      },
    ],
  },
];

export const lakhLabel = (lakh: number) => `₹${lakh.toFixed(2)}L`;

export const prebuildImage = (slug: string, index: number) => `/builds/ready/${slug}/${index + 1}.webp`;
export const prebuildCover = (slug: string) => `/builds/ready/${slug}/0.webp`;
export const prebuildPdf = (slug: string) => `/builds/ready/${slug}/brochure.pdf`;

export function prebuildMessage(range: PrebuildRange, build: Prebuild) {
  return [
    `Hi Digibuggy, I'm interested in the ${lakhLabel(build.lakh)} ${range.name} build:`,
    "",
    `• CPU: ${build.cpu}`,
    `• GPU: ${build.gpu}`,
    `• RAM: ${build.ram}`,
    `• Storage: ${build.storage}`,
    `• Motherboard: ${build.board}`,
    `• PSU: ${build.psu}`,
    `• Cooler: ${build.cooler}`,
    `• Case: ${build.case}`,
    "",
    "Is it available, and what's today's price?",
  ].join("\n");
}

export type PrebuildPage = { path: string; range: string; title: string; heading: string; intro: string; keywords: string[] };

export const PREBUILD_PAGES: PrebuildPage[] = [
  {
    path: "gaming-pc",
    range: "gaming",
    title: "Gaming PC Build in India",
    heading: "Gaming PC builds",
    intro: "Ready gaming PC builds for high-FPS 1080p and 1440p play in games like GTA V, Valorant, Fortnite and Call of Duty. Each one is checked part by part and built at our Nehru Place store.",
    keywords: ["gaming PC build India", "gaming PC under 2 lakh", "custom gaming PC Delhi", "1440p gaming PC"],
  },
  {
    path: "video-editing-pc",
    range: "editing",
    title: "Video Editing PC Build in India",
    heading: "Video editing PC builds",
    intro: "PC builds for editing in Premiere Pro and DaVinci Resolve, with fast NVMe storage for smooth timelines and a graphics card that speeds up exports.",
    keywords: ["video editing PC build India", "PC for Premiere Pro", "DaVinci Resolve PC build"],
  },
  {
    path: "content-creation-pc",
    range: "content",
    title: "Content Creation PC Build in India",
    heading: "Content creation PC builds",
    intro: "PCs for YouTubers and creators who record, edit and design thumbnails on one machine.",
    keywords: ["content creation PC India", "YouTube editing PC build"],
  },
  {
    path: "3d-animation-pc",
    range: "3d",
    title: "3D Animation & Rendering PC Build in India",
    heading: "3D and animation PC builds",
    intro: "Builds for Blender, Maya and 3ds Max, with strong multi-core processors and liquid cooling for long renders.",
    keywords: ["3D rendering PC India", "Blender PC build", "animation workstation India"],
  },
  {
    path: "vfx-graphic-design-pc",
    range: "vfx",
    title: "VFX & Graphic Design PC Build in India",
    heading: "VFX and graphic design PC builds",
    intro: "PCs for After Effects, Photoshop and Illustrator that stay quick with large files and many layers.",
    keywords: ["graphic design PC India", "After Effects PC build", "Photoshop PC build"],
  },
  {
    path: "ai-ml-pc",
    range: "ai",
    title: "AI & Machine Learning PC Build in India",
    heading: "AI and machine learning PC builds",
    intro: "Desktop PCs for running local AI models, Python and model training, built around NVIDIA RTX graphics cards with CUDA.",
    keywords: ["AI PC build India", "machine learning PC India", "deep learning workstation", "PC for local LLM"],
  },
  {
    path: "streaming-pc",
    range: "streaming",
    title: "Streaming PC Build in India",
    heading: "Streaming PC build",
    intro: "One PC to game and stream at the same time, with an Intel Core Ultra processor and NVENC encoding on the graphics card.",
    keywords: ["streaming PC build India", "PC for gaming and streaming"],
  },
  {
    path: "white-pc",
    range: "white",
    title: "All-White PC Build in India",
    heading: "All-white PC builds",
    intro: "Clean white setups with a white case, cooler, memory and power supply that match.",
    keywords: ["white PC build India", "white gaming PC"],
  },
  {
    path: "budget-pc",
    range: "budget",
    title: "Budget PC Build in India from ₹1.1 Lakh",
    heading: "Budget PC builds",
    intro: "The most performance for the money, from ₹1.1 lakh, for gaming and everyday work.",
    keywords: ["budget PC build India", "PC under 1.5 lakh", "cheap gaming PC India"],
  },
];

export const pageForRange = (range: string) => PREBUILD_PAGES.find((p) => p.range === range);
export const rangeFor = (page: PrebuildPage) => PREBUILDS.find((r) => r.slug === page.range)!;
