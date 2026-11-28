"use client";
// Tinder-style swipe for clothes: left = never show again, right = add to cart.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Style } from "./data/catalog";
import { pieceById, piecesFor, type Piece } from "./data/looks";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function Swipe({
  style,
  picker,
  cart,
  passed,
  onPass,
  onLike,
  onRemove,
  onReset,
  onCheckout,
  serifClass,
}: {
  style: Style;
  picker: ReactNode;
  cart: string[];
  passed: string[];
  onPass: (id: string) => void;
  onLike: (id: string) => void;
  onRemove: (id: string) => void;
  onReset: () => void;
  onCheckout: () => void;
  serifClass: string;
}) {
  const deck = piecesFor(style).filter((p) => !passed.includes(p.id) && !cart.includes(p.id));
  const top = deck[0];
  const next = deck[1];
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<0 | 1 | -1>(0);
  const start = useRef<number | null>(null);

  const decide = (dir: 1 | -1) => {
    if (!top || leaving) return;
    setLeaving(dir);
    setTimeout(() => {
      if (dir > 0) onLike(top.id);
      else onPass(top.id);
      setLeaving(0);
      setDx(0);
    }, 260);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") decide(1);
      if (e.key === "ArrowLeft") decide(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const offset = leaving ? leaving * 700 : dx;
  const cartPieces = cart.map((id) => pieceById.get(id)).filter(Boolean) as Piece[];
  const total = cartPieces.reduce((s, p) => s + p.price, 0);

  return (
    <main className="mx-auto grid max-w-[1300px] gap-8 px-5 pb-16 md:px-10 lg:grid-cols-[1fr_380px]">
      <section className="flex flex-col items-center">
        <h2 className="self-start text-5xl font-extrabold tracking-[-0.03em]">
          Swipe your <span className={`${serifClass} font-normal italic text-[var(--acid)]`}>style</span>
        </h2>
        <p className="mt-2 self-start text-[var(--muted)]">Right to add to cart. Left and it&apos;s gone for good.</p>
        <div className="mt-4 w-full max-w-[380px] self-start">{picker}</div>

        <div className="relative mt-8 h-[540px] w-full max-w-[400px]">
          {!top && (
            <div className="grid h-full place-items-center rounded-[32px] border border-dashed border-[var(--line)] p-8 text-center">
              <div>
                <p className={`${serifClass} text-4xl italic`}>That&apos;s everything.</p>
                <p className="mt-2 text-[var(--muted)]">Check your cart, or bring back what you passed.</p>
                <button onClick={onReset} className="mt-6 rounded-full border border-[var(--line)] px-5 py-3 font-bold hover:bg-white/5">
                  Show passed items again
                </button>
              </div>
            </div>
          )}
          {next && <Card piece={next} className="scale-[0.94] opacity-60" serifClass={serifClass} />}
          {top && (
            <div
              className="absolute inset-0 touch-none select-none"
              style={{
                transform: `translateX(${offset}px) rotate(${offset / 18}deg)`,
                transition: start.current === null ? "transform 0.26s ease" : "none",
                cursor: "grab",
              }}
              onPointerDown={(e) => {
                start.current = e.clientX;
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (start.current !== null) setDx(e.clientX - start.current);
              }}
              onPointerUp={() => {
                const d = dx;
                start.current = null;
                if (Math.abs(d) > 110) decide(d > 0 ? 1 : -1);
                else setDx(0);
              }}
            >
              <Card piece={top} serifClass={serifClass} />
              <span
                className="absolute left-6 top-8 -rotate-12 rounded-xl border-4 border-[var(--acid)] px-3 py-1 text-3xl font-extrabold text-[var(--acid)]"
                style={{ opacity: Math.max(0, Math.min(1, offset / 120)) }}
              >
                WANT
              </span>
              <span
                className="absolute right-6 top-8 rotate-12 rounded-xl border-4 border-[var(--pink)] px-3 py-1 text-3xl font-extrabold text-[var(--pink)]"
                style={{ opacity: Math.max(0, Math.min(1, -offset / 120)) }}
              >
                NOPE
              </span>
            </div>
          )}
        </div>

        {top && (
          <div className="mt-6 flex items-center gap-6">
            <button onClick={() => decide(-1)} aria-label="Pass" className="grid h-16 w-16 place-items-center rounded-full border-2 border-[var(--pink)] text-2xl text-[var(--pink)] transition hover:bg-[var(--pink)] hover:text-black">
              ✕
            </button>
            <span className="text-sm text-[var(--muted)]">{deck.length} left · ← →</span>
            <button onClick={() => decide(1)} aria-label="Add to cart" className="grid h-16 w-16 place-items-center rounded-full bg-[var(--acid)] text-2xl text-black transition hover:scale-105">
              ♥
            </button>
          </div>
        )}
      </section>

      <aside className="h-fit rounded-[32px] border border-[var(--line)] bg-[var(--ink-2)] p-6 lg:sticky lg:top-6">
        <div className="flex items-baseline justify-between">
          <h3 className="text-2xl font-extrabold">Your cart</h3>
          <span className="text-sm text-[var(--muted)]">{cartPieces.length} items</span>
        </div>
        {cartPieces.length === 0 ? (
          <p className="mt-6 text-[var(--muted)]">Swipe right on something you love.</p>
        ) : (
          <ul className="mt-5 max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {cartPieces.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <div className="grid h-16 w-14 shrink-0 place-items-center rounded-xl bg-[#ebe5da] p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{p.name}</div>
                  <div className="text-sm text-[var(--muted)]">{p.type} · {inr(p.price)}</div>
                </div>
                <button onClick={() => onRemove(p.id)} aria-label={`Remove ${p.name}`} className="px-2 text-[var(--muted)] hover:text-[var(--cream)]">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex items-baseline justify-between border-t border-[var(--line)] pt-4">
          <span className="text-[var(--muted)]">Total</span>
          <span className={`${serifClass} text-3xl italic`}>{inr(total)}</span>
        </div>
        <button
          disabled={!cartPieces.length}
          onClick={onCheckout}
          className="mt-4 w-full rounded-full bg-[var(--acid)] py-4 text-lg font-extrabold text-black transition hover:brightness-110 disabled:opacity-30"
        >
          Checkout
        </button>
      </aside>
    </main>
  );
}

function Card({ piece, className = "", serifClass }: { piece: Piece; className?: string; serifClass: string }) {
  return (
    <div className={`absolute inset-0 flex flex-col overflow-hidden rounded-[32px] bg-[var(--ink-2)] shadow-2xl ring-1 ring-[var(--line)] ${className}`}>
      <div className="grid flex-1 place-items-center bg-[#ebe5da] p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={piece.image} alt={piece.name} draggable={false} className="max-h-full max-w-full object-contain" />
      </div>
      <div className="flex items-end justify-between gap-3 p-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">{piece.type}</div>
          <div className="text-xl font-extrabold leading-tight">{piece.name}</div>
        </div>
        <div className={`${serifClass} shrink-0 text-2xl italic`}>{inr(piece.price)}</div>
      </div>
    </div>
  );
}
