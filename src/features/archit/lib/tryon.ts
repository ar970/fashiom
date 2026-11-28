// Live try-on renderer: warps a garment photo onto the body.
// - torso stretches between shoulders and hips
// - sleeves rotate to follow the arms
// - everything is cut to the person's silhouette (segmentation mask)
// - real lighting / folds from the camera show through the fabric
// - the face is drawn back on top so collars and hoods sit behind it
import type { MPMask } from "@mediapipe/tasks-vision";
import type { Garment } from "../data/catalog";
import fitData from "../data/fit.json";
import { LM, dist, mid, type Point } from "./pose";

// ---- Fit tuning ----
/** Garment shoulder-seam width relative to the distance between shoulder landmarks. */
const WIDTH_FACTOR = 1.08;
/** How far above the shoulder joints the seams sit, in shoulder widths. */
const SHOULDER_LIFT = 0.06;
/** Real hip width relative to the hip landmarks, plus a little ease. */
const HIP_FACTOR = 1.4;
/** Strength of the camera's light and folds showing through the fabric (0..1). */
const SHADING = 0.32;
/** How far clothes may extend past the body outline, in shoulder widths. */
const MASK_GROW = 0.04;

type V = { x: number; y: number };
type Geo = {
  hem: [number, number, number];
  l: [number, number] | null;
  r: [number, number] | null;
  /** Dresses: narrowest row of the bodice [x0, x1, y] and widest row of the skirt [x0, x1, y]. */
  waist?: [number, number, number];
  hemrow?: [number, number, number];
};
const GEO = fitData as unknown as Record<string, Geo>;

function sampleMax(a: ArrayLike<number>) {
  let m = 0;
  for (let i = 0; i < a.length; i += 61) if (a[i] > m) m = a[i];
  return m;
}

const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: V, k: number): V => ({ x: a.x * k, y: a.y * k });
const len = (a: V) => Math.hypot(a.x, a.y);
const norm = (a: V): V => mul(a, 1 / (len(a) || 1));
const ang = (a: V) => Math.atan2(a.y, a.x);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function drawMirrored(ctx: CanvasRenderingContext2D, src: CanvasImageSource, w: number, h: number) {
  ctx.save();
  ctx.setTransform(-1, 0, 0, 1, w, 0);
  ctx.drawImage(src, 0, 0, w, h);
  ctx.restore();
}

/**
 * Draws the source triangle (s0,s1,s2) of img onto the destination triangle (d0,d1,d2).
 * `clip` (optional) clips to a larger polygon instead, so a following triangle drawn on
 * top leaves no see-through hairline along the shared edge.
 */
function drawTriangle(ctx: CanvasRenderingContext2D, img: CanvasImageSource, s: V[], d: V[], clip?: V[]) {
  const [s0, s1, s2] = s, [d0, d1, d2] = d;
  const den = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
  if (Math.abs(den) < 1e-6) return;
  const a = ((d1.x - d0.x) * (s2.y - s0.y) - (d2.x - d0.x) * (s1.y - s0.y)) / den;
  const b = ((d1.y - d0.y) * (s2.y - s0.y) - (d2.y - d0.y) * (s1.y - s0.y)) / den;
  const c = ((d2.x - d0.x) * (s1.x - s0.x) - (d1.x - d0.x) * (s2.x - s0.x)) / den;
  const dd = ((d2.y - d0.y) * (s1.x - s0.x) - (d1.y - d0.y) * (s2.x - s0.x)) / den;
  const e = d0.x - a * s0.x - c * s0.y;
  const f = d0.y - b * s0.x - dd * s0.y;
  // Grow the clip slightly (away from the centre) so neighbouring pieces overlap.
  const cx = (d0.x + d1.x + d2.x) / 3, cy = (d0.y + d1.y + d2.y) / 3;
  const grow = (p: V) => {
    const dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / l) * 3, y: p.y + (dy / l) * 3 };
  };
  const poly = clip ?? [grow(d0), grow(d1), grow(d2)];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, dd, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function canvas(): HTMLCanvasElement {
  return document.createElement("canvas");
}

