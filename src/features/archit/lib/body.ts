// Turns pose landmarks + typed height/weight into body measurements, shape and size.
import type { Size } from "@/shared/types";
import type { Style } from "../data/catalog";
import { LM, dist, mid, type Point } from "./pose";

// ---- Calibration constants (tweak these if estimates look off when you test) ----
/** Nose-to-heel distance as a fraction of full height. */
const NOSE_TO_HEEL_FRACTION = 0.915;
/** Shoulder landmarks sit on the joints; real shoulder width is a bit wider. */
const SHOULDER_FACTOR = 1.15;
/** Hip landmarks sit on the hip joints; real hip width is much wider. */
const HIP_FACTOR = 1.45;

export type BodyShape = "inverted-triangle" | "rectangle" | "triangle" | "oval";
export type Proportion = "long-legs" | "long-torso" | "balanced";

export interface ScanSample {
  staturePx: number;
  shoulderPx: number;
  hipPx: number;
  torsoPx: number;
  legPx: number;
}

export interface BodyProfile {
  heightCm: number;
  weightKg: number;
  bmi: number;
  scanned: boolean;
  shoulderCm?: number;
  hipCm?: number;
  shape: BodyShape;
  proportion: Proportion;
  size: Size;
}

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];

/** Is the whole body visible enough to measure? */
export function fullBodyVisible(p: Point[], w: number, h: number): boolean {
  const need = [LM.nose, LM.leftShoulder, LM.rightShoulder, LM.leftHip, LM.rightHip];
  const feet = [LM.leftAnkle, LM.rightAnkle, LM.leftHeel, LM.rightHeel];
  const inFrame = (pt: Point) => pt.x > 0 && pt.x < w && pt.y > 0 && pt.y < h;
  return (
    need.every((i) => p[i] && p[i].visibility > 0.6 && inFrame(p[i])) &&
    feet.every((i) => p[i] && p[i].visibility > 0.4 && inFrame(p[i]))
  );
}

export function sampleFrom(p: Point[]): ScanSample {
  const shoulders = mid(p[LM.leftShoulder], p[LM.rightShoulder]);
  const hips = mid(p[LM.leftHip], p[LM.rightHip]);
  const heelY = (p[LM.leftHeel].y + p[LM.rightHeel].y) / 2;
  return {
    staturePx: (heelY - p[LM.nose].y) / NOSE_TO_HEEL_FRACTION,
    shoulderPx: dist(p[LM.leftShoulder], p[LM.rightShoulder]),
    hipPx: dist(p[LM.leftHip], p[LM.rightHip]),
    torsoPx: hips.y - shoulders.y,
    legPx: heelY - hips.y,
  };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

// Size charts differ: women's sizes run smaller for the same measurements.
const SHOULDER_CUTS: Record<Style, number[]> = { women: [36, 38.5, 41, 44], men: [42, 44.5, 47, 50], all: [39, 42, 45, 48] };
const HEIGHT_CUTS: Record<Style, number[]> = { women: [152, 160, 168, 176], men: [163, 170, 178, 187], all: [158, 168, 178, 190] };
// Shoulder-to-hip ratio cut-offs for [inverted triangle, rectangle]; below = triangle.
const SHAPE_CUTS: Record<Style, [number, number]> = { women: [1.18, 0.98], men: [1.4, 1.15], all: [1.3, 1.05] };

const bucket = (v: number, cuts: number[]) => {
  const i = cuts.findIndex((c) => v < c);
  return i < 0 ? cuts.length : i;
};

function sizeFor(shoulderCm: number | undefined, bmi: number, heightCm: number, style: Style): Size {
  // Base size from shoulders if scanned, else from height.
  let idx = shoulderCm !== undefined ? bucket(shoulderCm, SHOULDER_CUTS[style]) : bucket(heightCm, HEIGHT_CUTS[style]);
  if (bmi >= 31) idx += 2;
  else if (bmi >= 27) idx += 1;
  else if (bmi < 18.5) idx -= 1;
  return SIZES[Math.max(0, Math.min(SIZES.length - 1, idx))];
}

export function buildProfile(heightCm: number, weightKg: number, samples: ScanSample[], style: Style = "all"): BodyProfile {
  const bmi = Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;

  if (samples.length === 0) {
    return {
      heightCm,
      weightKg,
      bmi,
      scanned: false,
      shape: bmi >= 30 ? "oval" : "rectangle",
      proportion: "balanced",
      size: sizeFor(undefined, bmi, heightCm, style),
    };
  }

  const stature = median(samples.map((s) => s.staturePx));
  const cmPerPx = heightCm / stature;
  const shoulderCm = Math.round(median(samples.map((s) => s.shoulderPx)) * cmPerPx * SHOULDER_FACTOR);
  const hipCm = Math.round(median(samples.map((s) => s.hipPx)) * cmPerPx * HIP_FACTOR);
  const legToTorso = median(samples.map((s) => s.legPx / s.torsoPx));

  const ratio = shoulderCm / hipCm;
  const [invCut, rectCut] = SHAPE_CUTS[style];
  let shape: BodyShape = ratio >= invCut ? "inverted-triangle" : ratio >= rectCut ? "rectangle" : "triangle";
  if (bmi >= 30) shape = "oval";

  const proportion: Proportion = legToTorso >= 1.7 ? "long-legs" : legToTorso <= 1.4 ? "long-torso" : "balanced";

  return {
    heightCm,
    weightKg,
    bmi,
    scanned: true,
    shoulderCm,
    hipCm,
    shape,
    proportion,
    size: sizeFor(shoulderCm, bmi, heightCm, style),
  };
}

export const SHAPE_INFO: Record<BodyShape, { name: string; summary: string; tips: string[] }> = {
  "inverted-triangle": {
    name: "Inverted Triangle",
    summary: "Broad shoulders, narrower hips: a strong, athletic frame.",
    tips: ["V-necks and open collars soften the shoulders", "Longer lines like kurtas balance your frame", "Add volume below: wide-leg or straight trousers"],
  },
  rectangle: {
    name: "Rectangle",
    summary: "Shoulders and hips are balanced: a clean, versatile frame.",
    tips: ["Layering (jackets, overshirts) adds shape", "Structured shirts sharpen your silhouette", "Bold colours and patterns work well on you"],
  },
  triangle: {
    name: "Triangle",
    summary: "Hips a little wider than shoulders: a grounded frame.",
    tips: ["Structured shoulders and jackets add balance up top", "Brighter tops draw the eye upward", "Keep bottoms darker and simple"],
  },
  oval: {
    name: "Oval",
    summary: "Fuller through the middle: a frame that suits clean vertical lines.",
    tips: ["Open jackets create a long vertical line", "Longer tops like kurtas skim the body", "Solid, deeper colours look sharp"],
  },
};

export const PROPORTION_TIP: Record<Proportion, string> = {
  "long-legs": "Long legs: tucked or cropped tops show them off.",
  "long-torso": "Longer torso: high-waist bottoms balance your proportions.",
  balanced: "Balanced proportions: most lengths work for you.",
};
