// Garment image loading + skeleton drawing for the scan step.
import type { Garment } from "../data/catalog";
import { LM, type Point } from "./pose";

const cache = new Map<string, HTMLImageElement>();

/** Returns the loaded image, starting the download on first call. */
export function garmentImage(g: Garment): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  let img = cache.get(g.image);
  if (!img) {
    img = new Image();
    img.src = g.image;
    cache.set(g.image, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

export function preloadGarments(list: Garment[]) {
  list.forEach((g) => garmentImage(g));
}

/** True if both shoulders are clearly visible. */
export function upperBodyVisible(p: Point[]): boolean {
  return [LM.leftShoulder, LM.rightShoulder].every((i) => p[i] && p[i].visibility > 0.5);
}

const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [24, 26], [26, 28], [28, 30],
];

export function drawSkeleton(ctx: CanvasRenderingContext2D, p: Point[], color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  for (const [a, b] of BONES) {
    if (p[a].visibility < 0.4 || p[b].visibility < 0.4) continue;
    ctx.beginPath();
    ctx.moveTo(p[a].x, p[a].y);
    ctx.lineTo(p[b].x, p[b].y);
    ctx.stroke();
  }
  for (const i of [0, ...BONES.flat()]) {
    if (p[i].visibility < 0.4) continue;
    ctx.beginPath();
    ctx.arc(p[i].x, p[i].y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