export class TryOnRenderer {
  private layer = canvas();
  private shade = canvas();
  private rawMask = canvas();
  private mask = canvas();
  private maskImage: ImageData | null = null;
  private hasMask = false;
  private emptyMasks = 0;

  /** True when this machine keeps returning blank body masks (switch tracking to CPU). */
  get maskFailing() {
    return this.emptyMasks > 20;
  }

  /**
   * Receives the segmentation mask for the latest frame. Reads it as 8-bit first,
   * then as float; blank masks are skipped so the clothes still show unclipped.
   */
  setMask(m: MPMask) {
    const w = m.width, h = m.height;
    let values: Uint8Array | Float32Array | null = null;
    let scale = 1;
    try {
      values = m.getAsUint8Array();
    } catch {
      values = null;
    }
    let max = values ? sampleMax(values) : 0;
    if (values && max > 0 && max <= 1) scale = 255;
    if (!values || max === 0) {
      try {
        values = m.getAsFloat32Array();
        max = sampleMax(values);
        scale = 255;
      } catch {
        values = null;
      }
    }
    if (!values || max === 0) {
      this.emptyMasks++;
      this.hasMask = false;
      return;
    }
    this.emptyMasks = 0;
    if (this.rawMask.width !== w || this.rawMask.height !== h) {
      this.rawMask.width = w;
      this.rawMask.height = h;
      this.mask.width = w;
      this.mask.height = h;
      this.maskImage = new ImageData(w, h);
      this.maskImage.data.fill(255);
    }
    const data = this.maskImage!.data;
    for (let i = 0, j = 3; i < values.length; i++, j += 4) data[j] = values[i] * scale;
    this.rawMask.getContext("2d")!.putImageData(this.maskImage!, 0, 0);
    this.hasMask = true;
  }

  clearMask() {
    this.hasMask = false;
  }

  resetMaskStats() {
    this.emptyMasks = 0;
  }

  /** Is screen point (x, y) inside the body outline? */
  private inBody(x: number, y: number, frameW: number, frameH: number): boolean {
    const img = this.maskImage;
    if (!img) return false;
    const mx = Math.round((x * img.width) / frameW), my = Math.round((y * img.height) / frameH);
    if (mx < 0 || my < 0 || mx >= img.width || my >= img.height) return false;
    return img.data[(my * img.width + mx) * 4 + 3] > 127;
  }

  /** Width (screen px) of the body outline along row y, scanning out from x but never past lo/hi. */
  private span(x: number, y: number, lo: number, hi: number, frameW: number, frameH: number): number {
    if (!this.hasMask || !this.inBody(x, y, frameW, frameH)) return 0;
    const step = Math.max(1, frameW / (this.maskImage?.width || frameW));
    let l = x, r = x;
    while (l - step > lo && this.inBody(l - step, y, frameW, frameH)) l -= step;
    while (r + step < hi && this.inBody(r + step, y, frameW, frameH)) r += step;
    return r - l;
  }

  /** Distance (screen px) from (x, y) straight up to the top edge of the body outline. */
  private rise(x: number, y: number, maxUp: number, frameW: number, frameH: number): number {
    if (!this.hasMask || !this.inBody(x, y, frameW, frameH)) return 0;
    const step = Math.max(1, frameH / (this.maskImage?.height || frameH));
    let d = 0;
    while (d + step < maxUp && this.inBody(x, y - d - step, frameW, frameH)) d += step;
    return d;
  }

  private size(w: number, h: number) {
    for (const c of [this.layer, this.shade]) {
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
    }
  }

