// SHARED FILE — sample data both sides can use. Add items freely; don't remove ones
// the other person might be using.
import type { Design } from "./types";

export const designs: Design[] = [
  {
    id: "d1",
    name: "Indigo Block-Print Shirt",
    category: "top",
    description: "Hand block-printed cotton shirt, relaxed fit.",
    price: 1499,
    color: "#3b4a8f",
    emoji: "👕",
  },
  {
    id: "d2",
    name: "Oversized Denim Jacket",
    category: "outerwear",
    description: "Washed denim with dropped shoulders.",
    price: 2999,
    color: "#5b7db1",
    emoji: "🧥",
  },
  {
    id: "d3",
    name: "Linen Wide-Leg Trousers",
    category: "bottom",
    description: "Breathable linen, high waist, summer-ready.",
    price: 1899,
    color: "#c8b79a",
    emoji: "👖",
  },
  {
    id: "d4",
    name: "Kurta Slip Dress",
    category: "dress",
    description: "Kurta-inspired slip dress in rust silk blend.",
    price: 2499,
    color: "#b5532f",
    emoji: "👗",
  },
  {
    id: "d5",
    name: "Chunky Retro Sneakers",
    category: "footwear",
    description: "Cream and green chunky sole sneakers.",
    price: 3499,
    color: "#5e8c61",
    emoji: "👟",
  },
  {
    id: "d6",
    name: "Upcycled Tote Bag",
    category: "accessory",
    description: "Made from leftover fabric scraps.",
    price: 699,
    color: "#8a6d9e",
    emoji: "👜",
  },
];
