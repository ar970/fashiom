// Places real garment photos on the body, anchored to the shoulders.
// All points passed in here are in SCREEN space (already mirrored).
import type { Garment } from "../data/catalog";
import { LM, dist, mid, type Point } from "./pose";

// ---- Fit tuning (tweak if clothes look too big/small or sit too high/low) ----
/** Garment shoulder-seam width relative to the distance between shoulder landmarks. */
const WIDTH_FACTOR = 1.22;
/** Moves the garment up (negative) or down (positive), in shoulder-widths. */
const VERTICAL_OFFSET = -0.04;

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

export function drawGarment(ctx: CanvasRenderingContext2D, p: Point[], g: Garment): boolean {
  const img = garmentImage(g);
  if (!img) return false;

  const a = p[LM.leftShoulder], b = p[LM.rightShoulder];
  const [sL, sR] = a.x < b.x ? [a, b] : [b, a];
  const S = dist(sL, sR);
  if (S < 20) return false;

  const center = mid(sL, sR);
  const angle = Math.atan2(sR.y - sL.y, sR.x - sL.x);
  const [lx, rx, sy] = g.shoulders;
  const seamPx = (rx - lx) * img.naturalWidth;
  const scale = (S * WIDTH_FACTOR) / seamPx;
  const anchorX = ((lx + rx) / 2) * img.naturalWidth;
  const anchorY = sy * img.naturalHeight;

  ctx.save();
  ctx.translate(center.x, center.y + VERTICAL_OFFSET * S);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18 / scale;
  ctx.drawImage(img, -anchorX, -anchorY);
  ctx.restore();
  return true;
}

const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [24, 26], [26, 28], [28, 30],
];

export function drawSkeleton(ctx: CanvasRenderingContext2D, p: Point[], color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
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
    ctx.arc(p[i].x, p[i].y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
