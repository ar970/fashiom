// Complete Gen Z outfits ("looks"), personalised by who you're shopping for.
// Trend direction (2026): baggy/wide denim, XXL hoodies, open flannels over tees,
// retro track jackets (blokecore), puffers and rain shells (gorpcore), baby tees,
// tennis-core polos, café-racer leather, grandpa knits, animal print and slip dresses.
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
  polo: "Polo",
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
  { id: "jeans-5755", name: "Light Boyfriend Jeans", image: "/archit/clothes/jeans-5755.webp", price: 2099, type: "Boyfriend jeans", for: "women" },
  { id: "jeans-5758", name: "Washed Black Jeans", image: "/archit/clothes/jeans-5758.webp", price: 2199, type: "Black jeans" },
  { id: "jeans-5767", name: "Light Straight Jeans", image: "/archit/clothes/jeans-5767.webp", price: 1999, type: "Straight jeans" },
  { id: "jeans-5749", name: "Vintage Mid Wash Jeans", image: "/archit/clothes/jeans-5749.webp", price: 2099, type: "Vintage jeans" },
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
  { id: "slime-moto", name: "Slime Moto", vibe: "Statement", for: "women", live: ["tee-5448", "jacket-lj17"], items: ["jacket-lj17", "tee-5448", "jeans-5758"], suits: ["triangle", "rectangle", "inverted-triangle"], why: "An acid-green cropped biker over grey and washed black denim: loud in the best way." },
  { id: "slip", name: "Off-Duty Leather", vibe: "90s model", for: "women", live: ["dress-49", "jacket-8032"], items: ["jacket-8032", "dress-49", "heels-7443"], suits: ["rectangle", "oval", "inverted-triangle"], why: "A leather jacket thrown over a black slip mini: effortless, every time." },
  { id: "tiger", name: "Wild Thing", vibe: "Animal print", for: "women", live: ["dress-80"], items: ["dress-80", "heels-7443"], suits: ["rectangle", "inverted-triangle", "triangle"], why: "Animal print is back: a fitted tiger mini with black heels is pure confidence." },
  { id: "tennis", name: "Tennis Club", vibe: "Tennis-core", for: "women", live: ["polo-8154"], items: ["polo-8154", "jeans-5767"], suits: ["triangle", "rectangle"], why: "A bright fitted polo with light straight jeans: sporty, clean, very now." },
  { id: "old-money-w", name: "Old Money", vibe: "Quiet luxury", for: "women", live: ["polo-8155"], items: ["polo-8155", "jeans-5758", "heels-7454"], suits: ["rectangle", "inverted-triangle", "oval"], why: "A cream polo, washed black denim and nude heels: understated and expensive-looking." },
  { id: "ringer", name: "Clean Girl", vibe: "Minimal", for: "women", live: ["tee-5441"], items: ["tee-5441", "jeans-5755"], suits: ["rectangle", "inverted-triangle", "oval"], why: "A white ringer tee with light boyfriend jeans: simple, fresh and very now." },
  { id: "lace", name: "Black Lace Date", vibe: "Romantic", for: "women", live: ["dress-81", "jacket-8026"], items: ["jacket-8026", "dress-81", "heels-7444"], suits: ["inverted-triangle", "rectangle"], why: "A cropped oxblood biker over black lace: soft meets edge." },
  { id: "sunshine", name: "Sunshine Pleats", vibe: "Soft", for: "women", live: ["dress-85"], items: ["dress-85", "heels-7454"], suits: ["triangle", "rectangle", "oval"], why: "Soft yellow pleats skim the body and light up any room." },
  { id: "puffer-w", name: "Cosy Gorpcore", vibe: "Gorpcore", for: "women", live: ["hoodie-32", "jacket-8033"], items: ["jacket-8033", "hoodie-32", "jeans-5767"], suits: ["triangle", "rectangle"], why: "A cream puffer over a purple hoodie with straight denim: soft, cosy, colourful." },
  { id: "fleece", name: "Soft Sporty", vibe: "Athleisure", for: "women", live: ["tee-8166", "jacket-8039"], items: ["jacket-8039", "tee-8166", "jeans-5756"], suits: ["triangle", "rectangle", "oval"], why: "A hot-pink zip fleece worn open over a cream tee with baggy jeans." },
  { id: "lbd", name: "Little Black Dress", vibe: "Going out", for: "women", live: ["dress-75"], items: ["dress-75", "heels-7443"], suits: ["inverted-triangle", "rectangle"], why: "A halter skater dress balances broader shoulders; black heels lengthen." },
  { id: "coquette", name: "Coquette Brunch", vibe: "Coquette", for: "women", live: ["dress-6"], items: ["dress-6", "heels-7444"], suits: ["inverted-triangle", "rectangle"], why: "A flared polka-dot dress adds volume below to balance the shoulders." },
  { id: "cottage", name: "Cottagecore", vibe: "Soft", for: "women", live: ["dress-33"], items: ["dress-33", "heels-7454"], suits: ["triangle", "rectangle"], why: "A sweetheart floral draws the eye up; nude heels elongate." },
  { id: "teedress", name: "Red Tee Dress", vibe: "Easy", for: "women", live: ["dress-63"], items: ["dress-63", "heels-7444"], suits: ["rectangle", "triangle", "oval"], why: "A cap-sleeve tee dress with a soft waist: day to night in one piece." },
  { id: "cobalt", name: "Cobalt Lace", vibe: "Date night", for: "women", live: ["dress-87"], items: ["dress-87", "heels-7443"], suits: ["rectangle", "inverted-triangle"], why: "A defined waist creates curves; black heels lengthen the leg." },
  { id: "pink-hoodie", name: "Pink XXL Hoodie", vibe: "Oversized", for: "women", live: ["hoodie-23"], items: ["hoodie-23", "jeans-5762"], suits: ["rectangle", "triangle", "oval"], why: "An oversized pink hoodie over wide-leg jeans: comfy, cute, Gen Z." },
  { id: "heart", name: "Heart Eyes", vibe: "Vintage", for: "women", live: ["dress-3"], items: ["dress-3", "heels-7454"], suits: ["inverted-triangle", "rectangle"], why: "A 50s-style heart-print swing dress: a cinched waist and a full skirt." },
  { id: "revival", name: "2010s Revival", vibe: "Indie sleaze", for: "women", live: ["tee-5441"], items: ["tee-5441", "jeans-5753", "heels-7443"], suits: ["rectangle", "inverted-triangle"], why: "Skinny jeans are back: a ringer tee, light skinnies and black heels." },
  { id: "fairisle-w", name: "Ski Lodge", vibe: "Cosy", for: "women", live: ["sweater-72"], items: ["sweater-72", "jeans-5755"], suits: ["triangle", "rectangle"], why: "A Fair Isle knit with boyfriend jeans: cosy, vintage, Pinterest-ready." },
  // ---- Menswear ----
  { id: "cafe", name: "Café Racer", vibe: "70s rocker", for: "men", live: ["tee-5427", "jacket-lj35"], items: ["jacket-lj35", "tee-5427", "jeans-5765"], suits: ["rectangle", "triangle", "inverted-triangle"], why: "A tan café racer over a black tee with raw denim: timeless rock and roll." },
  { id: "aviator", name: "Top Gun", vibe: "Main character", for: "men", live: ["tee-8166", "jacket-lj21"], items: ["jacket-lj21", "tee-8166", "jeans-5749"], suits: ["triangle", "rectangle"], why: "A shearling aviator broadens the shoulders; a cream tee keeps it clean." },
  { id: "tennis-m", name: "Retro Tennis", vibe: "Tennis-core", for: "men", live: ["polo-8158"], items: ["polo-8158", "jeans-5767"], suits: ["rectangle", "triangle", "inverted-triangle"], why: "A tipped polo with light straight jeans: 70s court style, zero effort." },
  { id: "mod", name: "Mod Revival", vibe: "60s mod", for: "men", live: ["polo-8143", "jacket-8047"], items: ["jacket-8047", "polo-8143", "jeans-5758"], suits: ["inverted-triangle", "rectangle", "oval"], why: "A Harrington over a black polo with black jeans: sharp, slim, British." },
  { id: "cardigan", name: "Grandpa Cardigan", vibe: "Old-school", for: "men", live: ["tee-8148", "sweater-28"], items: ["sweater-28", "tee-8148", "jeans-5756"], suits: ["rectangle", "oval", "triangle"], why: "A Fair Isle zip cardigan worn open over a green tee: thrifted, but make it fashion." },
  { id: "colourblock", name: "Colour-Block Puffer", vibe: "Gorpcore", for: "men", live: ["sweater-42", "jacket-8055"], items: ["jacket-8055", "sweater-42", "jeans-5765"], suits: ["triangle", "rectangle"], why: "A colour-blocked puffer over a grey crew: outdoor tech for the city." },
  { id: "blokecore", name: "Blokecore", vibe: "Retro sport", for: "men", live: ["tee-5448", "jacket-8056"], items: ["jacket-8056", "tee-5448", "jeans-5746"], suits: ["inverted-triangle", "rectangle", "triangle"], why: "A retro track jacket with relaxed denim: terrace style, straight off TikTok." },
  { id: "moto", name: "Moto Grunge", vibe: "Edgy", for: "men", live: ["hoodie-19", "jacket-8025"], items: ["jacket-8025", "hoodie-19", "jeans-5758"], suits: ["rectangle", "triangle"], why: "A leather biker over a hoodie with washed black denim: structure meets slouch." },
  { id: "utility", name: "Utility Layers", vibe: "Streetwear", for: "men", live: ["hoodie-16", "jacket-8048"], items: ["jacket-8048", "hoodie-16", "jeans-5749"], suits: ["oval", "rectangle", "inverted-triangle"], why: "A field jacket worn open over a hoodie draws a long vertical line." },
  { id: "layers", name: "Plaid Over Hoodie", vibe: "Layered", for: "men", live: ["hoodie-24", "shirt-8106"], items: ["shirt-8106", "hoodie-24", "jeans-5745"], suits: ["oval", "rectangle", "inverted-triangle"], why: "An overshirt over a hoodie is the layering move; long open lines flatter." },
  { id: "clean", name: "Clean Fit", vibe: "Minimal", for: "men", live: ["shirt-8117"], items: ["shirt-8117", "jeans-5767"], suits: ["oval", "inverted-triangle", "rectangle"], why: "A black shirt worn loose with light straight jeans: quiet but sharp." },
  { id: "check", name: "Summer Check", vibe: "90s", for: "men", live: ["shirt-8079"], items: ["shirt-8079", "jeans-5745"], suits: ["rectangle", "triangle"], why: "Checks add width up top; classic denim keeps it grounded." },
  { id: "bomber", name: "Sand Bomber", vibe: "Neutral", for: "men", live: ["tee-5450", "jacket-8030"], items: ["jacket-8030", "tee-5450", "jeans-5765"], suits: ["inverted-triangle", "rectangle", "oval"], why: "A sand bomber over a slate tee with raw denim: calm, clean, grown-up." },
  { id: "party", name: "Night Out", vibe: "Going out", for: "men", live: ["shirt-8083"], items: ["shirt-8083", "jeans-5749"], suits: ["rectangle", "triangle"], why: "A rich emerald shirt with vintage denim: dressed up without trying." },
  { id: "stripe", name: "Riviera Stripe", vibe: "Holiday", for: "men", live: ["shirt-8087"], items: ["shirt-8087", "jeans-5767"], suits: ["oval", "rectangle"], why: "A striped half-sleeve shirt with light jeans: vertical lines lengthen." },
  // ---- For everyone ----
  { id: "tux", name: "Canadian Tuxedo", vibe: "Double denim", for: "all", live: ["shirt-8069"], items: ["shirt-8069", "jeans-5758"], suits: ["rectangle", "inverted-triangle", "triangle"], why: "Double denim, done right: an indigo shirt with washed black jeans." },
  { id: "xxl", name: "The XXL Hoodie", vibe: "Oversized", for: "all", live: ["hoodie-19"], items: ["hoodie-19", "jeans-5762"], suits: ["rectangle", "oval", "inverted-triangle"], why: "Gen Z's uniform: an oversized black hoodie over wide-leg baggy denim." },
  { id: "slime", name: "Slime Time", vibe: "Acid brights", for: "all", live: ["hoodie-17"], items: ["hoodie-17", "jeans-5745"], suits: ["triangle", "rectangle"], why: "An acid-green hoodie with classic straight denim: loud, but easy." },
  { id: "fisherman", name: "Fisherman", vibe: "Gorpcore", for: "all", live: ["tee-5427", "jacket-rc3"], items: ["jacket-rc3", "tee-5427", "jeans-5746"], suits: ["triangle", "rectangle", "oval"], why: "A yellow fisherman shell over black with wide jeans: rainy-day main character." },
  { id: "grunge", name: "Skate Grunge", vibe: "90s skate", for: "all", live: ["tee-5427", "shirt-8114"], items: ["shirt-8114", "tee-5427", "jeans-5756"], suits: ["rectangle", "triangle", "oval"], why: "A plaid flannel over a black tee with baggy light-wash jeans." },
  { id: "purple", name: "Purple Haze", vibe: "Colour pop", for: "all", live: ["hoodie-32"], items: ["hoodie-32", "jeans-5749"], suits: ["rectangle", "triangle", "oval"], why: "A rich purple hoodie with vintage denim: bold but easy." },
  { id: "gorp", name: "Colour Clash", vibe: "Gorpcore", for: "all", live: ["hoodie-45", "jacket-8031"], items: ["jacket-8031", "hoodie-45", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A red puffer over a mustard hoodie: colour clashing is a 2026 flex." },
  { id: "shell", name: "90s Windbreaker", vibe: "Throwback", for: "all", live: ["tee-5450", "jacket-8051"], items: ["jacket-8051", "tee-5450", "jeans-5749"], suits: ["triangle", "rectangle"], why: "A neon shell over a slate tee with vintage denim: pure 90s energy." },
  { id: "y2k", name: "Y2K Raglan", vibe: "Y2K", for: "all", live: ["tee-5443"], items: ["tee-5443", "jeans-5762"], suits: ["triangle", "rectangle"], why: "A contrast-sleeve baseball tee with wide-leg jeans, very 2000s." },
  { id: "nordic", name: "Nordic Knit", vibe: "Old-school", for: "all", live: ["sweater-7"], items: ["sweater-7", "jeans-5745"], suits: ["triangle", "rectangle"], why: "An old-school patterned knit with classic denim keeps it young." },
  { id: "boxy", name: "Boxy Tee + Baggy", vibe: "Clean fit", for: "all", live: ["tee-5449"], items: ["tee-5449", "jeans-5756"], suits: ["triangle", "rectangle"], why: "A bright boxy tee with baggy denim: simple, loud, easy." },
  { id: "vneck", name: "Smart Knit", vibe: "Quiet luxury", for: "all", live: ["sweater-43"], items: ["sweater-43", "jeans-5746"], suits: ["inverted-triangle", "oval"], why: "A V-neck knit softens broad shoulders; relaxed jeans keep it easy." },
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
