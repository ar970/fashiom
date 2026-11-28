// Complete Gen Z outfits ("looks") built from the catalog, plus bottoms and shoes.
// Trend direction (2026): baggy/wide denim, XXL hoodies, open flannels over tees,
// retro track jackets (blokecore), puffers (gorpcore), old-school knits, 90s shells.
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
  { id: "jeans-5762", name: "Wide-Leg Baggy Jeans", image: "/archit/clothes/jeans-5762.webp", price: 2299, type: "Baggy jeans" },
  { id: "jeans-5756", name: "Light Wash Baggy Jeans", image: "/archit/clothes/jeans-5756.webp", price: 2199, type: "Baggy jeans" },
  { id: "jeans-5746", name: "Mid Wash Relaxed Jeans", image: "/archit/clothes/jeans-5746.webp", price: 1999, type: "Relaxed jeans" },
  { id: "jeans-5745", name: "Classic Straight Jeans", image: "/archit/clothes/jeans-5745.webp", price: 1999, type: "Jeans" },
  { id: "jeans-5765", name: "Raw Indigo Slim Jeans", image: "/archit/clothes/jeans-5765.webp", price: 2499, type: "Jeans" },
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
  vibe: string; // short Gen Z tag
  /** The piece shown live in the mirror (the outermost top). */
  live: string;
  /** All pieces in the look, outermost first. */
  items: string[];
  suits: BodyShape[];
  why: string;
}

export const looks: Look[] = [
  { id: "xxl", name: "The XXL Hoodie", vibe: "Oversized", live: "hoodie-19", items: ["hoodie-19", "jeans-5762"], suits: ["rectangle", "oval", "inverted-triangle"], why: "Gen Z's uniform: an oversized black hoodie over wide-leg baggy denim." },
  { id: "grunge", name: "Skate Grunge", vibe: "90s skate", live: "shirt-8114", items: ["shirt-8114", "tee-5427", "jeans-5756"], suits: ["rectangle", "triangle", "oval"], why: "Open plaid flannel over a black tee with baggy light-wash jeans." },
  { id: "bloke", name: "Blokecore", vibe: "Retro sport", live: "jacket-8056", items: ["jacket-8056", "tee-5427", "jeans-5746"], suits: ["inverted-triangle", "rectangle", "triangle"], why: "A retro track jacket with relaxed denim: terrace style, straight off TikTok." },
  { id: "gorp", name: "Gorpcore", vibe: "Outdoor tech", live: "jacket-8031", items: ["jacket-8031", "hoodie-19", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A puffer over a hoodie adds volume up top; wide jeans balance it." },
  { id: "shell", name: "90s Windbreaker", vibe: "Throwback", live: "jacket-8051", items: ["jacket-8051", "tee-5427", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A loud neon shell, a black tee and baggy denim: pure 90s energy." },
  { id: "layers", name: "Plaid Over Hoodie", vibe: "Layered", live: "shirt-8106", items: ["shirt-8106", "hoodie-24", "jeans-5762"], suits: ["oval", "rectangle", "inverted-triangle"], why: "An overshirt over a hoodie is the layering move; long open lines flatter." },
  { id: "y2k", name: "Y2K Raglan", vibe: "Y2K", live: "tee-5443", items: ["tee-5443", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A contrast-sleeve baseball tee with wide-leg jeans, very 2000s." },
  { id: "grandpa", name: "Grandpa Knit", vibe: "Old-school", live: "sweater-7", items: ["sweater-7", "jeans-5756"], suits: ["triangle", "rectangle"], why: "Old-school patterned knits are back; baggy denim keeps it young." },
  { id: "moto", name: "Moto Grunge", vibe: "Edgy", live: "jacket-8025", items: ["jacket-8025", "hoodie-19", "jeans-5746"], suits: ["rectangle", "triangle"], why: "A leather biker over a hoodie: structure meets slouch." },
  { id: "utility", name: "Utility Layers", vibe: "Streetwear", live: "jacket-8048", items: ["jacket-8048", "hoodie-16", "jeans-5762"], suits: ["oval", "rectangle", "inverted-triangle"], why: "A field jacket worn open over a hoodie draws a long vertical line." },
  { id: "boxy", name: "Boxy Tee + Baggy", vibe: "Clean fit", live: "tee-5449", items: ["tee-5449", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A bright boxy tee with baggy denim: simple, loud, easy." },
  { id: "clean", name: "Clean Fit", vibe: "Minimal", live: "shirt-8117", items: ["shirt-8117", "jeans-5762"], suits: ["oval", "inverted-triangle", "rectangle"], why: "A black shirt worn loose with wide jeans: quiet but sharp." },
  { id: "coquette", name: "Coquette Brunch", vibe: "Coquette", live: "dress-6", items: ["dress-6", "heels-7444"], suits: ["inverted-triangle", "rectangle"], why: "A flared polka-dot dress adds volume below to balance the shoulders." },
  { id: "date", name: "Date Night", vibe: "Going out", live: "dress-87", items: ["dress-87", "heels-7443"], suits: ["rectangle", "inverted-triangle"], why: "A defined waist creates curves; black heels lengthen the leg." },
  { id: "cottage", name: "Cottagecore", vibe: "Soft", live: "dress-33", items: ["dress-33", "heels-7454"], suits: ["triangle", "rectangle"], why: "A sweetheart floral draws the eye up; nude heels elongate." },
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