  /**
   * Draws the garment onto `out`, which must already contain the mirrored camera frame.
   * `p` are landmarks in screen pixels. Returns false if it could not draw.
   */
  render(out: CanvasRenderingContext2D, video: HTMLVideoElement, w: number, h: number, p: Point[], g: Garment, img: HTMLImageElement, fit = 1): boolean {
    const geo = GEO[g.id];
    if (!geo) return false;
    this.size(w, h);

    const A = p[LM.leftShoulder], B = p[LM.rightShoulder];
    const leftIsA = A.x < B.x;
    const pick = (a: number, b: number) => (leftIsA ? [p[a], p[b]] : [p[b], p[a]]);
    const [shL, shR] = pick(LM.leftShoulder, LM.rightShoulder);
    const [elL, elR] = pick(LM.leftElbow, LM.rightElbow);
    const [wrL, wrR] = pick(LM.leftWrist, LM.rightWrist);
    const [hpL, hpR] = pick(LM.leftHip, LM.rightHip);

    const S = dist(shL, shR);
    if (S < 25) return false;

    const W = img.naturalWidth, H = img.naturalHeight;
    const [lx, rx, sy] = g.shoulders;
    const sL: V = { x: lx * W, y: sy * H }, sR: V = { x: rx * W, y: sy * H };
    const sMid: V = { x: (sL.x + sR.x) / 2, y: sy * H };
    const noSleeves = !geo.l && !geo.r;
    const [hl, hr, hy] = noSleeves ? [0, 1, 1] : geo.hem;
    const hL: V = { x: hl * W, y: hy * H }, hR: V = { x: hr * W, y: hy * H };

    // Screen-space frame of the body.
    const u = norm(sub(shR, shL)); // along the shoulders, left -> right on screen
    const n: V = { x: -u.y, y: u.x }; // perpendicular, pointing down the body
    const theta = ang(u);
    const hipsOk = hpL.visibility > 0.5 && hpR.visibility > 0.5;
    const torsoLen = hipsOk ? dist(mid(shL, shR), mid(hpL, hpR)) : S * 1.4;
    const isDress = g.kind === "dress";

    // Measure the person's real outline (torso only, arms excluded) so a top covers
    // their own clothes edge to edge; the outline clip then gives it their exact shape.
    let chestSpan = 0, hipSpan = 0;
    let lift = SHOULDER_LIFT * S * WIDTH_FACTOR;
    if (!isDress && this.hasMask) {
      // x of an arm (shoulder -> elbow -> wrist) at screen row y, if the arm crosses it.
      const armX = (sh: Point, el: Point, wr: Point, y: number): number | null => {
        const seg = (a: Point, b: Point) => (a.visibility > 0.5 && b.visibility > 0.5 && (y - a.y) * (y - b.y) <= 0 && a.y !== b.y ? a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y) : null);
        return seg(sh, el) ?? seg(el, wr);
      };
      const rowSpan = (c: V) => {
        const al = armX(shL, elL, wrL, c.y), ar = armX(shR, elR, wrR, c.y);
        const lo = al !== null ? al + S * 0.12 : c.x - S;
        const hi = ar !== null ? ar - S * 0.12 : c.x + S;
        return this.span(c.x, c.y, Math.max(lo, c.x - S), Math.min(hi, c.x + S), w, h);
      };
      chestSpan = rowSpan(add(mid(shL, shR), mul(n, torsoLen * 0.3)));
      if (hipsOk) hipSpan = rowSpan(add(mid(hpL, hpR), mul(n, -torsoLen * 0.05)));
      // Top of the shoulders: scan up from points a little inside each shoulder joint.
      const pL = add(shL, mul(u, S * 0.2)), pR = add(shR, mul(u, -S * 0.2));
      const up = Math.min(this.rise(pL.x, pL.y, S * 0.35, w, h), this.rise(pR.x, pR.y, S * 0.35, w, h));
      if (up > 0) lift = clamp(up * 0.9, S * 0.03, S * 0.22);
    }

