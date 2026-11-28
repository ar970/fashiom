// SHARED FILE — agree with the other person before changing these shapes.
// Add new fields as optional (`field?: type`) so you don't break their code.

export type Category = "top" | "bottom" | "dress" | "outerwear" | "footwear" | "accessory";

export type Size = "XS" | "S" | "M" | "L" | "XL";

export interface Design {
  id: string;
  name: string;
  category: Category;
  description: string;
  price: number; // in INR
  color: string; // hex color used for the card background / swatch
  emoji: string; // placeholder visual until we have real images
  imageUrl?: string;
}

export interface Vote {
  designId: string;
  liked: boolean;
  size?: Size;
  createdAt: number; // Date.now()
}
