// Archit's try-on catalog. Each item is drawn live on the body (no image files needed).
import type { BodyShape } from "../lib/body";

export type GarmentType = "tee" | "vtee" | "shirt" | "jacket" | "hoodie" | "kurta" | "dress";

export interface Garment {
  id: string;
  name: string;
  type: GarmentType;
  color: string; // main fabric colour
  accent: string; // collar / buttons / trims
  stripes?: string; // optional stripe colour
  price: number; // INR
  suits: BodyShape[];
  why: string; // one-line reason it's recommended
}

export const catalog: Garment[] = [
  {
    id: "g1",
    name: "Charcoal V-Neck Tee",
    type: "vtee",
    color: "#2f3136",
    accent: "#1c1d21",
    price: 799,
    suits: ["inverted-triangle", "oval"],
    why: "The V-neck draws the eye down and softens broad shoulders.",
  },
  {
    id: "g2",
    name: "Indigo Mandarin Kurta",
    type: "kurta",
    color: "#2e3d7c",
    accent: "#d9b45a",
    price: 1899,
    suits: ["inverted-triangle", "oval", "rectangle"],
    why: "A long vertical line balances your frame and lengthens you.",
  },
  {
    id: "g3",
    name: "Olive Utility Jacket",
    type: "jacket",
    color: "#5d6b3a",
    accent: "#e9e4d6",
    price: 2999,
    suits: ["rectangle", "triangle", "oval"],
    why: "Structured shoulders add shape and balance up top.",
  },
  {
    id: "g4",
    name: "Breton Stripe Tee",
    type: "tee",
    color: "#f4f1ea",
    accent: "#1f2a4d",
    stripes: "#1f2a4d",
    price: 999,
    suits: ["rectangle", "triangle"],
    why: "Horizontal stripes widen the shoulders and add visual interest.",
  },
  {
    id: "g5",
    name: "White Oxford Shirt",
    type: "shirt",
    color: "#f2f4f7",
    accent: "#c9ced6",
    price: 1499,
    suits: ["rectangle", "inverted-triangle", "triangle"],
    why: "A crisp collar and clean structure sharpen any silhouette.",
  },
  {
    id: "g6",
    name: "Sage Oversized Hoodie",
    type: "hoodie",
    color: "#9bb08f",
    accent: "#7f9473",
    price: 1999,
    suits: ["rectangle", "triangle"],
    why: "Relaxed volume up top balances wider hips and adds shape.",
  },
  {
    id: "g7",
    name: "Rust Flared Dress",
    type: "dress",
    color: "#b4532f",
    accent: "#8a3c20",
    price: 2499,
    suits: ["inverted-triangle", "rectangle"],
    why: "Flare from the waist adds volume below to balance shoulders.",
  },
  {
    id: "g8",
    name: "Black Open Overshirt",
    type: "jacket",
    color: "#1b1b1d",
    accent: "#cfcfcf",
    price: 2199,
    suits: ["oval", "inverted-triangle"],
    why: "Worn open, it creates a long slimming vertical line.",
  },
  {
    id: "g9",
    name: "Mustard Crew Tee",
    type: "tee",
    color: "#d9a426",
    accent: "#b0841a",
    price: 699,
    suits: ["triangle", "rectangle"],
    why: "A bright top draws the eye upward and balances your frame.",
  },
];

/** Best matches first, then the rest. */
export function recommend(shape: BodyShape): { best: Garment[]; more: Garment[] } {
  return {
    best: catalog.filter((g) => g.suits.includes(shape)),
    more: catalog.filter((g) => !g.suits.includes(shape)),
  };
}
