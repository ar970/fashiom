// Draws garments onto a canvas, anchored to pose landmarks (shoulders, hips, arms).
import type { Garment, GarmentType } from "../data/catalog";
import { LM, dist, mid, type Point } from "./pose";

type V = { x: number; y: number };

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

const SHAPES: Record<
  GarmentType,
  { shoulder: number; hemY: number; hemHalf: number; neckDepth: number; sleeve: "short" | "long" | "none" }
> = {
  tee: { shoulder: 0.58, hemY: 1.12, hemHalf: 0.5, neckDepth: 0.1, sleeve: "short" },
  vtee: { shoulder: 0.58, hemY: 1.12, hemHalf: 0.5, neckDepth: 0.38, sleeve: "short" },
  shirt: { shoulder: 0.58, hemY: 1.18, hemHalf: 0.5, neckDepth: 0.12, sleeve: "long" },
  jacket: { shoulder: 0.62, hemY: 1.22, hemHalf: 0.56, neckDepth: 0.12, sleeve: "long" },
  hoodie: { shoulder: 0.62, hemY: 1.15, hemHalf: 0.56, neckDepth: 0.1, sleeve: "long" },
  kurta: { shoulder: 0.58, hemY: 1.8, hemHalf: 0.58, neckDepth: 0.08, sleeve: "long" },
  dress: { shoulder: 0.4, hemY: 2.15, hemHalf: 0.95, neckDepth: 0.22, sleeve: "none" },
};

/** Returns true if the upper body is visible enough to dress. */
export function upperBodyVisible(p: Point[]): boolean {
  return [LM.leftShoulder, LM.rightShoulder, LM.leftHip, LM.rightHip].every((i) => p[i] && p[i].visibility > 0.5);
}

