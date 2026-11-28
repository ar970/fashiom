// Archit's try-on catalog: real product photos (transparent cut-outs).
// Images: pngimg.com, licensed CC BY-NC 4.0 (free for non-commercial use with credit).
import type { BodyShape } from "../lib/body";

export type GarmentKind = "tee" | "polo" | "sweater" | "hoodie" | "shirt" | "jacket" | "dress";
/** Who a piece or look is styled for. Unisex pieces leave this out. */
export type Style = "men" | "women" | "all";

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
  /** "men" or "women" for gendered pieces; unisex when left out. */
  for?: "men" | "women";
  /** Width of the shoulder anchors relative to real shoulders (straps sit inside: < 1). */
  fitWidth?: number;
  /** Dresses: where the hem falls, 0 = hips, 1 = knees. */
  hemAt?: number;
  /** Dresses: widest the skirt may get, in shoulder widths. */
  hemWidth?: number;
}

const DEFAULT_SHOULDERS: Record<GarmentKind, [number, number, number]> = {
  tee: [0.22, 0.78, 0.08],
  polo: [0.22, 0.78, 0.08],
  sweater: [0.22, 0.78, 0.14],
  hoodie: [0.22, 0.78, 0.15],
  shirt: [0.22, 0.78, 0.1],
  jacket: [0.21, 0.79, 0.1],
  dress: [0.3, 0.7, 0.05],
};

type Item = Omit<Garment, "image" | "shoulders"> & { file: string; shoulders?: [number, number, number] };

