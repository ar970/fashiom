// Complete outfits ("looks") built from the catalog, plus bottoms and shoes.
// Images: pngimg.com, licensed CC BY-NC 4.0.
import type { BodyShape } from "../lib/body";
import { catalog } from "./catalog";

export interface Piece {
  id: string;
  name: string;
  image: string;
  price: number;
  type: string; // label shown on cards, e.g. "Jacket", "Jeans"
}

const KIND_TYPE: Record<string, string> = {
  tee: "Tee",
  sweater: "Knit",
  hoodie: "Hoodie",
  shirt: "Shirt",
  jacket: "Jacket",
  dress: "Dress",
};

const extras: Piece[] = [
  { id: "jeans-5745", name: "Classic Straight Jeans", image: "/archit/clothes/jeans-5745.webp", price: 1999, type: "Jeans" },
  { id: "jeans-5748", name: "Light Wash Jeans", image: "/archit/clothes/jeans-5748.webp", price: 1899, type: "Jeans" },
  { id: "jeans-5752", name: "Dark Skinny Jeans", image: "/archit/clothes/jeans-5752.webp", price: 2199, type: "Jeans" },
  { id: "jeans-5765", name: "Raw Indigo Slim Jeans", image: "/archit/clothes/jeans-5765.webp", price: 2499, type: "Jeans" },
  { id: "jeans-5746", name: "Mid Wash Relaxed Jeans", image: "/archit/clothes/jeans-5746.webp", price: 1999, type: "Jeans" },
  { id: "heels-7443", name: "Black Patent Heels", image: "/archit/clothes/heels-7443.webp", price: 2799, type: "Heels" },
  { id: "heels-7454", name: "Nude Pumps", image: "/archit/clothes/heels-7454.webp", price: 2599, type: "Heels" },
  { id: "heels-7444", name: "Cherry Red Heels", image: "/archit/clothes/heels-7444.webp", price: 2799, type: "Heels" },
];

/** Every piece that can be shown, swiped or added to the cart. */
export const pieces: Piece[] = [
  ...catalog.map((g) => ({ id: g.id, name: g.name, image: g.image, price: g.price, type: KIND_TYPE[g.kind] })),
  ...extras,
];
export const pieceById = new Map(pieces.map((p) => [p.id, p]));

export interface Look {
  id: string;
  name: string;
  /** The piece shown live in the mirror (the outermost top). */
  live: string;
  /** All pieces in the look, outermost first. */
  items: string[];
  suits: BodyShape[];
  why: string;
}

export const looks: Look[] = [
  { id: "street", name: "Street Classic", live: "jacket-8025", items: ["jacket-8025", "tee-5427", "jeans-5765"], suits: ["rectangle", "triangle"], why: "A structured biker adds shape up top; slim dark denim keeps the line clean." },
  { id: "smart", name: "Smart Casual", live: "sweater-43", items: ["sweater-43", "jeans-5752"], suits: ["inverted-triangle", "oval"], why: "The V-neck softens broad shoulders and dark denim balances the frame." },
  { id: "utility", name: "Utility Layers", live: "jacket-8048", items: ["jacket-8048", "tee-5427", "jeans-5746"], suits: ["oval", "rectangle", "triangle"], why: "An open field jacket draws a long vertical line without adding bulk." },
  { id: "mono", name: "All-Black Mono", live: "shirt-8117", items: ["shirt-8117", "jeans-5752"], suits: ["oval", "inverted-triangle", "rectangle"], why: "One dark colour head to toe reads sharp, long and lean." },
  { id: "bomber", name: "Neutral Bomber", live: "jacket-8030", items: ["jacket-8030", "tee-5450", "jeans-5765"], suits: ["inverted-triangle", "rectangle", "oval"], why: "A straight bomber keeps shoulders in proportion; muted tones stay easy." },
  { id: "campus", name: "Campus Cozy", live: "hoodie-45", items: ["hoodie-45", "jeans-5745"], suits: ["triangle", "rectangle"], why: "A bright, roomy hoodie adds volume up top to balance the hips." },
  { id: "pop", name: "Colour Pop", live: "tee-5449", items: ["tee-5449", "jeans-5745"], suits: ["triangle", "rectangle"], why: "A bold top pulls the eye up; classic denim keeps it grounded." },
  { id: "check", name: "Summer Check", live: "shirt-8079", items: ["shirt-8079", "jeans-5748"], suits: ["rectangle", "triangle"], why: "Checks add width up top; light denim keeps it fresh." },
  { id: "brunch", name: "Sunday Brunch", live: "dress-6", items: ["dress-6", "heels-7444"], suits: ["inverted-triangle", "rectangle"], why: "The flared skirt adds volume below to balance your shoulders." },
  { id: "date", name: "Date Night", live: "dress-87", items: ["dress-87", "heels-7443"], suits: ["rectangle", "inverted-triangle"], why: "A defined waist creates curves; black heels lengthen the leg." },
  { id: "floral", name: "Garden Party", live: "dress-33", items: ["dress-33", "heels-7454"], suits: ["triangle", "rectangle"], why: "A sweetheart neckline draws the eye up; nude heels elongate." },
  { id: "knit", name: "Nordic Knit", live: "sweater-7", items: ["sweater-7", "jeans-5765"], suits: ["triangle", "rectangle"], why: "A patterned chest adds presence up top; dark slim denim balances it." },
];

export const lookPrice = (l: Look) => l.items.reduce((sum, id) => sum + (pieceById.get(id)?.price ?? 0), 0);

/** Looks ranked for a body shape: best 4 first, then the rest. */
export function rankLooks(shape: BodyShape | undefined): { best: Look[]; more: Look[] } {
  if (!shape) return { best: looks.slice(0, 4), more: looks.slice(4) };
  const score = (l: Look) => {
    const i = l.suits.indexOf(shape);
    return i < 0 ? 0 : 3 - Math.min(i, 2);
  };
  const ranked = [...looks].sort((a, b) => score(b) - score(a));
  const best = ranked.filter((l) => score(l) > 0).slice(0, 4);
  return { best, more: ranked.filter((l) => !best.includes(l)) };
}
