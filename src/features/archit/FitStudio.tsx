"use client";
// Archit's feature: body scan -> picks for your shape -> live try-on fitting room.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { catalog, IMAGE_CREDIT, recommend, type Garment, type GarmentKind } from "./data/catalog";
import {
  buildProfile,
  fullBodyVisible,
  PROPORTION_TIP,
  sampleFrom,
  SHAPE_INFO,
  type BodyProfile,
  type ScanSample,
} from "./lib/body";
import { drawSkeleton, garmentImage, preloadGarments, upperBodyVisible } from "./lib/garments";
import { loadCpuPoseLandmarker, loadPoseLandmarker, toPixels, type Point } from "./lib/pose";
import { drawMirrored, TryOnRenderer } from "./lib/tryon";
import s from "./studio.module.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const ui = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "500", "700", "800"] });

type Step = "details" | "scan" | "results" | "tryon";
type ScanStatus = "loading" | "step-back" | "measuring";
type Filter = "all" | GarmentKind;

const SAMPLES_NEEDED = 40;
const ACID = "#d7ff3a";
const KIND_LABEL: Record<GarmentKind, string> = {
  tee: "Tees",
  sweater: "Knits",
  hoodie: "Hoodies",
  shirt: "Shirts",
  jacket: "Jackets",
  dress: "Dresses",
};
const FILTERS: Filter[] = ["all", "tee", "hoodie", "sweater", "shirt", "jacket", "dress"];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
function cmToFeet(cm: number) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}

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
  const [filter, setFilter] = useState<Filter>("all");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const samplesRef = useRef<ScanSample[]>([]);
  const garmentRef = useRef<Garment>(catalog[0]);
  const stepRef = useRef<Step>(step);
  const detailsRef = useRef({ h: 175, w: 70 });
  const rendererRef = useRef<TryOnRenderer | null>(null);

  stepRef.current = step;
  const garment = catalog.find((g) => g.id === garmentId) ?? catalog[0];
  garmentRef.current = garment;

  const h = Number(height);
  const w = Number(weight);
  const detailsValid = h >= 120 && h <= 230 && w >= 30 && w <= 250;

  // Recommended items first, then the rest; filtered by category.
  const ordered = useMemo(() => {
    const list = profile ? [...recommend(profile.shape).best, ...recommend(profile.shape).more] : catalog;
    return filter === "all" ? list : list.filter((g) => g.kind === filter);
  }, [profile, filter]);
  const bestIds = useMemo(() => new Set(profile ? recommend(profile.shape).best.map((g) => g.id) : []), [profile]);
  const suits = (g: Garment) => bestIds.has(g.id);

  useEffect(() => {
    loadPoseLandmarker().catch(() => {});
    preloadGarments(catalog);
  }, []);

  const cameraOn = step === "scan" || step === "tryon";

  // Start the webcam once it's needed.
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
        setCameraError("Camera blocked. Allow camera access in the address bar, then reload.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cameraOn]);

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
    setFilter("all");
    setStep("results");
  }, []);

  // Render + detection loop.
  useEffect(() => {
    if (!cameraOn) return;
    let raf = 0;
    let stopped = false;
    let landmarker: PoseLandmarker | null = null;
    let lastTime = -1;
    let lastSampleTime = -1;
    let lastInFrame: boolean | null = null;
    let points: Point[] | null = null;
    let switchedToCpu = false;
    const detectCanvas = document.createElement("canvas");
    if (!rendererRef.current) rendererRef.current = new TryOnRenderer();
    const renderer = rendererRef.current;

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

      // Mirror view: everything is computed in screen space.
      drawMirrored(ctx, video, vw, vh);
      if (!landmarker) return;
      const current = stepRef.current;

      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        const dw = 640, dh = Math.round((640 * vh) / vw);
        if (detectCanvas.width !== dw) detectCanvas.width = dw;
        if (detectCanvas.height !== dh) detectCanvas.height = dh;
        drawMirrored(detectCanvas.getContext("2d")!, video, dw, dh);
        try {
          landmarker.detectForVideo(detectCanvas, performance.now(), (res) => {
            points = res.landmarks[0] ? toPixels(res.landmarks[0], vw, vh) : null;
            const m = res.segmentationMasks?.[0];
            if (m && points && current === "tryon") renderer.setMask(m);
            else renderer.clearMask();
          });
        } catch {
          return;
        }
      }

      if (current === "scan") {
        const visible = !!points && fullBodyVisible(points, vw, vh);
        if (points) drawSkeleton(ctx, points, visible ? ACID : "rgba(244,239,230,0.75)");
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
        // Some GPUs hand back blank body masks: fall back to CPU tracking once.
        if (renderer.maskFailing && !switchedToCpu) {
          switchedToCpu = true;
          loadCpuPoseLandmarker()
            .then((l) => {
              landmarker = l;
              renderer.resetMaskStats();
            })
            .catch(() => {});
        }
        const inFrame = !!points && upperBodyVisible(points);
        const img = garmentImage(garmentRef.current);
        if (inFrame && points && img) renderer.render(ctx, video, vw, vh, points, garmentRef.current, img);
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

  // Arrow keys switch outfits in the fitting room (handy while presenting).
  useEffect(() => {
    if (step !== "tryon") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const i = ordered.findIndex((g) => g.id === garmentRef.current.id);
      const next = ordered[(i + (e.key === "ArrowRight" ? 1 : -1) + ordered.length) % ordered.length];
      if (next) setGarmentId(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, ordered]);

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
  const step2 = (dir: 1 | -1) => {
    const i = ordered.findIndex((g) => g.id === garmentId);
    const next = ordered[(i + dir + ordered.length) % ordered.length];
    if (next) setGarmentId(next.id);
  };
  const snapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `fashiom-look-${garmentRef.current.id}.png`;
    a.click();
    setFlash(true);
    setTimeout(() => setFlash(false), 220);
  };

  return (
    <div className={`${s.root} ${ui.className}`}>
      <Ticker />
      <header className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-5 md:px-10">
        <button onClick={() => setStep("details")} className="flex items-center gap-2">
          <span className={`${serif.className} text-4xl italic leading-none`}>fashiom</span>
          <span className={`${s.holo} rounded-full px-2 py-0.5 text-[11px] font-extrabold tracking-wider text-black`}>FIT</span>
        </button>
        <Steps step={step} hasProfile={!!profile} onGo={(st) => setStep(st)} />
      </header>

      <video ref={videoRef} className="hidden" playsInline muted />

      {step === "details" && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1500px] items-center gap-12 px-5 pb-20 pt-6 md:px-10 lg:grid-cols-[1.25fr_1fr] lg:pt-14`}>
          <section>
            <div className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.18em]">
              <span className="rounded-full border border-[var(--line)] px-3 py-1.5">✦ AI body scan</span>
              <span className="rounded-full border border-[var(--line)] px-3 py-1.5">✦ Live fitting room</span>
              <span className="rounded-full bg-[var(--acid)] px-3 py-1.5 text-black">No more wrong sizes</span>
            </div>
            <h1 className="mt-8 text-[clamp(56px,8.4vw,136px)] font-extrabold leading-[0.88] tracking-[-0.04em]">
              Try it <span className={`${serif.className} font-normal italic text-[var(--acid)]`}>on.</span>
              <br />
              Before you <span className={`${serif.className} font-normal italic`}>buy</span> it.
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-[var(--muted)]">
              Wrong fit is the #1 reason clothes get sent back. Scan your body in seconds, get styles picked for your
              shape, and see them on you, live.
            </p>
            <div className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-[var(--line)] pt-6">
              {[
                ["01", "Scan", "Your shape, measured"],
                ["02", "Match", "Styles for your body"],
                ["03", "Try on", "Live, in the mirror"],
              ].map(([n, t, d]) => (
                <div key={n}>
                  <div className={`${serif.className} text-3xl italic text-[var(--acid)]`}>{n}</div>
                  <div className="mt-1 font-bold">{t}</div>
                  <div className="text-sm text-[var(--muted)]">{d}</div>
                </div>
              ))}
            </div>
          </section>

          <form
            className="relative rounded-[36px] border border-[var(--line)] bg-[var(--ink-2)] p-8 md:p-10"
            onSubmit={(e) => {
              e.preventDefault();
              if (detailsValid) startScan();
            }}
          >
            <span className={`${s.holo} absolute -right-3 -top-4 rotate-6 rounded-full px-4 py-2 text-sm font-extrabold text-black shadow-lg`}>
              takes 10 sec ✦
            </span>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--muted)]">Your stats</p>
            <h2 className={`${serif.className} mt-2 text-4xl italic`}>Let&apos;s get your fit.</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Your height is the ruler the camera measures you with.</p>

            <label className="mt-8 block">
              <span className="flex justify-between text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
                Height · cm <span className="normal-case tracking-normal">{h > 0 ? `≈ ${cmToFeet(h)}` : ""}</span>
              </span>
              <input type="number" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} className={`${s.input} font-extrabold`} />
            </label>
            <label className="mt-6 block">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">Weight · kg</span>
              <input type="number" inputMode="numeric" value={weight} onChange={(e) => setWeight(e.target.value)} className={`${s.input} font-extrabold`} />
            </label>
            {!detailsValid && <p className="mt-4 text-sm text-[var(--pink)]">Height 120–230 cm, weight 30–250 kg.</p>}

            <button
              type="submit"
              disabled={!detailsValid}
              className="group mt-10 flex w-full items-center justify-between rounded-full bg-[var(--acid)] py-2 pl-8 pr-2 text-lg font-extrabold text-black transition hover:brightness-110 disabled:opacity-40"
            >
              Scan my body
              <span className="grid h-12 w-12 place-items-center rounded-full bg-black text-[var(--acid)] transition group-hover:translate-x-1">→</span>
            </button>
            <button type="button" disabled={!detailsValid} onClick={skipScan} className="mt-4 w-full text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--cream)] hover:underline disabled:opacity-40">
              No room to stand back? Skip the scan
            </button>
          </form>
        </main>
      )}

      {step === "scan" && (
        <main className={`${s.fadeUp} mx-auto max-w-[1500px] px-4 pb-10 md:px-10`}>
          <div className="relative overflow-hidden rounded-[36px] bg-black" style={{ aspectRatio: "16 / 9" }}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            <span className={s.corner} style={{ left: 24, top: 24, borderLeftWidth: 3, borderTopWidth: 3, borderTopLeftRadius: 18 }} />
            <span className={s.corner} style={{ right: 24, top: 24, borderRightWidth: 3, borderTopWidth: 3, borderTopRightRadius: 18 }} />
            <span className={s.corner} style={{ left: 24, bottom: 24, borderLeftWidth: 3, borderBottomWidth: 3, borderBottomLeftRadius: 18 }} />
            <span className={s.corner} style={{ right: 24, bottom: 24, borderRightWidth: 3, borderBottomWidth: 3, borderBottomRightRadius: 18 }} />
            {scanStatus !== "loading" && !cameraError && <div className={s.scanline} />}

            <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-6">
              <div className="rounded-full bg-black/70 px-6 py-3 text-center text-lg font-bold backdrop-blur-md">
                {cameraError ?? (
                  <>
                    {scanStatus === "loading" && "Warming up the scanner…"}
                    {scanStatus === "step-back" && "Step back: head to toe in frame, arms slightly out"}
                    {scanStatus === "measuring" && (
                      <span>
                        <span className={s.pulse} style={{ color: ACID }}>●</span> Hold still, measuring
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="absolute inset-x-8 bottom-8 flex items-end justify-between gap-6">
              <div>
                <div className={`${serif.className} text-7xl italic leading-none md:text-8xl`} style={{ color: ACID }}>
                  {Math.round(progress * 100)}%
                </div>
                <div className="mt-2 h-1.5 w-56 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full transition-all" style={{ width: `${progress * 100}%`, background: ACID }} />
                </div>
              </div>
              <button onClick={skipScan} className="rounded-full border border-white/25 bg-black/50 px-5 py-3 text-sm font-bold backdrop-blur hover:bg-black/80">
                Skip scan →
              </button>
            </div>
          </div>
        </main>
      )}

      {step === "results" && profile && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1500px] gap-8 px-5 pb-20 md:px-10 lg:grid-cols-[380px_1fr]`}>
          <FitId profile={profile} onEnter={() => tryOn(garmentId)} onRescan={() => setStep("details")} />
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.03em] md:text-6xl">
                Picked for <span className={`${serif.className} font-normal italic text-[var(--acid)]`}>your</span> shape
              </h2>
              <p className="text-sm text-[var(--muted)]">{recommend(profile.shape).best.length} styles fit you best</p>
            </div>
            <Tabs filter={filter} setFilter={setFilter} />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {ordered.map((g) => (
                <ProductCard key={g.id} g={g} fits={suits(g)} size={profile.size} onTry={() => tryOn(g.id)} />
              ))}
            </div>
            <p className="mt-12 text-xs text-[var(--muted)]/60">{IMAGE_CREDIT}</p>
          </section>
        </main>
      )}

      {step === "tryon" && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1600px] gap-5 px-4 pb-8 md:px-8 lg:grid-cols-[1fr_400px]`}>
          <div className="relative self-start overflow-hidden rounded-[36px] bg-black" style={{ aspectRatio: "16 / 9" }}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            {flash && <div className="absolute inset-0 bg-white/80" />}

            <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.2em] backdrop-blur-md">
              <span className={`${s.pulse} h-2 w-2 rounded-full bg-red-500`} /> Live · fitting room
            </div>

            {(cameraError || !bodyInFrame) && (
              <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center px-6">
                <div className="rounded-full bg-black/70 px-6 py-3 text-lg font-bold backdrop-blur-md">
                  {cameraError ?? "Step into the mirror: shoulders and hips in view"}
                </div>
              </div>
            )}

            <button onClick={() => step2(-1)} aria-label="Previous" className="absolute left-4 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-2xl backdrop-blur-md transition hover:bg-[var(--acid)] hover:text-black">
              ←
            </button>
            <button onClick={() => step2(1)} aria-label="Next" className="absolute right-4 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-2xl backdrop-blur-md transition hover:bg-[var(--acid)] hover:text-black">
              →
            </button>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-7 pb-6 pt-20">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--muted)]">{KIND_LABEL[garment.kind]} · {inr(garment.price)}</div>
                <div className={`${serif.className} text-4xl italic leading-tight md:text-5xl`}>{garment.name}</div>
              </div>
              {profile && (
                <div className="shrink-0 rounded-2xl bg-[var(--acid)] px-4 py-2 text-center text-black">
                  <div className="text-[10px] font-extrabold uppercase tracking-widest">Your size</div>
                  <div className="text-2xl font-extrabold leading-none">{profile.size}</div>
                </div>
              )}
            </div>
          </div>

          <aside className="flex max-h-[calc(100vh-150px)] min-h-[520px] flex-col rounded-[36px] border border-[var(--line)] bg-[var(--ink-2)] p-5">
            <div className="flex gap-4">
              <div className="grid h-24 w-20 shrink-0 place-items-center rounded-2xl bg-[#ebe5da] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={garment.image} alt="" className="max-h-full max-w-full object-contain" />
              </div>
              <div className="min-w-0">
                {suits(garment) && <span className="rounded-full bg-[var(--acid)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">✦ Fits your shape</span>}
                <p className="mt-2 text-sm leading-snug text-[var(--muted)]">{garment.why}</p>
              </div>
            </div>
            <Tabs filter={filter} setFilter={setFilter} compact />
            <div className={`${s.thinScroll} -mx-1 mt-4 grid flex-1 grid-cols-3 content-start gap-2.5 overflow-y-auto px-1 pb-2`}>
              {ordered.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGarmentId(g.id)}
                  title={g.name}
                  className="relative aspect-[4/5] rounded-2xl bg-[#ebe5da] p-2 transition hover:scale-[1.03]"
                  style={{ outline: g.id === garmentId ? `3px solid ${ACID}` : "none", outlineOffset: 2 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.image} alt={g.name} className="h-full w-full object-contain" loading="lazy" />
                  {suits(g) && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-black ring-2 ring-[var(--acid)]" />}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
              <button onClick={snapshot} className="rounded-full bg-[var(--acid)] py-4 text-lg font-extrabold text-black transition hover:brightness-110">
                Save this look
              </button>
              <button onClick={() => setStep(profile ? "results" : "details")} className="rounded-full border border-[var(--line)] px-5 font-bold hover:bg-white/5">
                Picks
              </button>
            </div>
            <p className="mt-3 text-center text-xs text-[var(--muted)]">Stand with arms relaxed · ← → to switch</p>
          </aside>
        </main>
      )}
    </div>
  );

  function FitId({ profile, onEnter, onRescan }: { profile: BodyProfile; onEnter: () => void; onRescan: () => void }) {
    const info = SHAPE_INFO[profile.shape];
    const stats: [string, string][] = [
      ["Height", `${profile.heightCm} cm`],
      ["Weight", `${profile.weightKg} kg`],
      ["BMI", `${profile.bmi}`],
      ["Size", profile.size],
    ];
    if (profile.shoulderCm) stats.push(["Shoulders", `~${profile.shoulderCm} cm`]);
    if (profile.hipCm) stats.push(["Hips", `~${profile.hipCm} cm`]);
    return (
      <aside className="relative h-fit overflow-hidden rounded-[36px] bg-[var(--cream)] p-7 text-[var(--ink)] lg:sticky lg:top-6">
        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.22em]">
          <span>Fit ID ✦ No. {String(Math.round(profile.heightCm * profile.weightKg) % 10000).padStart(4, "0")}</span>
          <span className={`${s.holo} rounded-full px-2 py-1 text-black`}>{profile.scanned ? "Scanned" : "Estimate"}</span>
        </div>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] opacity-60">Your body type</p>
        <h2 className={`${serif.className} text-6xl italic leading-[0.95]`}>{info.name}</h2>
        <p className="mt-3 leading-snug opacity-75">{info.summary}</p>
        <dl className="mt-6 grid grid-cols-2 border-t border-black/15">
          {stats.map(([k, v], i) => (
            <div key={k} className={`border-b border-black/15 py-3 ${i % 2 ? "pl-4" : "border-r pr-4"}`}>
              <dt className="text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-55">{k}</dt>
              <dd className="text-2xl font-extrabold">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-5 space-y-2 text-sm">
          {info.tips.map((t) => (
            <li key={t} className="flex gap-2">
              <span>✦</span>
              {t}
            </li>
          ))}
          {profile.scanned && (
            <li className="flex gap-2">
              <span>✦</span>
              {PROPORTION_TIP[profile.proportion]}
            </li>
          )}
        </ul>
        <button onClick={onEnter} className="group mt-7 flex w-full items-center justify-between rounded-full bg-[var(--ink)] py-2 pl-6 pr-2 font-extrabold text-[var(--cream)]">
          Enter the fitting room
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--acid)] text-black transition group-hover:translate-x-1">→</span>
        </button>
        <button onClick={onRescan} className="mt-3 w-full text-sm underline underline-offset-4 opacity-60 hover:opacity-100">
          Scan again
        </button>
      </aside>
    );
  }
}

function Ticker() {
  const items = ["Live try-on", "Fits your shape", "AI body scan", "Zero guesswork", "See it on you", "Fewer returns"];
  const row = items.map((t) => `${t}  ✦  `).join("");
  return (
    <div className="overflow-hidden bg-[var(--acid)] py-2 text-[12px] font-extrabold uppercase tracking-[0.25em] text-black">
      <div className={s.marquee}>
        <span className="whitespace-pre pr-0">{row.repeat(3)}</span>
        <span className="whitespace-pre">{row.repeat(3)}</span>
      </div>
    </div>
  );
}

function Steps({ step, hasProfile, onGo }: { step: Step; hasProfile: boolean; onGo: (s: Step) => void }) {
  const items: [Step, string][] = [["details", "Stats"], ["scan", "Scan"], ["results", "Picks"], ["tryon", "Try on"]];
  const idx = items.findIndex(([st]) => st === step);
  return (
    <ol className="hidden items-center gap-1 rounded-full border border-[var(--line)] p-1 text-sm md:flex">
      {items.map(([st, label], i) => {
        const canGo = st === "details" || ((st === "results" || st === "tryon") && hasProfile);
        return (
          <li key={st}>
            <button
              disabled={!canGo || i === idx}
              onClick={() => onGo(st)}
              className={`rounded-full px-4 py-1.5 font-bold transition ${i === idx ? "bg-[var(--cream)] text-black" : i < idx ? "text-[var(--cream)]" : "text-[var(--muted)]"} ${canGo && i !== idx ? "hover:bg-white/10" : ""}`}
            >
              {label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Tabs({ filter, setFilter, compact }: { filter: Filter; setFilter: (f: Filter) => void; compact?: boolean }) {
  return (
    <div className={`${s.thinScroll} ${compact ? "mt-5" : "mt-8"} -mx-1 flex gap-2 overflow-x-auto px-1 pb-1`}>
      {FILTERS.map((f) => (
        <button
          key={f}
          onClick={() => setFilter(f)}
          className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${filter === f ? "border-[var(--cream)] bg-[var(--cream)] text-black" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--cream)]"}`}
        >
          {f === "all" ? "All" : KIND_LABEL[f]}
        </button>
      ))}
    </div>
  );
}

function ProductCard({ g, fits, size, onTry }: { g: Garment; fits: boolean; size: string; onTry: () => void }) {
  return (
    <button onClick={onTry} className="group flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--ink-2)] text-left transition hover:-translate-y-1 hover:border-[var(--acid)]/50">
      <div className="relative grid aspect-[4/5] place-items-center overflow-hidden bg-[#ebe5da] p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.image} alt={g.name} loading="lazy" className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105" />
        {fits && <span className="absolute left-4 top-4 rounded-full bg-black px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--acid)]">✦ Fits your shape</span>}
        <span className="absolute bottom-4 right-4 translate-y-2 rounded-full bg-[var(--acid)] px-4 py-2 text-sm font-extrabold text-black opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
          Try on →
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-tight">{g.name}</h3>
          <span className={`${serif.className} shrink-0 text-xl italic`}>{inr(g.price)}</span>
        </div>
        {fits && <p className="mt-2 text-sm leading-snug text-[var(--muted)]">{g.why}</p>}
        <div className="mt-auto flex items-center gap-2 pt-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
          {KIND_LABEL[g.kind]} · Your size <span className="text-[var(--acid)]">{size}</span>
        </div>
      </div>
    </button>
  );
}