    // When someone stands at an angle their shoulders look narrow: never size the
    // garment smaller than the torso suggests (the body outline trims any excess).
    const bodyW = chestSpan > S * 0.6 ? Math.min(chestSpan * 1.06, S * 1.45) : 0;
    const seamW = Math.max(S * WIDTH_FACTOR, torsoLen * 0.66, bodyW) * fit * (g.fitWidth ?? 1);
    const k = seamW / (sR.x - sL.x);
    const C = add(mid(shL, shR), mul(n, -(isDress ? SHOULDER_LIFT * seamW : lift)));
    const TL = add(C, mul(u, -seamW / 2));
    const TR = add(C, mul(u, seamW / 2));

    const down = hipsOk ? norm(sub(mid(hpL, hpR), C)) : n;
    const right: V = { x: -down.y, y: down.x };
    const rightDir = right.x * u.x + right.y * u.y < 0 ? mul(right, -1) : right;
    const naturalHemW = (hR.x - hL.x) * k;
    let hemW = naturalHemW;
    if (hipsOk) {
      const hipBody = hipSpan > S * 0.5 ? Math.min(hipSpan * 1.05, S * 1.5) : 0;
      const hipFit = Math.max(dist(hpL, hpR) * HIP_FACTOR, hipBody) * fit;
      hemW = Math.min(naturalHemW * 1.35, Math.max(naturalHemW * 0.85, hipFit));
    }
    const hemScale = hemW / naturalHemW;
    // Tops should at least reach just past the hips; long items keep their length.
    const naturalLen = (hL.y - sy * H) * k;
    // Tops always end just below the hips (oversized: a little longer); dresses keep their length.
    const lengthPx = isDress ? Math.min(Math.max(naturalLen, torsoLen), torsoLen * 3) : torsoLen * (fit > 1 ? 1.22 : 1.14);
    const hemOffset = ((hL.x + hR.x) / 2 - sMid.x) * k * hemScale;
    const hemC = add(add(C, mul(down, lengthPx)), mul(rightDir, hemOffset));
    const BL = add(hemC, mul(rightDir, -hemW / 2));
    const BR = add(hemC, mul(rightDir, hemW / 2));

    const L = this.layer.getContext("2d")!;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = "source-over";
    L.globalAlpha = 1;
    L.filter = "none";
    L.clearRect(0, 0, w, h);

    // 1. Sleeves (behind the torso), rotated to follow each arm.
    const upperArm = (dist(shL, elL) + dist(shR, elR)) / 2;
    const sleeve = (cuff: [number, number] | null, seamSrc: V, seamDst: V, sh: Point, el: Point, wr: Point, side: -1 | 1) => {
      if (!cuff) return;
      const rest = sub({ x: cuff[0] * W, y: cuff[1] * H }, seamSrc);
      let target: V | null = null;
      let ks = k;
      if (el.visibility > 0.5) {
        const short = len(rest) * k < upperArm * 0.6;
        const end = !short && wr.visibility > 0.5 ? wr : el;
        target = sub(end, sh);
        // Long sleeves end at the wrist instead of hanging past the hand.
        if (!short && wr.visibility > 0.5) ks = Math.min(k, (dist(sh, wr) * 1.02) / len(rest));
      }
      const phi = target ? ang(target) - ang(rest) : theta;
      L.save();
      L.translate(seamDst.x, seamDst.y);
      L.rotate(phi);
      L.scale(ks, ks);
      L.translate(-seamSrc.x, -seamSrc.y);
      // Source region outside the torso on this side.
      L.beginPath();
      const top = sy * H * 0.55;
      if (side < 0) {
        L.moveTo(0, top);
        L.lineTo(sL.x + 0.03 * W, top);
        L.lineTo(sL.x + 0.03 * W, sL.y);
        L.lineTo(hL.x, hL.y);
        L.lineTo(hL.x, H);
        L.lineTo(0, H);
      } else {
        L.moveTo(W, top);
        L.lineTo(sR.x - 0.03 * W, top);
        L.lineTo(sR.x - 0.03 * W, sR.y);
        L.lineTo(hR.x, hR.y);
        L.lineTo(hR.x, H);
        L.lineTo(W, H);
      }
      L.closePath();
      L.clip();
      L.drawImage(img, 0, 0);
      L.restore();
    };
    sleeve(geo.l, sL, TL, shL, elL, wrL, -1);
    sleeve(geo.r, sR, TR, shR, elR, wrR, 1);

