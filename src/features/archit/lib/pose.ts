// Loads the MediaPipe pose model once (runs fully in the browser, offline).
import type { PoseLandmarker } from "@mediapipe/tasks-vision";

export interface Point {
  x: number; // pixels
  y: number; // pixels
  visibility: number;
}

// MediaPipe pose landmark indices we use.
export const LM = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftHeel: 29,
  rightHeel: 30,
} as const;

let landmarkerPromise: Promise<PoseLandmarker> | null = null;

let cpuPromise: Promise<PoseLandmarker> | null = null;

async function create(delegate: "GPU" | "CPU"): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks("/archit/mediapipe");
  return PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: "/archit/mediapipe/pose_landmarker_full.task", delegate },
    runningMode: "VIDEO",
    numPoses: 1,
    outputSegmentationMasks: true,
  });
}

export function loadPoseLandmarker(): Promise<PoseLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = create("GPU").catch(() => loadCpuPoseLandmarker());
    landmarkerPromise.catch(() => {
      landmarkerPromise = null; // allow retry
    });
  }
  return landmarkerPromise;
}

/** CPU version: slower, but its body masks can always be read (some GPUs return blank masks). */
export function loadCpuPoseLandmarker(): Promise<PoseLandmarker> {
  if (!cpuPromise) {
    cpuPromise = create("CPU");
    cpuPromise.catch(() => {
      cpuPromise = null;
    });
  }
  return cpuPromise;
}

/** Convert normalized landmarks (0..1) to pixel points for a frame of size w x h. */
export function toPixels(
  landmarks: { x: number; y: number; visibility?: number }[],
  w: number,
  h: number,
): Point[] {
  return landmarks.map((l) => ({ x: l.x * w, y: l.y * h, visibility: l.visibility ?? 1 }));
}

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
  visibility: Math.min(a.visibility, b.visibility),
});
