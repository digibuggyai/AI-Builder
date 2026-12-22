import { BUILD_PARTS, READY_BUILDS, READY_RANGES, type ReadyBuild } from "./readyBuilds";

export type Prebuild = {
  id: string;
  name: string;
  tier: ReadyBuild["tier"];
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

const USE: Record<string, string> = {
  budget: "Strong value from ₹1.1 lakh",
  gaming: "High-FPS 1080p and 1440p gaming",
  editing: "Video editing in Premiere and DaVinci",
  content: "Recording, editing and thumbnails",
  "3d": "Blender, Maya and rendering",
  vfx: "After Effects, Photoshop and Illustrator",
  ai: "Local models, Python and training",
  architect: "CAD, 3D modelling and visualisation",
  streaming: "Game and stream from one PC",
  white: "Clean all-white setups",
};

const partName = (id: string) => BUILD_PARTS.find((p) => p.id === id)?.name ?? id;

const toPrebuild = (b: ReadyBuild): Prebuild => ({
  id: b.id,
  name: b.name,
  tier: b.tier,
  lakh: b.lakh,
  cpu: partName(b.parts.cpu),
  gpu: partName(b.parts.gpu),
  ram: partName(b.parts.ram),
  storage: partName(b.parts.storage),
  board: partName(b.parts.motherboard),
  psu: partName(b.parts.psu),
  cooler: partName(b.parts.cooler),
  case: partName(b.parts.case),
});

export const PREBUILDS: PrebuildRange[] = READY_RANGES.map((r) => ({
  slug: r.slug,
  name: r.name,
  use: USE[r.slug] ?? "",
  builds: READY_BUILDS.filter((b) => b.range === r.slug).map(toPrebuild),
}));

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
    path: "architect-pc",
    range: "architect",
    title: "Architect & CAD PC Build in India",
    heading: "Architect PC builds",
    intro: "Workstations for architects that handle CAD, 3D modelling, real-time visualisation and GPU-accelerated rendering without slowing down.",
    keywords: ["architect PC build India", "PC for AutoCAD and Revit", "workstation for architects", "rendering PC Delhi"],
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
