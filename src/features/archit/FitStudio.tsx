"use client";
// Archit's feature: body scan -> complete looks for your shape -> live fitting room,
// plus a swipe-to-shop deck with a cart.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { catalog, IMAGE_CREDIT, type Garment, type Style } from "./data/catalog";
import { lookPrice, looks, pieceById, rankLooks, type Look } from "./data/looks";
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
import Swipe from "./Swipe";
import s from "./studio.module.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const ui = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "500", "700", "800"] });

type Step = "details" | "scan" | "results" | "tryon" | "swipe";
type ScanStatus = "loading" | "step-back" | "measuring";

const SAMPLES_NEEDED = 40;
const ACID = "#d7ff3a";
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
function cmToFeet(cm: number) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}

function useStoredList(key: string): [string[], (next: string[]) => void] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setList(JSON.parse(raw));
    } catch {}
  }, [key]);
  const save = useCallback(
    (next: string[]) => {
      setList(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
    },
    [key],
  );
  return [list, save];
}

export default function FitStudio() {
  const [step, setStep] = useState<Step>("details");
  const [height, setHeight] = useState("175");
  const [weight, setWeight] = useState("70");
  const [style, setStyle] = useState<Style>("all");
  const [stylePicked, setStylePicked] = useState(false);
  const [profile, setProfile] = useState<BodyProfile | null>(null);
  const [lookId, setLookId] = useState<string>(looks[0].id);
  const [scanStatus, setScanStatus] = useState<ScanStatus>("loading");
  const [progress, setProgress] = useState(0);
  const [bodyInFrame, setBodyInFrame] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fit, setFit] = useState<"slim" | "regular" | "oversized">("regular");
  const fitRef = useRef(1);
  fitRef.current = fit === "slim" ? 0.9 : fit === "oversized" ? 1.15 : 1;
  const [cart, setCart] = useStoredList("fashiom:cart");
  const [passed, setPassed] = useStoredList("fashiom:passed");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const samplesRef = useRef<ScanSample[]>([]);
  const liveRef = useRef<Garment[]>([]);
  const stepRef = useRef<Step>(step);
  const detailsRef = useRef<{ h: number; w: number; style: Style }>({ h: 175, w: 70, style: "all" });
  const rendererRef = useRef<TryOnRenderer | null>(null);

  stepRef.current = step;
  const look = looks.find((l) => l.id === lookId) ?? looks[0];
  // Pieces drawn live in the mirror, innermost first (e.g. hoodie, then jacket).
  liveRef.current = look.live.map((id) => catalog.find((g) => g.id === id)).filter((g): g is Garment => !!g);

  const h = Number(height);
  const w = Number(weight);
  const detailsValid = h >= 120 && h <= 230 && w >= 30 && w <= 250;
  const canStart = detailsValid && stylePicked;

  const ranked = useMemo(() => rankLooks(profile?.shape, style), [profile, style]);
  const orderedLooks = useMemo(() => [...ranked.best, ...ranked.more], [ranked]);
  useEffect(() => {
    if (orderedLooks.length && !orderedLooks.some((l) => l.id === lookId)) setLookId(orderedLooks[0].id);
  }, [orderedLooks, lookId]);

  // Switching menswear/womenswear re-runs sizing and body type with that size chart.
  const changeStyle = (next: Style) => {
    setStyle(next);
    detailsRef.current = { ...detailsRef.current, style: next };
    if (profile) setProfile(buildProfile(profile.heightCm, profile.weightKg, profile.scanned ? samplesRef.current : [], next));
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };
  const addToCart = (ids: string[]) => {
    const next = [...cart, ...ids.filter((id) => !cart.includes(id))];
    setCart(next);
    showToast(ids.length > 1 ? "Look added to cart" : "Added to cart");
  };

  useEffect(() => {
    loadPoseLandmarker().catch(() => {});
    preloadGarments(catalog);
  }, []);

  const cameraOn = step === "scan" || step === "tryon";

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
    const p = buildProfile(detailsRef.current.h, detailsRef.current.w, samples, detailsRef.current.style);
    setProfile(p);
    const best = rankLooks(p.shape, detailsRef.current.style).best[0];
    if (best) setLookId(best.id);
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
        if (inFrame && points) {
          const pts: Point[] = points;
          // One garment at a time so shirts never overlap; the only exception is a
          // jacket over a dress (the skirt shows below the jacket).
          const layers = liveRef.current;
          const outer = layers[layers.length - 1];
          const toDraw = layers.length > 1 && layers[0].kind === "dress" ? [layers[0], outer] : outer ? [outer] : [];
          toDraw.forEach((g) => {
            const img = garmentImage(g);
            if (img) renderer.render(ctx, video, vw, vh, pts, g, img, fitRef.current);
          });
        }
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

  const cycleLook = useCallback(
    (dir: 1 | -1) => {
      const i = orderedLooks.findIndex((l) => l.id === lookId);
      const next = orderedLooks[(i + dir + orderedLooks.length) % orderedLooks.length];
      if (next) setLookId(next.id);
    },
    [orderedLooks, lookId],
  );

  // Arrow keys switch looks in the fitting room (handy while presenting).
  useEffect(() => {
    if (step !== "tryon") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") cycleLook(1);
      if (e.key === "ArrowLeft") cycleLook(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, cycleLook]);

  const startScan = () => {
    detailsRef.current = { h, w, style };
    samplesRef.current = [];
    setProgress(0);
    setScanStatus("loading");
    setStep("scan");
  };
  const skipScan = () => {
    detailsRef.current = { h, w, style };
    finishScan([]);
  };
  const tryLook = (id: string) => {
    setLookId(id);
    setBodyInFrame(false);
    setStep("tryon");
  };
  const snapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `fashiom-${look.id}.png`;
    a.click();
    setFlash(true);
    setTimeout(() => setFlash(false), 220);
  };

  return (
    <div className={`${s.root} ${ui.className}`}>
      <header className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-6 md:px-10">
        <button onClick={() => setStep("details")} aria-label="Enquiné home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/archit/brand/enquine-logo.png" alt="Enquiné" className="h-14 w-auto md:h-16" />
        </button>
        <nav className="flex items-center gap-1 rounded-full border border-[var(--line)] p-1 text-sm font-bold">
          {(
            [
              ["details", "Fit"],
              ["results", "Looks"],
              ["tryon", "Mirror"],
              ["swipe", `Swipe${cart.length ? ` · ${cart.length}` : ""}`],
            ] as [Step, string][]
          ).map(([st, label]) => {
            const active = step === st || (st === "details" && step === "scan");
            const enabled = st === "details" || st === "swipe" || !!profile;
            return (
              <button
                key={st}
                disabled={!enabled}
                onClick={() => setStep(st)}
                className={`rounded-full px-4 py-1.5 transition ${active ? "bg-[var(--cream)] text-black" : enabled ? "text-[var(--cream)] hover:bg-white/10" : "text-[var(--muted)]/50"}`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <video ref={videoRef} className="hidden" playsInline muted />

      {step === "details" && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1400px] items-center gap-14 px-5 pb-20 pt-4 md:px-10 lg:grid-cols-[1.2fr_1fr] lg:pt-12`}>
          <section>
            <h1 className="text-[clamp(56px,8vw,128px)] font-extrabold leading-[0.88] tracking-[-0.04em]">
              Try it <span className={`${serif.className} font-normal italic text-[var(--acid)]`}>on.</span>
              <br />
              Before you <span className={`${serif.className} font-normal italic`}>buy</span> it.
            </h1>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-[var(--muted)]">
              Wrong fit is the #1 reason clothes get sent back. We scan your body, style complete Gen Z looks for
              your shape and your style, and let you see them on you, live.
            </p>
          </section>

          <form
            className="rounded-[36px] border border-[var(--line)] bg-[var(--ink-2)] p-8 md:p-10"
            onSubmit={(e) => {
              e.preventDefault();
              if (canStart) startScan();
            }}
          >
            <h2 className={`${serif.className} text-4xl italic`}>Let&apos;s get your fit.</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Your height is the ruler the camera measures you with.</p>
            <div className="mt-7">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">First, are you…</span>
              <StylePicker
                value={stylePicked ? style : null}
                onChange={(v) => {
                  setStyle(v);
                  setStylePicked(true);
                }}
              />
            </div>
            <label className="mt-7 block">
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
            {detailsValid && !stylePicked && <p className="mt-4 text-sm text-[var(--muted)]">Pick Female or Male above so we style looks for you.</p>}
            <button
              type="submit"
              disabled={!canStart}
              className="group mt-10 flex w-full items-center justify-between rounded-full bg-[var(--acid)] py-2 pl-8 pr-2 text-lg font-extrabold text-black transition hover:brightness-110 disabled:opacity-40"
            >
              Scan my body
              <span className="grid h-12 w-12 place-items-center rounded-full bg-black text-[var(--acid)] transition group-hover:translate-x-1">→</span>
            </button>
            <button type="button" disabled={!canStart} onClick={skipScan} className="mt-4 w-full text-sm text-[var(--muted)] hover:text-[var(--cream)] disabled:opacity-40">
              No room to stand back? Skip the scan
            </button>
          </form>
        </main>
      )}

      {step === "scan" && (
        <main className={`${s.fadeUp} mx-auto max-w-[1400px] px-4 pb-10 md:px-10`}>
          <div className="relative overflow-hidden rounded-[36px] bg-black" style={{ aspectRatio: "16 / 9" }}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            {scanStatus !== "loading" && !cameraError && <div className={s.scanline} />}
            <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-6">
              <div className="rounded-full bg-black/70 px-6 py-3 text-center text-lg font-bold backdrop-blur-md">
                {cameraError ??
                  (scanStatus === "loading"
                    ? "Warming up the scanner…"
                    : scanStatus === "step-back"
                      ? "Step back: head to toe in frame"
                      : "Hold still, measuring…")}
              </div>
            </div>
            <div className="absolute inset-x-8 bottom-8 flex items-end justify-between gap-6">
              <div className={`${serif.className} text-7xl italic leading-none md:text-8xl`} style={{ color: ACID }}>
                {Math.round(progress * 100)}%
              </div>
              <button onClick={skipScan} className="rounded-full border border-white/25 bg-black/50 px-5 py-3 text-sm font-bold backdrop-blur hover:bg-black/80">
                Skip scan →
              </button>
            </div>
          </div>
        </main>
      )}

      {step === "results" && profile && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1400px] gap-10 px-5 pb-20 md:px-10 lg:grid-cols-[340px_1fr]`}>
          <FitId profile={profile} style={style} onRescan={() => setStep("details")} />
          <section>
            <h2 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.03em] md:text-6xl">
              Looks for <span className={`${serif.className} font-normal italic text-[var(--acid)]`}>your</span> shape
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[var(--muted)]">Complete outfits picked for a {SHAPE_INFO[profile.shape].name.toLowerCase()} frame. Tap one to see it on you.</p>
              <div className="w-full max-w-[380px]">
                <StylePicker value={style} onChange={changeStyle} />
              </div>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {ranked.best.map((l) => (
                <LookCard key={l.id} look={l} size={profile.size} onTry={() => tryLook(l.id)} onAdd={() => addToCart(l.items)} featured />
              ))}
            </div>
            <h3 className="mt-14 text-xl font-bold text-[var(--muted)]">More looks</h3>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {ranked.more.map((l) => (
                <LookCard key={l.id} look={l} size={profile.size} onTry={() => tryLook(l.id)} onAdd={() => addToCart(l.items)} />
              ))}
            </div>
            <p className="mt-12 text-xs text-[var(--muted)]/60">{IMAGE_CREDIT}</p>
          </section>
        </main>
      )}

      {step === "tryon" && (
        <main className={`${s.fadeUp} mx-auto grid max-w-[1600px] gap-5 px-4 pb-8 md:px-8 lg:grid-cols-[1fr_380px]`}>
          <div className="relative self-start overflow-hidden rounded-[36px] bg-black" style={{ aspectRatio: "16 / 9" }}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            {flash && <div className="absolute inset-0 bg-white/80" />}
            {(cameraError || !bodyInFrame) && (
              <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center px-6">
                <div className="rounded-full bg-black/70 px-6 py-3 text-lg font-bold backdrop-blur-md">
                  {cameraError ?? "Face the camera, arms relaxed"}
                </div>
              </div>
            )}
            <button onClick={() => cycleLook(-1)} aria-label="Previous look" className="absolute left-4 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-2xl backdrop-blur-md transition hover:bg-[var(--acid)] hover:text-black">
              ←
            </button>
            <button onClick={() => cycleLook(1)} aria-label="Next look" className="absolute right-4 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-2xl backdrop-blur-md transition hover:bg-[var(--acid)] hover:text-black">
              →
            </button>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/80 to-transparent px-7 pb-6 pt-16">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--acid)]">{look.vibe}</div>
                <div className={`${serif.className} text-5xl italic leading-tight`}>{look.name}</div>
              </div>
              <div className="flex shrink-0 rounded-full bg-black/60 p-1 text-sm font-bold backdrop-blur-md">
                {(["slim", "regular", "oversized"] as const).map((f) => (
                  <button key={f} onClick={() => setFit(f)} className={`rounded-full px-3 py-1.5 capitalize transition ${fit === f ? "bg-[var(--acid)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <aside className="flex flex-col rounded-[36px] border border-[var(--line)] bg-[var(--ink-2)] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">The full look</p>
            <ul className="mt-4 space-y-3">
              {look.items.map((id) => {
                const p = pieceById.get(id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-3">
                    <div className="grid h-16 w-14 shrink-0 place-items-center rounded-xl bg-[#ebe5da] p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image} alt="" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{p.name}</div>
                      <div className="text-sm text-[var(--muted)]">
                        {p.type} · {inr(p.price)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 text-sm leading-snug text-[var(--muted)]">{look.why}</p>
            <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4">
              <span className="text-sm text-[var(--muted)]">
                Your size <b className="text-[var(--acid)]">{profile?.size ?? "M"}</b>
              </span>
              <span className={`${serif.className} text-3xl italic`}>{inr(lookPrice(look))}</span>
            </div>
            <button onClick={() => addToCart(look.items)} className="mt-4 rounded-full bg-[var(--acid)] py-4 text-lg font-extrabold text-black transition hover:brightness-110">
              Add the look to cart
            </button>
            <button onClick={snapshot} className="mt-2 rounded-full border border-[var(--line)] py-3 font-bold hover:bg-white/5">
              Save photo
            </button>
            <p className="mt-auto pt-5 text-center text-xs text-[var(--muted)]">← → to switch looks</p>
          </aside>
        </main>
      )}

      {step === "swipe" && (
        <Swipe
          style={style}
          picker={<StylePicker value={style} onChange={changeStyle} />}
          cart={cart}
          passed={passed}
          serifClass={serif.className}
          onPass={(id) => setPassed([...passed, id])}
          onLike={(id) => setCart([...cart, id])}
          onRemove={(id) => setCart(cart.filter((c) => c !== id))}
          onReset={() => setPassed([])}
          onCheckout={() => {
            setCart([]);
            showToast("Order placed ✓");
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--acid)] px-6 py-3 font-extrabold text-black shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

const STYLE_LABEL: Record<Style, string> = { women: "Female", men: "Male", all: "All" };

function StylePicker({ value, onChange }: { value: Style | null; onChange: (s: Style) => void }) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-1 rounded-full border border-[var(--line)] p-1">
      {(["women", "men", "all"] as Style[]).map((st) => (
        <button
          key={st}
          type="button"
          onClick={() => onChange(st)}
          aria-pressed={value === st}
          className={`rounded-full py-2 text-sm font-bold transition ${value === st ? "bg-[var(--cream)] text-black" : "text-[var(--muted)] hover:text-[var(--cream)]"}`}
        >
          {STYLE_LABEL[st]}
        </button>
      ))}
    </div>
  );
}

function FitId({ profile, style, onRescan }: { profile: BodyProfile; style: Style; onRescan: () => void }) {
  const info = SHAPE_INFO[profile.shape];
  const stats: [string, string][] = [
    ["Height", `${profile.heightCm} cm`],
    ["Weight", `${profile.weightKg} kg`],
    ["Size", profile.size],
    ["BMI", `${profile.bmi}`],
  ];
  if (profile.shoulderCm) stats.push(["Shoulders", `~${profile.shoulderCm} cm`]);
  if (profile.hipCm) stats.push(["Hips", `~${profile.hipCm} cm`]);
  return (
    <aside className="h-fit rounded-[36px] bg-[var(--cream)] p-7 text-[var(--ink)] lg:sticky lg:top-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] opacity-60">Your body type · {STYLE_LABEL[style]}</p>
      <h2 className={`${serif.className} mt-1 text-6xl italic leading-[0.95]`}>{info.name}</h2>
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
        {info.tips.slice(0, 2).map((t) => (
          <li key={t}>✦ {t}</li>
        ))}
        {profile.scanned && <li>✦ {PROPORTION_TIP[profile.proportion]}</li>}
      </ul>
      <button onClick={onRescan} className="mt-6 text-sm underline underline-offset-4 opacity-60 hover:opacity-100">
        {profile.scanned ? "Scan again" : "Estimate only. Scan for a better fit"}
      </button>
    </aside>
  );
}

function LookCard({ look, size, onTry, onAdd, featured }: { look: Look; size: string; onTry: () => void; onAdd: () => void; featured?: boolean }) {
  const [main, ...rest] = look.items.map((id) => pieceById.get(id)).filter(Boolean) as NonNullable<ReturnType<typeof pieceById.get>>[];
  return (
    <div className="group flex flex-col overflow-hidden rounded-[30px] border border-[var(--line)] bg-[var(--ink-2)] transition hover:-translate-y-1 hover:border-[var(--acid)]/50">
      <button onClick={onTry} className={`relative grid grid-cols-[1.4fr_1fr] grid-rows-1 gap-2 overflow-hidden bg-[#ebe5da] p-4 ${featured ? "h-80" : "h-60"}`}>
        <div className="h-full min-h-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={main.image} alt={main.name} className="h-full w-full object-contain transition duration-500 group-hover:scale-105" />
        </div>
        <div className="flex h-full min-h-0 flex-col gap-2">
          {rest.map((p) => (
            <div key={p.id} className="min-h-0 flex-1 rounded-2xl bg-white/50 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.name} className="h-full w-full object-contain" />
            </div>
          ))}
        </div>
      </button>
      <div className="flex flex-1 flex-col p-5">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[var(--acid)]">{look.vibe}</div>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h3 className={`${serif.className} text-3xl italic leading-none`}>{look.name}</h3>
          <span className="shrink-0 font-bold">{inr(lookPrice(look))}</span>
        </div>
        {featured && <p className="mt-2 text-sm leading-snug text-[var(--muted)]">{look.why}</p>}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <button onClick={onTry} className="flex-1 rounded-full bg-[var(--acid)] py-2.5 text-sm font-extrabold text-black hover:brightness-110">
            Try it on · {size}
          </button>
          <button onClick={onAdd} aria-label={`Add ${look.name} to cart`} className="rounded-full border border-[var(--line)] px-4 py-2.5 text-sm font-bold hover:bg-white/5">
            + Cart
          </button>
        </div>
      </div>
    </div>
  );
}