export function drawGarment(ctx: CanvasRenderingContext2D, p: Point[], g: Garment) {
  // Work out which landmarks are on the image-left vs image-right.
  const swap = p[LM.leftShoulder].x > p[LM.rightShoulder].x;
  const side = (l: number, r: number) => (swap ? [p[r], p[l]] : [p[l], p[r]]);
  const [sL, sR] = side(LM.leftShoulder, LM.rightShoulder);
  const [eL, eR] = side(LM.leftElbow, LM.rightElbow);
  const [wL, wR] = side(LM.leftWrist, LM.rightWrist);
  const [hL, hR] = side(LM.leftHip, LM.rightHip);

  const S = dist(sL, sR);
  const midS = mid(sL, sR);
  const midH = mid(hL, hR);
  const T = dist(midS, midH);
  if (S < 10 || T < 10) return;

  const u = { x: (sR.x - sL.x) / S, y: (sR.y - sL.y) / S };
  const d = { x: (midH.x - midS.x) / T, y: (midH.y - midS.y) / T };
  const P = (x: number, y: number): V => ({
    x: midS.x + u.x * x * S + d.x * y * T,
    y: midS.y + u.y * x * S + d.y * y * T,
  });

  const spec = SHAPES[g.type];
  const hipHalf = (dist(hL, hR) / S) * 0.5 * 1.45 + 0.05;
  const hemHalf = Math.max(spec.hemHalf, hipHalf);
  const dark = shade(g.color, -0.3);

  ctx.save();
  ctx.globalAlpha = 0.94;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Hood sits behind the torso.
  if (g.type === "hoodie") {
    const c = P(0, -0.06);
    ctx.fillStyle = shade(g.color, -0.2);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 0.34 * S, 0.14 * T, Math.atan2(u.y, u.x), 0, Math.PI * 2);
    ctx.fill();
  }

  // Sleeves follow the arms.
  if (spec.sleeve !== "none") {
    const sleeve = (shoulder: Point, elbow: Point, wrist: Point, sx: number) => {
      const start = P(sx * (spec.shoulder - 0.08), 0.08);
      ctx.strokeStyle = shade(g.color, -0.12);
      ctx.lineWidth = 0.34 * S;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      if (spec.sleeve === "short" || elbow.visibility < 0.4) {
        const t = spec.sleeve === "short" ? 0.55 : 1;
        ctx.lineTo(shoulder.x + (elbow.x - shoulder.x) * t, shoulder.y + (elbow.y - shoulder.y) * t);
        ctx.stroke();
      } else {
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();
        if (wrist.visibility > 0.4) {
          ctx.lineWidth = 0.27 * S;
          ctx.beginPath();
          ctx.moveTo(elbow.x, elbow.y);
          ctx.lineTo(wrist.x + (elbow.x - wrist.x) * 0.12, wrist.y + (elbow.y - wrist.y) * 0.12);
          ctx.stroke();
        }
      }
    };
    sleeve(sL, eL, wL, -1);
    sleeve(sR, eR, wR, 1);
  }

  // Torso outline.
  const pts: V[] = [];
  const neckHalf = g.type === "dress" ? 0.22 : 0.2;
  pts.push(P(-neckHalf, -0.02), P(-spec.shoulder, 0.03), P(-spec.shoulder + 0.07, 0.34));
  if (g.type === "dress") pts.push(P(-0.4, 0.82));
  pts.push(P(-hemHalf, spec.hemY), P(hemHalf, spec.hemY));
  if (g.type === "dress") pts.push(P(0.4, 0.82));
  pts.push(P(spec.shoulder - 0.07, 0.34), P(spec.shoulder, 0.03), P(neckHalf, -0.02));

  const torso = new Path2D();
  torso.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach((v) => torso.lineTo(v.x, v.y));
  const neckCtrl = P(0, spec.neckDepth * 1.6);
  torso.quadraticCurveTo(neckCtrl.x, neckCtrl.y, pts[0].x, pts[0].y);
  torso.closePath();

  const gl = P(-0.65, 0.5), gr = P(0.65, 0.5);
  const grad = ctx.createLinearGradient(gl.x, gl.y, gr.x, gr.y);
  grad.addColorStop(0, shade(g.color, -0.28));
  grad.addColorStop(0.3, g.color);
  grad.addColorStop(0.5, shade(g.color, 0.08));
  grad.addColorStop(0.7, g.color);
  grad.addColorStop(1, shade(g.color, -0.28));
  ctx.fillStyle = grad;
  ctx.fill(torso);

  const line = (a: V, b: V, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const dot = (v: V, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const poly = (vs: V[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(vs[0].x, vs[0].y);
    vs.slice(1).forEach((v) => ctx.lineTo(v.x, v.y));
    ctx.closePath();
    ctx.fill();
  };

  // Stripes.
  if (g.stripes) {
    ctx.save();
    ctx.clip(torso);
    for (let y = 0.12; y < spec.hemY; y += 0.13) line(P(-1, y), P(1, y), g.stripes, 0.05 * T);
    ctx.restore();
  }

  // Neckline trim.
  const neckTrim = new Path2D();
  neckTrim.moveTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  neckTrim.quadraticCurveTo(neckCtrl.x, neckCtrl.y, pts[0].x, pts[0].y);
  ctx.strokeStyle = g.accent;
  ctx.lineWidth = 0.035 * S;
  ctx.stroke(neckTrim);

  switch (g.type) {
    case "shirt": {
      poly([P(-0.2, -0.03), P(-0.02, 0.17), P(-0.27, 0.15)], shade(g.color, -0.06));
      poly([P(0.2, -0.03), P(0.02, 0.17), P(0.27, 0.15)], shade(g.color, -0.06));
      line(P(0, 0.16), P(0, spec.hemY), g.accent, 0.012 * S);
      for (let y = 0.25; y < spec.hemY; y += 0.2) dot(P(0.03, y), 0.022 * S, g.accent);
      break;
    }
    case "jacket": {
      poly([P(-0.13, 0.02), P(0.13, 0.02), P(0.13, spec.hemY), P(-0.13, spec.hemY)], g.accent);
      poly([P(-0.2, -0.02), P(-0.13, 0.5), P(-0.32, 0.18)], dark);
      poly([P(0.2, -0.02), P(0.13, 0.5), P(0.32, 0.18)], dark);
      line(P(-0.13, 0.5), P(-0.13, spec.hemY), dark, 0.02 * S);
      line(P(0.13, 0.5), P(0.13, spec.hemY), dark, 0.02 * S);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.018 * S;
      for (const sx of [-1, 1]) {
        const a = P(sx * 0.22, 0.75), b = P(sx * 0.44, 0.75), c = P(sx * 0.44, 0.9), e = P(sx * 0.22, 0.9);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.closePath();
        ctx.stroke();
      }
      break;
    }
    case "hoodie": {
      line(P(-0.07, 0.06), P(-0.08, 0.34), g.accent, 0.02 * S);
      line(P(0.07, 0.06), P(0.08, 0.34), g.accent, 0.02 * S);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.02 * S;
      const a = P(-0.28, 0.72), b = P(0.28, 0.72), c = P(0.36, 1.0), e = P(-0.36, 1.0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.closePath();
      ctx.stroke();
      line(P(-hemHalf, spec.hemY - 0.04), P(hemHalf, spec.hemY - 0.04), shade(g.color, -0.15), 0.07 * T);
      break;
    }
    case "kurta": {
      line(P(0, 0.06), P(0, 0.6), g.accent, 0.014 * S);
      for (let y = 0.16; y < 0.6; y += 0.12) dot(P(0.03, y), 0.02 * S, g.accent);
      line(P(-hemHalf + 0.02, spec.hemY - 0.05), P(hemHalf - 0.02, spec.hemY - 0.05), g.accent, 0.05 * T);
      break;
    }
    case "dress": {
      line(P(-0.4, 0.82), P(0.4, 0.82), g.accent, 0.06 * T);
      break;
    }
  }

  ctx.restore();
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

/** A fake standing pose, used to draw product thumbnails with the same code. */
export function mannequin(w: number, h: number, type: GarmentType = "tee"): Point[] {
  const pts: Point[] = Array.from({ length: 33 }, () => ({ x: w / 2, y: h / 2, visibility: 1 }));
  // Fit the garment's full length into the frame and centre it vertically.
  const hemY = Math.max(SHAPES[type].hemY, 1.25);
  const T = Math.min((h * 0.86) / (hemY + 0.15), w * 0.5);
  const S = Math.min(w * 0.46, T * 1.2);
  const top = (h - T * (hemY + 0.15)) / 2 + T * 0.15;
  const set = (i: number, x: number, y: number) => (pts[i] = { x, y, visibility: 1 });
  set(LM.leftShoulder, w / 2 - S / 2, top);
  set(LM.rightShoulder, w / 2 + S / 2, top);
  set(LM.leftHip, w / 2 - S * 0.3, top + T);
  set(LM.rightHip, w / 2 + S * 0.3, top + T);
  set(LM.leftElbow, w / 2 - S * 0.72, top + T * 0.6);
  set(LM.rightElbow, w / 2 + S * 0.72, top + T * 0.6);
  set(LM.leftWrist, w / 2 - S * 0.78, top + T * 1.15);
  set(LM.rightWrist, w / 2 + S * 0.78, top + T * 1.15);
  return pts;
}
