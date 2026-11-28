// Complete Gen Z outfits ("looks"), personalised by who you're shopping for.
// Trend direction (2026): baggy/wide denim, XXL hoodies, open flannels over tees,
// retro track jackets (blokecore), puffers (gorpcore), baby tees, slip and mini dresses.
// Images: pngimg.com, licensed CC BY-NC 4.0.
import type { BodyShape } from "../lib/body";
import { catalog, matchesStyle, type Style } from "./catalog";

export interface Piece {
  id: string;
  name: string;
  image: string;
  price: number;
  type: string; // label shown on cards, e.g. "Jacket", "Jeans"
  for?: "men" | "women";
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
  { id: "jeans-5765", name: "Raw Indigo Slim Jeans", image: "/archit/clothes/jeans-5765.webp", price: 2499, type: "Jeans", for: "men" },
  { id: "jeans-5753", name: "Light Skinny Jeans", image: "/archit/clothes/jeans-5753.webp", price: 1899, type: "Jeans", for: "women" },
  { id: "heels-7443", name: "Black Patent Heels", image: "/archit/clothes/heels-7443.webp", price: 2799, type: "Heels", for: "women" },
  { id: "heels-7454", name: "Nude Pumps", image: "/archit/clothes/heels-7454.webp", price: 2599, type: "Heels", for: "women" },
  { id: "heels-7444", name: "Cherry Red Heels", image: "/archit/clothes/heels-7444.webp", price: 2799, type: "Heels", for: "women" },
];

/** Every piece that can be shown, swiped or added to the cart. */
export const pieces: Piece[] = [
  ...catalog.map((g) => ({ id: g.id, name: g.name, image: g.image, price: g.price, type: KIND_TYPE[g.kind], for: g.for })),
  ...extras,
];
export const pieceById = new Map(pieces.map((p) => [p.id, p]));

export interface Look {
  id: string;
  name: string;
  vibe: string; // short Gen Z tag
  for: Style;
  /** Pieces drawn live in the mirror, innermost first (e.g. hoodie, then jacket). */
  live: string[];
  /** All pieces in the look, outermost first. */
  items: string[];
  suits: BodyShape[];
  why: string;
}