    // 2. Collar / hood above the shoulder line: rigid, follows shoulder tilt.
    L.save();
    L.translate(C.x, C.y);
    L.rotate(theta);
    L.scale(k, k);
    L.translate(-sMid.x, -sMid.y);
    L.drawImage(img, 0, 0, W, sy * H + 1, 0, 0, W, sy * H + 1);
    L.restore();

    // 3. Body of the garment.
    if (g.kind === "dress" && geo.waist && geo.hemrow) {
      // Dresses: three rows (shoulders, waist, hem) so the waist sits on the body's
      // waist and the skirt flares from there, ending between the hips and knees.
      const [wx0, wx1, wy] = geo.waist;
      const [qx0, qx1] = geo.hemrow;
      const kneesOk = p[LM.leftKnee].visibility > 0.5 && p[LM.rightKnee].visibility > 0.5;
      const hipMid = hipsOk ? mid(hpL, hpR) : add(C, mul(down, torsoLen));
      const kneeMid = kneesOk ? mid(p[LM.leftKnee], p[LM.rightKnee]) : add(hipMid, mul(down, torsoLen * 0.95));
      const hemPt = add(hipMid, mul(sub(kneeMid, hipMid), g.hemAt ?? 1));
      const waistPt = add(C, mul(down, torsoLen * 0.6));
      const hipW = hipsOk ? dist(hpL, hpR) * HIP_FACTOR : S * 0.95;
      const waistSrcW = (wx1 - wx0) * W;
      const kWaist = clamp((S * 0.92 * fit) / waistSrcW, k * 0.6, k * 1.15);
      const skirtSrcW = (qx1 - qx0) * W;
      const skirtW = clamp(skirtSrcW * kWaist, hipW * 1.05 * fit, S * (g.hemWidth ?? 1.8) * fit);
      const kHem = skirtW / skirtSrcW;
      // Each row is centred on its own middle in the photo (some photos are off-centre).
      const row = (ySrc: number, centre: V, cSrc: number, kk: number, dir: V) => ({
        l: { s: { x: 0, y: ySrc }, d: add(centre, mul(dir, -cSrc * kk)) },
        r: { s: { x: W, y: ySrc }, d: add(centre, mul(dir, (W - cSrc) * kk)) },
      });
      type Row = ReturnType<typeof row>;
      const band = (a: Row, b: Row) => {
        drawTriangle(L, img, [a.l.s, a.r.s, b.r.s], [a.l.d, a.r.d, b.r.d], [a.l.d, a.r.d, b.r.d, b.l.d]);
        drawTriangle(L, img, [a.l.s, b.r.s, b.l.s], [a.l.d, b.r.d, b.l.d]);
      };
      const top = row(sy * H, C, sMid.x, k, u);
      const waist = row(wy * H, waistPt, ((wx0 + wx1) / 2) * W, kWaist, rightDir);
      const bottom = row(H, hemPt, ((qx0 + qx1) / 2) * W, kHem, rightDir);
      band(top, waist);
      band(waist, bottom);
    } else {
      // Tops: torso stretched between shoulders and hem (two textured triangles).
      drawTriangle(L, img, [sL, sR, hR], [TL, TR, BR], [TL, TR, BR, BL]);
      drawTriangle(L, img, [sL, hR, hL], [TL, BR, BL]);
    }
    // Anything hanging below the hem line follows the hem.
    if (g.kind !== "dress" && hy < 0.999) {
      const tail = mul(down, (H - hy * H) * k * (lengthPx / naturalLen));
      drawTriangle(L, img, [hL, hR, { x: hR.x, y: H }], [BL, BR, add(BR, tail)], [BL, BR, add(BR, tail), add(BL, tail)]);
      drawTriangle(L, img, [hL, { x: hR.x, y: H }, { x: hL.x, y: H }], [BL, add(BR, tail), add(BL, tail)]);
    }