// Note: keep `shoulders` directly after `file` (the fit-geometry script reads it from there).
const items: Item[] = [
  { id: "tee-5427", file: "tee-5427", name: "Essential Black Tee", kind: "tee", price: 599, suits: ["inverted-triangle", "oval", "rectangle"], why: "Dark, plain and clean: it streamlines broad shoulders and a fuller middle." },
  { id: "tee-5449", file: "tee-5449", name: "Coral Crew Tee", kind: "tee", price: 649, suits: ["triangle", "rectangle"], why: "A bright top pulls the eye upward and balances wider hips." },
  { id: "tee-5450", file: "tee-5450", name: "Slate Teal Tee", kind: "tee", price: 649, suits: ["rectangle", "triangle"], why: "A muted colour with a relaxed cut adds easy shape." },
  { id: "tee-5443", file: "tee-5443", name: "Red Raglan Baseball Tee", kind: "tee", price: 799, suits: ["triangle", "rectangle"], why: "Contrast sleeves widen the shoulder line and balance your frame." },
  { id: "tee-5441", file: "tee-5441", name: "White Ringer Baby Tee", kind: "tee", price: 699, for: "women", suits: ["rectangle", "inverted-triangle", "oval"], why: "A fitted ringer tee is the clean Y2K basic that goes with everything." },
  { id: "tee-5453", file: "tee-5453", name: "Hot Pink Baby Tee", kind: "tee", price: 699, for: "women", suits: ["triangle", "rectangle"], why: "A bright fitted tee pulls the eye up and balances wider hips." },
  { id: "sweater-43", file: "hoodie-43", name: "Grey V-Neck Sweater", kind: "sweater", price: 1499, suits: ["inverted-triangle", "oval"], why: "The V-neck draws the eye down the centre and softens broad shoulders." },
  { id: "sweater-7", file: "hoodie-7", name: "Nordic Knit Pullover", kind: "sweater", price: 2299, suits: ["triangle", "rectangle"], why: "A pattern on the chest adds volume up top to balance your hips." },
  { id: "hoodie-16", file: "hoodie-16", name: "Sky Blue Pullover Hoodie", kind: "hoodie", price: 1599, suits: ["rectangle", "triangle"], why: "Relaxed volume up top adds shape and balance." },
  { id: "hoodie-24", file: "hoodie-24", name: "Scarlet Hoodie", kind: "hoodie", price: 1599, suits: ["triangle", "rectangle"], why: "A bold colour up top draws attention to your shoulders." },
  { id: "hoodie-45", file: "hoodie-45", name: "Mustard Hoodie", kind: "hoodie", price: 1699, suits: ["triangle", "rectangle"], why: "A warm, bright top balances a lower-heavy frame." },
  { id: "hoodie-19", file: "hoodie-19", name: "Midnight Black Hoodie", kind: "hoodie", price: 1599, suits: ["oval", "inverted-triangle", "rectangle"], why: "Solid black is streamlined and easy to wear." },
  { id: "hoodie-23", file: "hoodie-23", name: "Blush Pink Hoodie", kind: "hoodie", price: 1599, suits: ["triangle", "rectangle"], why: "A soft colour up top keeps the focus on your face and shoulders." },
  { id: "shirt-8069", file: "shirt-8069", shoulders: [0.18, 0.82, 0.1], name: "Indigo Denim Shirt", kind: "shirt", price: 1799, suits: ["rectangle", "inverted-triangle", "triangle"], why: "Structured but soft: a denim shirt sharpens any frame." },
  { id: "shirt-8117", file: "shirt-8117", name: "Black Slim Shirt", kind: "shirt", price: 1499, suits: ["oval", "inverted-triangle", "rectangle"], why: "A dark button-down creates a long, clean vertical line." },
  { id: "shirt-8083", file: "shirt-8083", name: "Emerald Party Shirt", kind: "shirt", price: 1699, for: "men", suits: ["rectangle", "triangle"], why: "A rich colour and a sharp collar add presence up top." },
  { id: "shirt-8079", file: "shirt-8079", name: "Red Gingham Half-Sleeve", kind: "shirt", price: 1299, for: "men", suits: ["rectangle", "triangle"], why: "Checks add visual width up top to balance your proportions." },
  { id: "shirt-8087", file: "shirt-8087", shoulders: [0.25, 0.75, 0.1], name: "Blue Stripe Half-Sleeve", kind: "shirt", price: 1299, for: "men", suits: ["oval", "rectangle"], why: "Vertical stripes lengthen and slim the torso." },
  { id: "jacket-8025", file: "jacket-8025", name: "Black Leather Biker", kind: "jacket", price: 4999, for: "men", suits: ["rectangle", "triangle"], why: "Structured shoulders and zips add shape where you want it." },
  { id: "jacket-8026", file: "jacket-8026", name: "Oxblood Leather Biker", kind: "jacket", price: 5499, for: "women", suits: ["rectangle", "triangle", "inverted-triangle"], why: "A cropped, structured biker defines the waist and balances the hips." },
  { id: "jacket-8032", file: "jacket-8032", shoulders: [0.2, 0.8, 0.14], name: "Cocoa Leather Jacket", kind: "jacket", price: 4799, for: "women", suits: ["rectangle", "triangle", "oval"], why: "A soft leather jacket with a high collar adds edge without bulk." },
  { id: "jacket-8033", file: "jacket-8033", shoulders: [0.2, 0.8, 0.17], name: "Cream Puffer Jacket", kind: "jacket", price: 4299, for: "women", suits: ["triangle", "rectangle"], why: "A cosy puffer adds volume up top to balance the hips." },
  { id: "jacket-8039", file: "jacket-8039", shoulders: [0.2, 0.8, 0.09], name: "Hot Pink Fleece Zip", kind: "jacket", price: 2199, for: "women", suits: ["triangle", "rectangle", "oval"], why: "A bright zip fleece pulls the eye up; worn open it lengthens." },
  { id: "jacket-8048", file: "jacket-8048", name: "Olive Field Jacket", kind: "jacket", price: 3499, for: "men", suits: ["oval", "rectangle", "triangle"], why: "Utility pockets and a straight cut add structure without bulk." },
  { id: "jacket-8031", file: "jacket-8031", name: "Red Puffer Jacket", kind: "jacket", price: 3999, suits: ["triangle", "rectangle"], why: "Volume up top balances a lower-heavy frame." },
  { id: "jacket-8030", file: "jacket-8030", name: "Sand Bomber Jacket", kind: "jacket", price: 2999, suits: ["inverted-triangle", "rectangle", "oval"], why: "A neutral, straight bomber keeps your shoulders in proportion." },
  { id: "shirt-8114", file: "shirt-8114", name: "Red Plaid Flannel", kind: "shirt", price: 1599, suits: ["rectangle", "triangle", "oval"], why: "Worn open over a tee, a flannel adds easy layers and shape." },
  { id: "shirt-8106", file: "shirt-8106", name: "Grey Plaid Overshirt", kind: "shirt", price: 1699, for: "men", suits: ["oval", "rectangle", "inverted-triangle"], why: "A muted overshirt layers over anything and keeps lines long." },
  { id: "jacket-8056", file: "jacket-8056", name: "Retro Track Jacket", kind: "jacket", price: 2499, suits: ["inverted-triangle", "rectangle", "triangle"], why: "Blokecore staple: the zip line and stripes add sporty structure." },
  { id: "jacket-8051", file: "jacket-8051", name: "Neon 90s Windbreaker", kind: "jacket", price: 2299, suits: ["triangle", "rectangle"], why: "A loud, roomy shell pulls the eye up and adds volume on top." },
  { id: "tee-5448", file: "tee-5448", name: "Heather Grey Tee", kind: "tee", price: 599, suits: ["rectangle", "oval", "inverted-triangle"], why: "A soft grey tee is the easiest base layer there is." },
  { id: "tee-8166", file: "tee-8166", name: "Cream Boxy Tee", kind: "tee", price: 649, suits: ["rectangle", "triangle", "inverted-triangle"], why: "A warm off-white tee looks cleaner than stark white under layers." },
  { id: "tee-8148", file: "tee-8148", name: "Kelly Green Tee", kind: "tee", price: 649, suits: ["triangle", "rectangle"], why: "A punchy green pulls the eye up and balances the hips." },
  { id: "polo-8158", file: "polo-8158", name: "Retro Tipped Polo", kind: "polo", price: 1299, for: "men", suits: ["rectangle", "triangle", "inverted-triangle"], why: "Tipped collar and cuffs: 70s tennis energy that sharpens the shoulders." },
  { id: "polo-8143", file: "polo-8143", name: "Black Knit Polo", kind: "polo", price: 1199, for: "men", suits: ["oval", "inverted-triangle", "rectangle"], why: "A black polo is smart, slimming and goes under anything." },
  { id: "polo-8155", file: "polo-8155", name: "Cream Fitted Polo", kind: "polo", price: 1199, for: "women", suits: ["rectangle", "inverted-triangle", "oval"], why: "A fitted cream polo is the old-money basic of the season." },
  { id: "polo-8154", file: "polo-8154", name: "Lime Tennis Polo", kind: "polo", price: 1199, for: "women", suits: ["triangle", "rectangle"], why: "A bright fitted polo draws the eye up: pure tennis-core." },
  { id: "sweater-28", file: "sweater-28", name: "Fair Isle Grandpa Cardigan", kind: "sweater", price: 2799, suits: ["rectangle", "oval", "triangle"], why: "An old-school zip cardigan worn open adds texture and a long line." },
  { id: "sweater-72", file: "sweater-72", name: "Oatmeal Fair Isle Knit", kind: "sweater", price: 2499, suits: ["triangle", "rectangle"], why: "A patterned yoke adds presence up top to balance the hips." },
  { id: "sweater-42", file: "sweater-42", name: "Grey Crewneck Sweatshirt", kind: "sweater", price: 1399, suits: ["rectangle", "oval", "inverted-triangle"], why: "The classic grey crew: relaxed, clean, layers under everything." },
  { id: "hoodie-17", file: "hoodie-17", name: "Slime Green Hoodie", kind: "hoodie", price: 1699, suits: ["triangle", "rectangle"], why: "A loud acid-green hoodie is instant Gen Z and lifts the eye up." },
  { id: "hoodie-32", file: "hoodie-32", name: "Purple Haze Hoodie", kind: "hoodie", price: 1699, suits: ["rectangle", "triangle", "oval"], why: "A rich purple hoodie is bold but still easy to wear." },
  { id: "jacket-lj17", file: "jacket-lj17", name: "Slime Cropped Moto", kind: "jacket", price: 4499, for: "women", suits: ["triangle", "rectangle", "inverted-triangle"], why: "A cropped acid-green biker defines the waist and turns heads." },
  { id: "jacket-lj35", file: "jacket-lj35", name: "Tan Café Racer", kind: "jacket", price: 5299, for: "men", suits: ["rectangle", "triangle", "inverted-triangle"], why: "A 70s café racer in tan leather adds shape without bulk." },
  { id: "jacket-lj21", file: "jacket-lj21", shoulders: [0.18, 0.82, 0.15], name: "Shearling Aviator", kind: "jacket", price: 6499, for: "men", suits: ["triangle", "rectangle"], why: "A shearling collar broadens the shoulders: very main character." },
  { id: "jacket-rc3", file: "jacket-rc3", shoulders: [0.2, 0.8, 0.17], name: "Fisherman Rain Jacket", kind: "jacket", price: 2999, suits: ["triangle", "rectangle", "oval"], why: "A yellow fisherman shell is peak gorpcore and pops on camera." },
  { id: "jacket-8055", file: "jacket-8055", shoulders: [0.18, 0.82, 0.2], name: "Colour-Block Puffer", kind: "jacket", price: 4299, suits: ["triangle", "rectangle"], why: "Colour-blocking adds volume and interest up top." },
  { id: "jacket-8047", file: "jacket-8047", shoulders: [0.21, 0.79, 0.12], name: "Grey Harrington", kind: "jacket", price: 3299, for: "men", suits: ["inverted-triangle", "rectangle", "oval"], why: "A 60s mod Harrington keeps a clean, straight shoulder line." },
  { id: "dress-6", file: "dress-6", shoulders: [0.14, 0.86, 0.06], name: "Red Polka Skater Dress", kind: "dress", price: 2299, for: "women", hemWidth: 1.8, hemAt: 1, suits: ["inverted-triangle", "rectangle"], why: "The flared skirt adds volume below to balance the shoulders." },
  { id: "dress-3", file: "dress-3", shoulders: [0.22, 0.78, 0.07], name: "Navy Heart Print Dress", kind: "dress", price: 2499, for: "women", hemWidth: 1.9, hemAt: 1.05, suits: ["inverted-triangle", "rectangle"], why: "A cinched waist and full skirt create an hourglass line." },
  { id: "dress-87", file: "dress-87", shoulders: [0.27, 0.73, 0.02], name: "Cobalt Lace Dress", kind: "dress", price: 2799, for: "women", fitWidth: 0.74, hemWidth: 1.6, hemAt: 0.95, suits: ["rectangle", "inverted-triangle"], why: "A defined waist adds curves to a straight frame." },
  { id: "dress-33", file: "dress-33", shoulders: [0.26, 0.74, 0.02], name: "Floral Sweetheart Dress", kind: "dress", price: 2999, for: "women", fitWidth: 0.74, hemWidth: 1.8, hemAt: 0.85, suits: ["triangle", "rectangle"], why: "A sweetheart neckline draws the eye up and balances the hips." },
  { id: "dress-49", file: "dress-49", shoulders: [0.4, 0.88, 0.02], name: "Black Slip Mini Dress", kind: "dress", price: 1999, for: "women", fitWidth: 0.72, hemWidth: 1.3, hemAt: 0.6, suits: ["rectangle", "oval", "inverted-triangle"], why: "A sleek black mini: one clean column of colour that lengthens." },
  { id: "dress-75", file: "dress-75", shoulders: [0.36, 0.64, 0.03], name: "Little Black Skater Dress", kind: "dress", price: 2199, for: "women", fitWidth: 0.7, hemWidth: 1.9, hemAt: 0.6, suits: ["inverted-triangle", "rectangle"], why: "A halter top and flared skirt balance broader shoulders." },
  { id: "dress-63", file: "dress-63", shoulders: [0.14, 0.86, 0.06], name: "Red Tee Dress", kind: "dress", price: 1899, for: "women", hemWidth: 1.5, hemAt: 0.75, suits: ["rectangle", "triangle", "oval"], why: "An easy cap-sleeve dress with a soft waist: day to night." },
  { id: "dress-80", file: "dress-80", shoulders: [0.2, 0.8, 0.05], name: "Tiger Print Mini", kind: "dress", price: 2299, for: "women", hemWidth: 1.25, hemAt: 0.55, suits: ["rectangle", "inverted-triangle", "triangle"], why: "Animal print is back: a fitted tiger mini is pure confidence." },
  { id: "dress-81", file: "dress-81", shoulders: [0.26, 0.62, 0.03], name: "Black Lace Skater Dress", kind: "dress", price: 2899, for: "women", fitWidth: 0.74, hemWidth: 1.8, hemAt: 0.95, suits: ["inverted-triangle", "rectangle"], why: "A lace bodice and full skirt balance broader shoulders." },
  { id: "dress-85", file: "dress-85", shoulders: [0.24, 0.76, 0.03], name: "Sunshine Pleated Dress", kind: "dress", price: 2499, for: "women", fitWidth: 0.85, hemWidth: 1.5, hemAt: 0.8, suits: ["triangle", "rectangle", "oval"], why: "Soft pleats skim the body; the bright yellow lifts everything." },
];

export const catalog: Garment[] = items.map(({ file, shoulders, ...rest }) => ({
  ...rest,
  image: `/archit/clothes/${file}.webp`,
  shoulders: shoulders ?? DEFAULT_SHOULDERS[rest.kind],
}));

/** Is a piece meant for this shopper? Unisex pieces show for everyone. */
export const matchesStyle = (pieceFor: "men" | "women" | undefined, style: Style) =>
  style === "all" || !pieceFor || pieceFor === style;

export const IMAGE_CREDIT = "Clothing images: pngimg.com (CC BY-NC 4.0)";
