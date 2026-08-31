import { create } from "zustand";
import type Lenis from "lenis";

/* ------------------------------------------------------------------ */
/*  Mutable per-frame scrub state (driven by GSAP ScrollTrigger,       */
/*  consumed inside useFrame — kept outside React for zero re-renders) */
/* ------------------------------------------------------------------ */
export const scrub = {
  cam: { px: 21, py: 8.5, pz: 25, tx: 0, ty: 2.4, tz: 0 },
  cutaway: 0, // 0 = full shell, 1 = sliced dollhouse
  kitchen: 0, // 0..1 layered assembly progress
  pointer: { x: 0, y: 0 }, // parallax
};

export const lenisHolder: { current: Lenis | null } = { current: null };

export type PartId = "cab" | "counter" | "floor";

export interface Swatch {
  id: string;
  name: string;
  hex: string;
  rough: number;
  note: string;
}

export const SWATCHES: Record<PartId, Swatch[]> = {
  cab: [
    { id: "oak", name: "Natural Oak", hex: "#c9a876", rough: 0.55, note: "Matte lacquer · rift-sawn" },
    { id: "walnut", name: "Smoked Walnut", hex: "#5d4630", rough: 0.42, note: "Oiled · open grain" },
    { id: "graphite", name: "Graphite Fenix", hex: "#3b3b3d", rough: 0.3, note: "Anti-fingerprint nanotech" },
  ],
  counter: [
    { id: "marble", name: "Carrara Marble", hex: "#e9e6de", rough: 0.16, note: "Honed · book-matched" },
    { id: "granite", name: "Black Granite", hex: "#2e2e30", rough: 0.34, note: "Flamed · absolute black" },
    { id: "quartz", name: "Sand Quartz", hex: "#d6c9b2", rough: 0.22, note: "Engineered · warm aggregate" },
  ],
  floor: [
    { id: "oak", name: "White Oak Plank", hex: "#c7a87e", rough: 0.5, note: "220 mm wide · UV oiled" },
    { id: "smoked", name: "Smoked Oak", hex: "#8a6f52", rough: 0.45, note: "Fumed · brushed" },
    { id: "concrete", name: "Polished Concrete", hex: "#b4b0a6", rough: 0.28, note: "Sealed · radiant-heated" },
  ],
};

export const PART_LABEL: Record<PartId, string> = {
  cab: "Cabinetry & Island Base",
  counter: "Countertops & Waterfall",
  floor: "Floor Finish",
};

/* ------------------------------------------------------------------ */
/*  UI store                                                           */
/* ------------------------------------------------------------------ */
interface HomeState {
  section: number;
  setSection: (s: number) => void;
  blueprint: boolean;
  setBlueprint: (b: boolean) => void;
  timeOfDay: number; // 0..1 across 24 h
  setTimeOfDay: (t: number) => void;
  selected: PartId;
  setSelected: (p: PartId) => void;
  mats: Record<PartId, string>;
  setMat: (part: PartId, swatchId: string) => void;
}

export const useHome = create<HomeState>((set) => ({
  section: 0,
  setSection: (s) => set({ section: s }),
  blueprint: false,
  setBlueprint: (b) => set({ blueprint: b }),
  timeOfDay: 0.42, // ~10:00
  setTimeOfDay: (t) => set({ timeOfDay: t }),
  selected: "cab",
  setSelected: (p) => set({ selected: p }),
  mats: { cab: "oak", counter: "marble", floor: "oak" },
  setMat: (part, swatchId) =>
    set((st) => ({ mats: { ...st.mats, [part]: swatchId } })),
}));

/* ------------------------------------------------------------------ */
/*  Section metadata (camera captions + nav)                           */
/* ------------------------------------------------------------------ */
export interface SectionMeta {
  id: string;
  nav: string;
  kicker: string;
  title: string;
  accent?: string; // italic word
  body: string;
}

export const SECTIONS: SectionMeta[] = [
  {
    id: "s-intro",
    nav: "Prologue",
    kicker: "Meridian Atelier — Residential Study N°7",
    title: "A house you can",
    accent: "walk through",
    body: "Before a single wall is poured, scroll the full build — from street view to the last pendant switched on.",
  },
  {
    id: "s-exterior",
    nav: "Exterior",
    kicker: "01 · Approach",
    title: "Timber, glass &",
    accent: "quiet geometry",
    body: "A flat-roofed pavilion clad in thermally-modified ash. Drag the sun across the sky — the facade answers in real time.",
  },
  {
    id: "s-plan",
    nav: "Floor Plan",
    kicker: "02 · The Plan",
    title: "Sliced open,",
    accent: "room by room",
    body: "Flip to Blueprint for the CAD schematic, or stay in the 3D cutaway and tap a marker to glide inside.",
  },
  {
    id: "s-kitchen",
    nav: "Kitchen",
    kicker: "03 · Assembly",
    title: "Watch the kitchen",
    accent: "build itself",
    body: "Frame → finishes → cabinetry → appliances. Then click any surface and re-skin it live from the palette.",
  },
  {
    id: "s-living",
    nav: "Living",
    kicker: "04 · Sunlit Living",
    title: "Light does the",
    accent: "decorating",
    body: "A 5.4 m glazed bay pours southern light over bouclé, travertine and a blackened-steel hearth.",
  },
  {
    id: "s-suite",
    nav: "Master Suite",
    kicker: "05 · Master Suite",
    title: "Waking up in",
    accent: "soft focus",
    body: "Linen, oak and morning gold. The en-suite bath hides behind the fluted glass wall on your left.",
  },
  {
    id: "s-estimate",
    nav: "Estimate",
    kicker: "06 · Your Build",
    title: "Price the dream,",
    accent: "to the digit",
    body: "Dial in area, rooms and finish tier — the architectural quote updates as you move.",
  },
];

/* small easing helpers shared by the 3D layer */
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeIO = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