    // 4. Real lighting: the camera's light and folds show through the fabric.
    const Sh = this.shade.getContext("2d")!;
    Sh.globalCompositeOperation = "source-over";
    Sh.clearRect(0, 0, w, h);
    Sh.filter = "grayscale(1) blur(10px) contrast(1.2) brightness(1.1)";
    drawMirrored(Sh, video, w, h);
    Sh.filter = "none";
    Sh.globalCompositeOperation = "destination-in";
    Sh.drawImage(this.layer, 0, 0);
    L.globalCompositeOperation = "soft-light";
    L.globalAlpha = SHADING;
    L.drawImage(this.shade, 0, 0);
    L.globalAlpha = 1;

    // 5. Cut to the person's silhouette (grown a little so clothes can be looser).
    if (this.hasMask) {
      const mw = this.mask.width, mh = this.mask.height;
      const M = this.mask.getContext("2d")!;
      M.globalCompositeOperation = "source-over";
      M.clearRect(0, 0, mw, mh);
      const r = Math.max(1, MASK_GROW * S * (mw / w));
      M.filter = `blur(${Math.max(0.6, r * 0.18)}px)`;
      for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
        M.drawImage(this.rawMask, dx, dy);
      }
      M.filter = "none";
      if (g.kind === "dress" && hipsOk) {
        // Let skirts flare out below the hips.
        const hipY = (Math.min(hpL.y, hpR.y) * mh) / h;
        M.fillStyle = "#fff";
        M.fillRect(0, hipY, mw, mh - hipY);
      }
      L.globalCompositeOperation = "destination-in";
      L.drawImage(this.mask, 0, 0, w, h);
      L.globalCompositeOperation = "source-over";
    }

    // 6. Keep the face in front: erase the head area from the clothes layer.
    this.eraseHead(L, p);
    out.drawImage(this.layer, 0, 0);
    return true;
  }

  private eraseHead(L: CanvasRenderingContext2D, p: Point[]) {
    const nose = p[LM.nose];
    if (nose.visibility < 0.3) return;
    const shMid = mid(p[LM.leftShoulder], p[LM.rightShoulder]);
    // Head size from the nose-to-shoulders distance (always tracked), so this works
    // even when the mouth or ears are hidden or the head is turned.
    const toSh = sub(shMid, nose);
    const d = len(toSh);
    const down = norm(toSh);
    const chin = add(nose, mul(down, 0.4 * d));
    const top = add(nose, mul(down, -0.75 * d));
    const center = mul(add(chin, top), 0.5);
    const ry = len(sub(chin, top)) / 2;
    const earsOk = p[7].visibility > 0.3 && p[8].visibility > 0.3;
    const rx = Math.max(earsOk ? dist(p[7], p[8]) * 0.6 : 0, 0.42 * d);
    L.save();
    L.globalCompositeOperation = "destination-out";
    L.translate(center.x, center.y);
    L.rotate(ang(down) - Math.PI / 2);
    L.scale(rx, ry);
    const grad = L.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.85, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    L.fillStyle = grad;
    L.beginPath();
    L.arc(0, 0, 1, 0, Math.PI * 2);
    L.fill();
    L.restore();
    // Neck: collars should wrap around it, not cover it.
    const neck = add(nose, mul(down, 0.55 * d));
    L.save();
    L.globalCompositeOperation = "destination-out";
    L.translate(neck.x, neck.y);
    L.rotate(ang(down) - Math.PI / 2);
    L.scale(0.2 * d, 0.2 * d);
    const g2 = L.createRadialGradient(0, 0, 0, 0, 0, 1);
    g2.addColorStop(0, "rgba(0,0,0,1)");
    g2.addColorStop(0.6, "rgba(0,0,0,0.9)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    L.fillStyle = g2;
    L.beginPath();
    L.arc(0, 0, 1, 0, Math.PI * 2);
    L.fill();
    L.restore();
  }
}