export const looks: Look[] = [
  // ---- Womenswear ----
  { id: "babytee", name: "Y2K Baby Tee", vibe: "Y2K", for: "women", live: ["tee-5453"], items: ["tee-5453", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A fitted hot-pink baby tee with wide-leg jeans: the 2000s proportion that's everywhere." },
  { id: "slip", name: "Off-Duty Leather", vibe: "90s model", for: "women", live: ["dress-49", "jacket-8032"], items: ["jacket-8032", "dress-49", "heels-7443"], suits: ["rectangle", "oval", "inverted-triangle"], why: "A leather jacket thrown over a black slip mini: effortless, every time." },
  { id: "ringer", name: "Clean Girl", vibe: "Minimal", for: "women", live: ["tee-5441"], items: ["tee-5441", "jeans-5756"], suits: ["rectangle", "inverted-triangle", "oval"], why: "A white ringer tee with baggy light denim: simple, fresh and very now." },
  { id: "lbd", name: "Little Black Dress", vibe: "Going out", for: "women", live: ["dress-75"], items: ["dress-75", "heels-7443"], suits: ["inverted-triangle", "rectangle"], why: "A halter skater dress balances broader shoulders; black heels lengthen." },
  { id: "puffer-w", name: "Cosy Gorpcore", vibe: "Gorpcore", for: "women", live: ["hoodie-23", "jacket-8033"], items: ["jacket-8033", "hoodie-23", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A cream puffer over a pink hoodie with wide-leg denim: soft and cosy." },
  { id: "fleece", name: "Soft Sporty", vibe: "Athleisure", for: "women", live: ["tee-5441", "jacket-8039"], items: ["jacket-8039", "tee-5441", "jeans-5756"], suits: ["triangle", "rectangle", "oval"], why: "A bright zip fleece worn open over a ringer tee with baggy jeans." },
  { id: "biker-w", name: "Biker Date Night", vibe: "Edgy", for: "women", live: ["dress-49", "jacket-8026"], items: ["jacket-8026", "dress-49", "heels-7444"], suits: ["rectangle", "triangle", "inverted-triangle"], why: "A cropped oxblood biker over a black mini defines the waist." },
  { id: "coquette", name: "Coquette Brunch", vibe: "Coquette", for: "women", live: ["dress-6"], items: ["dress-6", "heels-7444"], suits: ["inverted-triangle", "rectangle"], why: "A flared polka-dot dress adds volume below to balance the shoulders." },
  { id: "cottage", name: "Cottagecore", vibe: "Soft", for: "women", live: ["dress-33"], items: ["dress-33", "heels-7454"], suits: ["triangle", "rectangle"], why: "A sweetheart floral draws the eye up; nude heels elongate." },
  { id: "teedress", name: "Red Tee Dress", vibe: "Easy", for: "women", live: ["dress-63"], items: ["dress-63", "heels-7444"], suits: ["rectangle", "triangle", "oval"], why: "A cap-sleeve tee dress with a soft waist: day to night in one piece." },
  { id: "lace", name: "Lace Date", vibe: "Romantic", for: "women", live: ["dress-87"], items: ["dress-87", "heels-7443"], suits: ["rectangle", "inverted-triangle"], why: "A defined waist creates curves; black heels lengthen the leg." },
  { id: "hoodie-w", name: "Pink XXL Hoodie", vibe: "Oversized", for: "women", live: ["hoodie-23"], items: ["hoodie-23", "jeans-5762"], suits: ["rectangle", "triangle", "oval"], why: "An oversized pink hoodie over wide-leg jeans: comfy, cute, Gen Z." },
  // ---- Menswear ----
  { id: "blokecore", name: "Blokecore", vibe: "Retro sport", for: "men", live: ["tee-5427", "jacket-8056"], items: ["jacket-8056", "tee-5427", "jeans-5746"], suits: ["inverted-triangle", "rectangle", "triangle"], why: "A retro track jacket with relaxed denim: terrace style, straight off TikTok." },
  { id: "moto", name: "Moto Grunge", vibe: "Edgy", for: "men", live: ["hoodie-19", "jacket-8025"], items: ["jacket-8025", "hoodie-19", "jeans-5746"], suits: ["rectangle", "triangle"], why: "A leather biker over a hoodie: structure meets slouch." },
  { id: "utility", name: "Utility Layers", vibe: "Streetwear", for: "men", live: ["hoodie-16", "jacket-8048"], items: ["jacket-8048", "hoodie-16", "jeans-5762"], suits: ["oval", "rectangle", "inverted-triangle"], why: "A field jacket worn open over a hoodie draws a long vertical line." },
  { id: "layers", name: "Plaid Over Hoodie", vibe: "Layered", for: "men", live: ["hoodie-24", "shirt-8106"], items: ["shirt-8106", "hoodie-24", "jeans-5762"], suits: ["oval", "rectangle", "inverted-triangle"], why: "An overshirt over a hoodie is the layering move; long open lines flatter." },
  { id: "clean", name: "Clean Fit", vibe: "Minimal", for: "men", live: ["shirt-8117"], items: ["shirt-8117", "jeans-5762"], suits: ["oval", "inverted-triangle", "rectangle"], why: "A black shirt worn loose with wide jeans: quiet but sharp." },
  { id: "check", name: "Summer Check", vibe: "90s", for: "men", live: ["shirt-8079"], items: ["shirt-8079", "jeans-5745"], suits: ["rectangle", "triangle"], why: "Checks add width up top; classic denim keeps it grounded." },
  // ---- For everyone ----
  { id: "xxl", name: "The XXL Hoodie", vibe: "Oversized", for: "all", live: ["hoodie-19"], items: ["hoodie-19", "jeans-5762"], suits: ["rectangle", "oval", "inverted-triangle"], why: "Gen Z's uniform: an oversized black hoodie over wide-leg baggy denim." },
  { id: "grunge", name: "Skate Grunge", vibe: "90s skate", for: "all", live: ["tee-5427", "shirt-8114"], items: ["shirt-8114", "tee-5427", "jeans-5756"], suits: ["rectangle", "triangle", "oval"], why: "A plaid flannel over a black tee with baggy light-wash jeans." },
  { id: "gorp", name: "Gorpcore", vibe: "Outdoor tech", for: "all", live: ["hoodie-19", "jacket-8031"], items: ["jacket-8031", "hoodie-19", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A puffer over a hoodie adds volume up top; wide jeans balance it." },
  { id: "shell", name: "90s Windbreaker", vibe: "Throwback", for: "all", live: ["tee-5427", "jacket-8051"], items: ["jacket-8051", "tee-5427", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A loud neon shell, a black tee and baggy denim: pure 90s energy." },
  { id: "y2k", name: "Y2K Raglan", vibe: "Y2K", for: "all", live: ["tee-5443"], items: ["tee-5443", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A contrast-sleeve baseball tee with wide-leg jeans, very 2000s." },
  { id: "grandpa", name: "Grandpa Knit", vibe: "Old-school", for: "all", live: ["sweater-7"], items: ["sweater-7", "jeans-5756"], suits: ["triangle", "rectangle"], why: "Old-school patterned knits are back; baggy denim keeps it young." },
  { id: "boxy", name: "Boxy Tee + Baggy", vibe: "Clean fit", for: "all", live: ["tee-5449"], items: ["tee-5449", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A bright boxy tee with baggy denim: simple, loud, easy." },
  { id: "vneck", name: "Smart Knit", vibe: "Quiet luxury", for: "all", live: ["sweater-43"], items: ["sweater-43", "jeans-5762"], suits: ["inverted-triangle", "oval"], why: "A V-neck knit softens broad shoulders; wide jeans keep it relaxed." },
];

export const lookPrice = (l: Look) => l.items.reduce((sum, id) => sum + (pieceById.get(id)?.price ?? 0), 0);

/** Looks for this shopper, ranked for their body shape: best 4 first, then the rest. */
export function rankLooks(shape: BodyShape | undefined, style: Style): { best: Look[]; more: Look[] } {
  const pool = looks.filter((l) => style === "all" || l.for === "all" || l.for === style);
  // Gendered looks first for a gendered shopper, so their picks feel made for them.
  const own = (l: Look) => (style !== "all" && l.for === style ? 1 : 0);
  const score = (l: Look) => {
    const i = shape ? l.suits.indexOf(shape) : 0;
    return (i < 0 ? 0 : 3 - Math.min(i, 2)) * 2 + own(l);
  };
  const ranked = [...pool].sort((a, b) => score(b) - score(a));
  const best = ranked.slice(0, 4);
  return { best, more: ranked.slice(4) };
}

export const piecesFor = (style: Style) => pieces.filter((p) => matchesStyle(p.for, style));
