"use client";
// Archit's feature: body scan -> clothing suggestions -> live AR try-on.
import { useCallback, useEffect, useRef, useState } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { catalog, IMAGE_CREDIT, recommend, type Garment } from "./data/catalog";
import {
  buildProfile,
  fullBodyVisible,
  PROPORTION_TIP,
  sampleFrom,
  SHAPE_INFO,
  type BodyProfile,
  type ScanSample,
} from "./lib/body";
import { drawGarment, drawSkeleton, preloadGarments, upperBodyVisible } from "./lib/garments";
import { loadPoseLandmarker, toPixels, type Point } from "./lib/pose";

type Step = "details" | "scan" | "results" | "tryon";
type ScanStatus = "loading" | "step-back" | "measuring";

const SAMPLES_NEEDED = 40;
const ACCENT = "#c6f432";

function cmToFeet(cm: number) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function FitStudio() {
  const [step, setStep] = useState<Step>("details");
  const [height, setHeight] = useState("175");
  const [weight, setWeight] = useState("70");
  const [profile, setProfile] = useState<BodyProfile | null>(null);
  const [garmentId, setGarmentId] = useState<string>(catalog[0].id);
  const [scanStatus, setScanStatus] = useState<ScanStatus>("loading");
  const [progress, setProgress] = useState(0);
  const [bodyInFrame, setBodyInFrame] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const samplesRef = useRef<ScanSample[]>([]);
  const garmentRef = useRef<Garment>(catalog[0]);
  const stepRef = useRef<Step>(step);
  const detailsRef = useRef({ h: 175, w: 70 });

  stepRef.current = step;
  garmentRef.current = catalog.find((g) => g.id === garmentId) ?? catalog[0];

  const h = Number(height);
  const w = Number(weight);
  const detailsValid = h >= 120 && h <= 230 && w >= 30 && w <= 250;

  // Warm up the model while the user types their details.
  useEffect(() => {
    loadPoseLandmarker().catch(() => {});
    preloadGarments(catalog);
  }, []);

  const cameraOn = step === "scan" || step === "tryon";

  // Start / stop the webcam.
  useEffect(() => {
    if (!cameraOn) return;
    let cancelled = false;
    (async () => {
      try {
        if (!streamRef.current) {
          streamRef.current = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
            audio: false,
          });
        }
        const v = videoRef.current;
        if (!v || cancelled) return;
        if (v.srcObject !== streamRef.current) v.srcObject = streamRef.current;
        await v.play().catch(() => {});
        setCameraError(null);
      } catch {
        setCameraError("Camera blocked. Allow camera access in the browser bar and reload.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cameraOn]);

  // Stop the camera when leaving the page.
  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const finishScan = useCallback((samples: ScanSample[]) => {
    const p = buildProfile(detailsRef.current.h, detailsRef.current.w, samples);
    setProfile(p);
    const { best } = recommend(p.shape);
    if (best[0]) setGarmentId(best[0].id);
    setStep("results");
  }, []);

  // Main render + detection loop.
  useEffect(() => {
    if (!cameraOn) return;
    let raf = 0;
    let stopped = false;
    let landmarker: PoseLandmarker | null = null;
    let lastTime = -1;
    let lastInFrame: boolean | null = null;
    let lastPoints: Point[] | null = null;
    let lastSampleTime = -1;

    loadPoseLandmarker()
      .then((l) => {
        landmarker = l;
        if (stepRef.current === "scan") setScanStatus("step-back");
      })
      .catch(() => setCameraError("Could not load the body scanner. Reload the page."));

    const loop = () => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;

      const vw = video.videoWidth, vh = video.videoHeight;
      if (canvas.width !== vw) canvas.width = vw;
      if (canvas.height !== vh) canvas.height = vh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Mirror the video so it feels like a mirror; overlays are drawn unmirrored
      // in screen space so text on clothes reads correctly.
      ctx.setTransform(-1, 0, 0, 1, vw, 0);
      ctx.drawImage(video, 0, 0, vw, vh);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      if (!landmarker) return;
      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        try {
          const res = landmarker.detectForVideo(video, performance.now());
          lastPoints = res.landmarks[0]
            ? toPixels(res.landmarks[0], vw, vh).map((pt) => ({ ...pt, x: vw - pt.x }))
            : null;
        } catch {
          return;
        }
      }
      const points = lastPoints;

      const current = stepRef.current;
      if (current === "scan") {
        const visible = !!points && fullBodyVisible(points, vw, vh);
        if (points) drawSkeleton(ctx, points, visible ? ACCENT : "rgba(255,255,255,0.7)");
        if (visible && points && lastSampleTime !== lastTime) {
          lastSampleTime = lastTime;
          samplesRef.current.push(sampleFrom(points));
          const n = samplesRef.current.length;
          setScanStatus("measuring");
          setProgress(Math.min(1, n / SAMPLES_NEEDED));
          if (n >= SAMPLES_NEEDED) {
            stopped = true;
            finishScan(samplesRef.current);
          }
        } else if (!visible) {
          setScanStatus("step-back");
        }
      } else if (current === "tryon") {
        const inFrame = !!points && upperBodyVisible(points);
        if (inFrame && points) drawGarment(ctx, points, garmentRef.current);
        if (inFrame !== lastInFrame) {
          lastInFrame = inFrame;
          setBodyInFrame(inFrame);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [cameraOn, step, finishScan]);

  const startScan = () => {
    detailsRef.current = { h, w };
    samplesRef.current = [];
    setProgress(0);
    setScanStatus("loading");
    setStep("scan");
  };

  const skipScan = () => {
    detailsRef.current = { h, w };
    finishScan([]);
  };

  const tryOn = (id: string) => {
    setGarmentId(id);
    setBodyInFrame(false);
    setStep("tryon");
  };

  const snapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `fashiom-${garmentRef.current.id}.png`;
    a.click();
    setFlash(true);
    setTimeout(() => setFlash(false), 250);
  };

  const ordered = profile ? (() => { const r = recommend(profile.shape); return [...r.best, ...r.more]; })() : catalog;

  return (
    <div className="min-h-screen bg-[#0b0b0c] text-white">
      <header className="flex items-center justify-between px-5 py-4 md:px-8">
        <button onClick={() => setStep("details")} className="text-xl font-bold tracking-tight">
          fashiom<span style={{ color: ACCENT }}>.</span>fit
        </button>
        <Steps step={step} />
      </header>

      {/* Hidden video source; frames are drawn onto the canvas. */}
      <video ref={videoRef} className="hidden" playsInline muted />

      {step === "details" && (
        <main className="mx-auto grid max-w-5xl gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:px-8 md:pt-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: ACCENT }}>
              AI body scan · virtual try-on
            </p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.05] md:text-6xl">
              Clothes that fit <em className="not-italic" style={{ color: ACCENT }}>you</em>, before you buy.
            </h1>
            <p className="mt-6 max-w-md text-lg text-neutral-400">
              Most online fashion returns happen because of size and fit. Scan your body in 3 seconds, get styles made
              for your shape, and try them on live.
            </p>
          </div>

          <form
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 md:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              if (detailsValid) startScan();
            }}
          >
            <h2 className="text-xl font-semibold">Your details</h2>
            <p className="mt-1 text-sm text-neutral-400">The camera uses your height as a ruler to measure you.</p>
            <label className="mt-6 block text-sm text-neutral-300">
              Height (cm) {h > 0 && <span className="text-neutral-500">≈ {cmToFeet(h)}</span>}
              <input
                type="number"
                inputMode="numeric"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-2xl font-semibold outline-none focus:border-[#c6f432]"
              />
            </label>
            <label className="mt-4 block text-sm text-neutral-300">
              Weight (kg)
              <input
                type="number"
                inputMode="numeric"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-2xl font-semibold outline-none focus:border-[#c6f432]"
              />
            </label>
            {!detailsValid && <p className="mt-3 text-sm text-red-400">Enter a height of 120–230 cm and a weight of 30–250 kg.</p>}
            <button
              type="submit"
              disabled={!detailsValid}
              className="mt-6 w-full rounded-full py-4 text-lg font-bold text-black transition hover:brightness-110 disabled:opacity-40"
              style={{ background: ACCENT }}
            >
              Start body scan →
            </button>
            <button
              type="button"
              disabled={!detailsValid}
              onClick={skipScan}
              className="mt-3 w-full py-2 text-sm text-neutral-400 hover:text-white disabled:opacity-40"
            >
              No space to stand back? Skip the scan
            </button>
          </form>
        </main>
      )}

      {cameraOn && (
        <main className="relative mx-auto max-w-6xl px-3 pb-6 md:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-black" style={{ aspectRatio: "16 / 9" }}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            {flash && <div className="absolute inset-0 bg-white/80" />}

            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center text-lg">
                {cameraError}
              </div>
            )}

            {step === "scan" && !cameraError && (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center p-5 text-center">
                <div className="rounded-full bg-black/70 px-5 py-2 text-lg font-semibold backdrop-blur">
                  {scanStatus === "loading" && "Loading body scanner…"}
                  {scanStatus === "step-back" && "Step back until your whole body, head to feet, is in view"}
                  {scanStatus === "measuring" && "Hold still: measuring…"}
                </div>
              </div>
            )}
            {step === "scan" && (
              <div className="absolute inset-x-6 bottom-6">
                <div className="h-3 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full rounded-full transition-all" style={{ width: `${progress * 100}%`, background: ACCENT }} />
                </div>
                <div className="mt-3 flex justify-between text-sm text-neutral-300">
                  <span>{Math.round(progress * 100)}% scanned</span>
                  <button className="pointer-events-auto underline" onClick={skipScan}>
                    Skip scan
                  </button>
                </div>
              </div>
            )}

            {step === "tryon" && !cameraError && !bodyInFrame && (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center p-5">
                <div className="rounded-full bg-black/70 px-5 py-2 text-lg font-semibold backdrop-blur">
                  Show your shoulders and hips to the camera
                </div>
              </div>
            )}
            {step === "tryon" && (
              <div className="absolute left-4 top-4 rounded-2xl bg-black/70 px-4 py-3 backdrop-blur">
                <div className="text-lg font-bold">{garmentRef.current.name}</div>
                <div className="text-sm text-neutral-300">
                  {inr(garmentRef.current.price)}
                  {profile && <> · your size <b style={{ color: ACCENT }}>{profile.size}</b></>}
                </div>
              </div>
            )}
          </div>

          {step === "tryon" && (
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex flex-1 gap-3 overflow-x-auto pb-2">
                {ordered.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setGarmentId(g.id)}
                    className="shrink-0 rounded-2xl border-2 bg-white/[0.04] p-1 transition"
                    style={{ borderColor: g.id === garmentId ? ACCENT : "transparent" }}
                    title={g.name}
                  >
                    <GarmentThumb garment={g} size={72} />
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep("results")} className="rounded-full border border-white/20 px-5 py-3 font-semibold">
                  ← Picks
                </button>
                <button onClick={snapshot} className="rounded-full px-6 py-3 font-bold text-black" style={{ background: ACCENT }}>
                  📸 Save look
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {step === "results" && profile && (
        <Results profile={profile} onTryOn={tryOn} onRescan={() => setStep("details")} />
      )}
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const items: [Step, string][] = [["details", "Details"], ["scan", "Scan"], ["results", "Picks"], ["tryon", "Try on"]];
  const idx = items.findIndex(([s]) => s === step);
  return (
    <ol className="hidden gap-2 text-sm md:flex">
      {items.map(([s, label], i) => (
        <li
          key={s}
          className="rounded-full px-3 py-1"
          style={i === idx ? { background: ACCENT, color: "#000", fontWeight: 700 } : { color: i < idx ? "#fff" : "#777" }}
        >
          {i + 1}. {label}
        </li>
      ))}
    </ol>
  );
}

function Results({ profile, onTryOn, onRescan }: { profile: BodyProfile; onTryOn: (id: string) => void; onRescan: () => void }) {
  const info = SHAPE_INFO[profile.shape];
  const { best, more } = recommend(profile.shape);
  const stats: [string, string][] = [
    ["Height", `${profile.heightCm} cm`],
    ["Weight", `${profile.weightKg} kg`],
    ["BMI", `${profile.bmi}`],
    ["Your size", profile.size],
  ];
  if (profile.shoulderCm) stats.push(["Shoulders", `~${profile.shoulderCm} cm`]);
  if (profile.hipCm) stats.push(["Hips", `~${profile.hipCm} cm`]);

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-5 pb-16 md:grid-cols-[340px_1fr] md:px-8">
      <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <p className="text-sm uppercase tracking-[0.2em] text-neutral-400">Your body type</p>
        <h2 className="mt-2 text-3xl font-bold" style={{ color: ACCENT }}>
          {info.name}
        </h2>
        <p className="mt-2 text-neutral-300">{info.summary}</p>
        <dl className="mt-5 grid grid-cols-2 gap-3">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-black/40 p-3">
              <dt className="text-xs text-neutral-400">{k}</dt>
              <dd className="text-lg font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-5 space-y-2 text-sm text-neutral-300">
          {info.tips.map((t) => (
            <li key={t}>✦ {t}</li>
          ))}
          {profile.scanned && <li>✦ {PROPORTION_TIP[profile.proportion]}</li>}
        </ul>
        <p className="mt-4 text-xs text-neutral-500">
          {profile.scanned ? "Measurements are camera estimates." : "Based on height and weight only (scan skipped)."}
        </p>
        <button onClick={onRescan} className="mt-4 text-sm underline text-neutral-400 hover:text-white">
          Scan again
        </button>
      </aside>

      <section>
        <h2 className="text-2xl font-bold">Picked for your shape</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {best.map((g) => (
            <GarmentCard key={g.id} garment={g} size={profile.size} onTryOn={onTryOn} highlight />
          ))}
        </div>
        {more.length > 0 && (
          <>
            <h3 className="mt-10 text-lg font-semibold text-neutral-400">Also try</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((g) => (
                <GarmentCard key={g.id} garment={g} size={profile.size} onTryOn={onTryOn} />
              ))}
            </div>
          </>
        )}
        <p className="mt-10 text-xs text-neutral-600">{IMAGE_CREDIT}</p>
      </section>
    </main>
  );
}

function GarmentCard({
  garment,
  size,
  onTryOn,
  highlight,
}: {
  garment: Garment;
  size: string;
  onTryOn: (id: string) => void;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={() => onTryOn(garment.id)}
      className="group flex flex-col rounded-3xl border bg-white/[0.04] p-4 text-left transition hover:-translate-y-1 hover:bg-white/[0.07]"
      style={{ borderColor: highlight ? "rgba(198,244,50,0.35)" : "rgba(255,255,255,0.08)" }}
    >
      <div className="flex justify-center rounded-2xl bg-gradient-to-b from-white/[0.08] to-transparent py-3">
        <GarmentThumb garment={garment} size={140} />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <h3 className="font-semibold">{garment.name}</h3>
        <span className="shrink-0 text-sm text-neutral-300">{inr(garment.price)}</span>
      </div>
      {highlight && <p className="mt-1 text-sm text-neutral-400">{garment.why}</p>}
      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="text-sm">
          Size <b style={{ color: ACCENT }}>{size}</b>
        </span>
        <span className="rounded-full px-4 py-2 text-sm font-bold text-black" style={{ background: ACCENT }}>
          Try on →
        </span>
      </div>
    </button>
  );
}

function GarmentThumb({ garment, size }: { garment: Garment; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={garment.image}
      alt={garment.name}
      loading="lazy"
      className="object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
      style={{ width: size, height: size * 1.2 }}
    />
  );
}
