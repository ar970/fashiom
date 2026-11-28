// Archit's try-on catalog: real product photos (transparent cut-outs).
// Images: pngimg.com, licensed CC BY-NC 4.0 (free for non-commercial use with credit).
import type { BodyShape } from "../lib/body";

export type GarmentKind = "tee" | "sweater" | "hoodie" | "shirt" | "jacket" | "dress";

export interface Garment {
  id: string;
  name: string;
  kind: GarmentKind;
  image: string;
  /** Shoulder seams in the image, as fractions of width/height: [left x, right x, y]. */
  shoulders: [number, number, number];
  price: number; // INR
  suits: BodyShape[];
  why: string;
}

const DEFAULT_SHOULDERS: Record<GarmentKind, [number, number, number]> = {
  tee: [0.22, 0.78, 0.08],
  sweater: [0.22, 0.78, 0.14],
  hoodie: [0.22, 0.78, 0.15],
  shirt: [0.22, 0.78, 0.1],
  jacket: [0.21, 0.79, 0.1],
  dress: [0.3, 0.7, 0.05],
};

type Item = Omit<Garment, "image" | "shoulders"> & { file: string; shoulders?: [number, number, number] };

const items: Item[] = [
  { id: "tee-5427", file: "tee-5427", name: "Essential Black Tee", kind: "tee", price: 599, suits: ["inverted-triangle", "oval", "rectangle"], why: "Dark, plain and clean: it streamlines broad shoulders and a fuller middle." },
  { id: "tee-5449", file: "tee-5449", name: "Coral Crew Tee", kind: "tee", price: 649, suits: ["triangle", "rectangle"], why: "A bright top pulls the eye upward and balances wider hips." },
  { id: "tee-5450", file: "tee-5450", name: "Slate Teal Tee", kind: "tee", price: 649, suits: ["rectangle", "triangle"], why: "A muted colour with a relaxed cut adds easy shape." },
  { id: "tee-5443", file: "tee-5443", name: "Red Raglan Baseball Tee", kind: "tee", price: 799, suits: ["triangle", "rectangle"], why: "Contrast sleeves widen the shoulder line and balance your frame." },
  { id: "sweater-43", file: "hoodie-43", name: "Grey V-Neck Sweater", kind: "sweater", price: 1499, suits: ["inverted-triangle", "oval"], why: "The V-neck draws the eye down the centre and softens broad shoulders." },
  { id: "sweater-7", file: "hoodie-7", name: "Nordic Knit Pullover", kind: "sweater", price: 2299, suits: ["triangle", "rectangle"], why: "A pattern on the chest adds volume up top to balance your hips." },
  { id: "hoodie-16", file: "hoodie-16", name: "Sky Blue Pullover Hoodie", kind: "hoodie", price: 1599, suits: ["rectangle", "triangle"], why: "Relaxed volume up top adds shape and balance." },
  { id: "hoodie-24", file: "hoodie-24", name: "Scarlet Hoodie", kind: "hoodie", price: 1599, suits: ["triangle", "rectangle"], why: "A bold colour up top draws attention to your shoulders." },
  { id: "hoodie-45", file: "hoodie-45", name: "Mustard Hoodie", kind: "hoodie", price: 1699, suits: ["triangle", "rectangle"], why: "A warm, bright top balances a lower-heavy frame." },
  { id: "hoodie-19", file: "hoodie-19", name: "Midnight Black Hoodie", kind: "hoodie", price: 1599, suits: ["oval", "inverted-triangle", "rectangle"], why: "Solid black is streamlined and easy to wear." },
  { id: "hoodie-23", file: "hoodie-23", name: "Blush Pink Hoodie", kind: "hoodie", price: 1599, suits: ["triangle", "rectangle"], why: "A soft colour up top keeps the focus on your face and shoulders." },
  { id: "shirt-8069", file: "shirt-8069", shoulders: [0.18, 0.82, 0.1], name: "Indigo Denim Shirt", kind: "shirt", price: 1799, suits: ["rectangle", "inverted-triangle", "triangle"], why: "Structured but soft: a denim shirt sharpens any frame." },
  { id: "shirt-8117", file: "shirt-8117", name: "Black Slim Shirt", kind: "shirt", price: 1499, suits: ["oval", "inverted-triangle", "rectangle"], why: "A dark button-down creates a long, clean vertical line." },
  { id: "shirt-8083", file: "shirt-8083", name: "Emerald Party Shirt", kind: "shirt", price: 1699, suits: ["rectangle", "triangle"], why: "A rich colour and a sharp collar add presence up top." },
  { id: "shirt-8079", file: "shirt-8079", name: "Red Gingham Half-Sleeve", kind: "shirt", price: 1299, suits: ["rectangle", "triangle"], why: "Checks add visual width up top to balance your proportions." },
  { id: "shirt-8087", file: "shirt-8087", shoulders: [0.25, 0.75, 0.1], name: "Blue Stripe Half-Sleeve", kind: "shirt", price: 1299, suits: ["oval", "rectangle"], why: "Vertical stripes lengthen and slim the torso." },
  { id: "jacket-8025", file: "jacket-8025", name: "Black Leather Biker", kind: "jacket", price: 4999, suits: ["rectangle", "triangle"], why: "Structured shoulders and zips add shape where you want it." },
  { id: "jacket-8026", file: "jacket-8026", name: "Oxblood Leather Biker", kind: "jacket", price: 5499, suits: ["rectangle", "triangle"], why: "A cropped, structured jacket balances wider hips." },
  { id: "jacket-8048", file: "jacket-8048", name: "Olive Field Jacket", kind: "jacket", price: 3499, suits: ["oval", "rectangle", "triangle"], why: "Utility pockets and a straight cut add structure without bulk." },
  { id: "jacket-8031", file: "jacket-8031", name: "Red Puffer Jacket", kind: "jacket", price: 3999, suits: ["triangle", "rectangle"], why: "Volume up top balances a lower-heavy frame." },
  { id: "jacket-8030", file: "jacket-8030", name: "Sand Bomber Jacket", kind: "jacket", price: 2999, suits: ["inverted-triangle", "rectangle", "oval"], why: "A neutral, straight bomber keeps your shoulders in proportion." },
  { id: "shirt-8114", file: "shirt-8114", name: "Red Plaid Flannel", kind: "shirt", price: 1599, suits: ["rectangle", "triangle", "oval"], why: "Worn open over a tee, a flannel adds easy layers and shape." },
  { id: "shirt-8106", file: "shirt-8106", name: "Grey Plaid Overshirt", kind: "shirt", price: 1699, suits: ["oval", "rectangle", "inverted-triangle"], why: "A muted overshirt layers over anything and keeps lines long." },
  { id: "jacket-8056", file: "jacket-8056", name: "Retro Track Jacket", kind: "jacket", price: 2499, suits: ["inverted-triangle", "rectangle", "triangle"], why: "Blokecore staple: the zip line and stripes add sporty structure." },
  { id: "jacket-8051", file: "jacket-8051", name: "Neon 90s Windbreaker", kind: "jacket", price: 2299, suits: ["triangle", "rectangle"], why: "A loud, roomy shell pulls the eye up and adds volume on top." },
  { id: "dress-6", file: "dress-6", name: "Red Polka Skater Dress", kind: "dress", price: 2299, suits: ["inverted-triangle", "rectangle"], why: "The flared skirt adds volume below to balance the shoulders." },
  { id: "dress-3", file: "dress-3", name: "Navy Heart Print Dress", kind: "dress", price: 2499, suits: ["inverted-triangle", "rectangle"], why: "A cinched waist and full skirt create an hourglass line." },
  { id: "dress-87", file: "dress-87", name: "Cobalt Lace Dress", kind: "dress", price: 2799, suits: ["rectangle", "inverted-triangle"], why: "A defined waist adds curves to a straight frame." },
  { id: "dress-33", file: "dress-33", shoulders: [0.3, 0.7, 0.03], name: "Floral Sweetheart Dress", kind: "dress", price: 2999, suits: ["triangle", "rectangle"], why: "A sweetheart neckline draws the eye up and balances the hips." },
];

export const catalog: Garment[] = items.map(({ file, shoulders, ...rest }) => ({
  ...rest,
  image: `/archit/clothes/${file}.webp`,
  shoulders: shoulders ?? DEFAULT_SHOULDERS[rest.kind],
}));

/** Top matches for a shape (an item's first-listed shapes count most), then the rest. */
export function recommend(shape: BodyShape): { best: Garment[]; more: Garment[] } {
  const score = (g: Garment) => {
    const i = g.suits.indexOf(shape);
    return i < 0 ? 0 : 3 - Math.min(i, 2);
  };
  const best = catalog
    .filter((g) => score(g) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 8);
  return { best, more: catalog.filter((g) => !best.includes(g)) };
}

export const IMAGE_CREDIT = "Clothing images: pngimg.com (CC BY-NC 4.0)";
