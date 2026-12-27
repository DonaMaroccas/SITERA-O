import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { type Product, dealLabel, isBulk, money } from "./catalog";
import { Modal } from "./ui";
import { read, write } from "./api";
import { additions, shopClock, mood } from "./mascotLife";
import { paint } from "./snoopy.js";
import "./mascot.css";
const scenes = [
  "Acenar",
  "Descansar",
  "Espiar",
  "Comemorar",
  "Voar",
  "Dormir",
  "Curioso",
  "Dançar",
  "Carinho",
  "Triste",
  "Olhos de dinheiro",
  "Carregando a caixa",
  "No celular",
  "Petisco",
  "Banho",
  "Veterinário",
  "Festa com balões",
  "Espirro",
  ...additions,
];
const outfits = [
  "Terno",
  "Praia",
  "Pijama",
  "Natal",
  "Aviador",
  "Chef",
  "Astronauta",
  "Clássico",
  "Bruxinho",
  "Festa junina",
  "Carnaval",
];
function Scene({
  index,
  outfit,
  paused = false,
  count = 0,
}: {
  index: number;
  outfit: number;
  paused?: boolean;
  count?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ index, elapsed: 0 });
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    if (clock.current.index !== index) clock.current = { index, elapsed: 0 };
    let last = performance.now(),
      frame = 0;
    function draw(now: number) {
      clock.current.elapsed += Math.min(100, now - last) / 1000;
      last = now;
      paint(ctx, index, clock.current.elapsed, outfit, count, gaze.x, gaze.y);
      if (!paused) frame = requestAnimationFrame(draw);
    }
    const gaze = { x: 0, y: 0 };
    function look(e: PointerEvent) {
      const r = canvas.getBoundingClientRect();
      gaze.x = Math.tanh((e.clientX - r.left - r.width * 0.5) / 140);
      gaze.y = Math.tanh((e.clientY - r.top - r.height * 0.35) / 140);
    }
    if (!paused) window.addEventListener("pointermove", look);
    draw(last);
    return () => {
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, [index, paused, outfit, count]);
  return (
    <canvas ref={ref} width={640} height={480} aria-label={scenes[index]} />
  );
}
export function Mascot({
  reaction,
  products,
  count,
  savings,
  coupon,
  birthdays,
  recover,
}: {
  reaction: { id: number; scene: number };
  products: Product[];
  count: number;
  savings: number;
  coupon?: string;
  birthdays: string;
  recover: boolean;
}) {
  const [clock, tick] = useState(shopClock);
  useEffect(() => {
    const timer = setInterval(() => tick(shopClock()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [wardrobe, openWardrobe] = useState(false);
  const [chosen, dress] = useState(() => read("snoopyOutfit", -1));
  const [override, setOverride] = useState(() => read("outfitDay", ""));
  const outfit =
    clock.holiday >= 0 && override !== clock.date ? clock.holiday : chosen;
  const [holding, hold] = useState(false);
  const taps = useRef({ n: 0, timer: 0 });
  const counter = useRef(0);
  const pending = useRef<number[]>([]);
  const play = (scene: number, ...after: number[]) => {
    if (reduced) return;
    pending.current = after;
    setActive({ id: --counter.current, scene });
  };
  const lastPet = useRef(0);
  const shownBirthday = useRef("");
  useEffect(() => () => clearTimeout(taps.current.timer), []);
  const [active, setActive] = useState<typeof reaction | null>(null);
  const [asleep, sleep] = useState(false);
  const [tip, next] = useState(-1);
  const [reduced, reduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const sprite = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    px: number;
    py: number;
    moved: boolean;
    start: number;
    distance: number;
    lastX: number;
    lastY: number;
    strokes: number;
    direction: number;
    head: boolean;
  } | null>(null);

  const [pos, setPos] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem("dogPosition") || "null");
      if (!recover && Number.isFinite(p?.x) && Number.isFinite(p?.y))
        return { x: Number(p.x), y: Number(p.y) };
    } catch {}
    return { x: 8, y: innerHeight - 210 };
  });
  function move(x: number, y: number, save = false) {
    const el = sprite.current;
    const point = {
      x: Math.max(0, Math.min(x, innerWidth - (el?.offsetWidth || 120))),
      y: Math.max(0, Math.min(y, innerHeight - (el?.offsetHeight || 90))),
    };
    setPos(point);
    if (save)
      try {
        localStorage.setItem("dogPosition", JSON.stringify(point));
      } catch {}
  }
  useEffect(() => {
    const resize = () =>
      setPos((p) => ({
        x: Math.max(0, Math.min(p.x, innerWidth - sprite.current!.offsetWidth)),
        y: Math.max(
          0,
          Math.min(p.y, innerHeight - sprite.current!.offsetHeight),
        ),
      }));
    if (recover) move(8, innerHeight - 210, true);
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const frozen = reduced;
  const current =
    holding && !frozen ? 19 : (active?.scene ?? (asleep && !wardrobe ? 5 : 1));
  const temperament = mood(current, count);
  const activity = useRef(0);
  const idleIndex = useRef(0);
  useEffect(() => {
    if (frozen || wardrobe || holding) return;
    const { hour } = clock;
    const list = [25, 48, 27, 29, 31, 32, 33, 49, 50, 52, 28, 26, 45, 44];
    if (hour >= 5 && hour < 12) list.splice(2, 0, 30);
    if (products.length) list.splice(1, 0, 34, 51);
    if (coupon) list.splice(3, 0, 38);
    const timer = setInterval(() => {
      if (
        active ||
        asleep ||
        document.hidden ||
        document.querySelector("dialog[open]") ||
        Date.now() - activity.current < 5500
      )
        return;
      play(list[idleIndex.current++ % list.length]);
    }, 8500);
    return () => clearInterval(timer);
  }, [
    frozen,
    wardrobe,
    holding,
    active,
    asleep,
    clock,
    products.length,
    coupon,
  ]);
  useEffect(() => {
    if (document.querySelector("dialog[open]")) return;
    const id = setTimeout(() => {
      if (!counter.current && !seen.current && !drag.current)
        play(
          clock.holiday >= 0
            ? 47
            : clock.hour < 5 || clock.hour >= 19
              ? 43
              : clock.hour < 12
                ? 42
                : 0,
        );
    }, 350);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!birthdays || shownBirthday.current === birthdays || active || wardrobe)
      return;
    const id = setTimeout(() => {
      shownBirthday.current = birthdays;
      play(46);
    }, 850);
    return () => clearTimeout(id);
  }, [birthdays, active, wardrobe]);
  const seen = useRef(reaction.id);
  useEffect(() => {
    if (seen.current === reaction.id) return;
    seen.current = reaction.id;
    if (frozen || wardrobe) return;
    if (reaction.scene === 0) next((n) => n + 1);
    activity.current = Date.now();
    pending.current =
      reaction.scene === 3
        ? [35, ...(savings ? [36] : [])]
        : reaction.scene === 0 && products.length
          ? [34, 51]
          : reaction.scene === 7 && coupon
            ? [38]
            : [];
    setActive(reaction);
  }, [reaction, frozen, wardrobe]);
  useEffect(() => {
    if (!active) return;
    const el = sprite.current!;
    // A modal cart is in the browser top layer. Raise the original sprite there too.
    const frame = requestAnimationFrame(() => {
      if (
        !wardrobe &&
        document.querySelector("dialog[open]") &&
        el.showPopover
      ) {
        el.popover = "manual";
        el.showPopover();
      }
    });
    let timer: number;
    function scheduleEnd() {
      clearTimeout(timer);
      if (!document.hidden)
        timer = window.setTimeout(
          () => {
            const scene = pending.current.shift();
            if (scene === undefined) setActive(null);
            else setActive({ id: --counter.current, scene });
          },
          active?.scene === 3
            ? 1960
            : active?.scene === 20
              ? 1350
              : active?.scene === 35
                ? 2100
                : active?.scene === 38
                  ? 4800
                  : 3000,
        );
    }
    scheduleEnd();
    document.addEventListener("visibilitychange", scheduleEnd);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", scheduleEnd);
      clearTimeout(timer);
      if (el.hasAttribute("popover")) {
        el.hidePopover();
        el.removeAttribute("popover");
      }
    };
  }, [active]);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => reduce(q.matches);

    q.addEventListener("change", sync);

    return () => {
      q.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    if (reduced || wardrobe) return;
    let timer: number;
    const reset = () => {
      sleep(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => sleep(true), 45000);
    };
    const events = ["pointerdown", "keydown", "scroll", "pointermove"];
    events.forEach((name) =>
      window.addEventListener(name, reset, { passive: true }),
    );
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [reduced, wardrobe]);
  const message =
    current === 36 && savings
      ? "Economia nos produtos · " + money(savings)
      : current === 38 && coupon
        ? "Cupom disponível · " + coupon
        : current === 46 && birthdays
          ? "Parabéns, " + birthdays + "!"
          : current === 42
            ? "Bom dia!"
            : current === 43
              ? "Boa noite!"
              : current === 47
                ? "Dia de festa!"
                : current === 35 && count
                  ? count +
                    (count === 1 ? " item no carrinho" : " itens no carrinho")
                  : "";
  const p = products[Math.max(0, tip) % products.length];
  const price = p?.offer
    ? dealLabel({ ...p, tiers: [p.offer] })
    : p
      ? money(p.price) + (isBulk(p) ? "/kg" : "")
      : "";
  return (
    <>
      {wardrobe &&
        createPortal(
          <Modal
            title="Guarda-roupa do Snoopy"
            close={() => openWardrobe(false)}
          >
            <div className="snoopy-closet">
              {outfits.map((label, n) => {
                const code = n === 7 ? -1 : n;
                return (
                  <button
                    key={label}
                    aria-label={label}
                    aria-pressed={code === outfit}
                    onClick={() => {
                      dress(code);
                      setOverride(clock.date);
                      write("outfitDay", clock.date);
                      write("snoopyOutfit", code);
                      openWardrobe(false);
                    }}
                  >
                    <Scene paused index={1} outfit={code} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </Modal>,
          document.body,
        )}
      {createPortal(
        <div
          data-humor={temperament}
          ref={sprite}
          style={{ left: pos.x, top: pos.y }}
          className={
            "snoopy-stay scene-" +
            current +
            (pos.x + 75 > innerWidth / 2 ? " leftward" : "") +
            (pos.y < 130 ? " below" : "")
          }
        >
          <button
            type="button"
            aria-label="Arrastar Snoopy ou tocar para trocar a roupa"
            title={temperament + " · Arraste ou toque para trocar a roupa"}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                ...pos,
                px: e.clientX,
                py: e.clientY,
                moved: false,
                start: performance.now(),
                distance: 0,
                lastX: e.clientX,
                lastY: e.clientY,
                direction: 0,
                strokes: 0,
                head:
                  e.nativeEvent.offsetY < e.currentTarget.offsetHeight * 0.62,
              };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) {
                if (
                  e.pointerType === "mouse" &&
                  e.nativeEvent.offsetY < e.currentTarget.offsetHeight * 0.58 &&
                  Math.abs(e.movementX) > 2 &&
                  Math.abs(e.movementX) < 35 &&
                  Date.now() - lastPet.current > 3200
                ) {
                  lastPet.current = Date.now();
                  play(18);
                }
                return;
              }
              const delta = e.clientX - d.lastX;
              if (Math.abs(delta) > 2) {
                if (d.direction && Math.sign(delta) !== d.direction)
                  d.strokes++;
                d.direction = Math.sign(delta);
              }
              d.distance += Math.hypot(delta, e.clientY - d.lastY);
              d.lastX = e.clientX;
              d.lastY = e.clientY;
              const dx = e.clientX - d.px,
                dy = e.clientY - d.py;
              if (d.moved || Math.hypot(dx, dy) > 4) {
                d.moved = true;
                hold(true);
                clearTimeout(taps.current.timer);
                taps.current.n = 0;
                move(d.x + dx, d.y + dy);
              }
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              hold(false);
              if (d?.moved) {
                const dx = e.clientX - d.px,
                  dy = e.clientY - d.py;
                if (d.head && d.strokes >= 1 && Math.hypot(dx, dy) < 28) {
                  move(d.x, d.y, true);
                  play(18);
                } else {
                  move(d.x + dx, d.y + dy, true);
                  if (
                    d.distance > 145 &&
                    d.distance / (performance.now() - d.start) > 0.85
                  )
                    play(21, 20);
                  else play(20);
                }
              }
            }}
            onPointerCancel={() => {
              hold(false);
              drag.current = null;
            }}
            onClick={(e) => {
              if (e.detail === 0 || !drag.current?.moved) {
                const state = taps.current;
                clearTimeout(state.timer);
                if (e.detail === 0) {
                  openWardrobe(true);
                  state.n = 0;
                } else {
                  state.n++;
                  if (state.n > 1) play(state.n === 2 ? 23 : 24);
                  state.timer = window.setTimeout(() => {
                    if (state.n === 1) {
                      pending.current = [];
                      setActive(null);
                      openWardrobe(true);
                    }
                    state.n = 0;
                  }, 315);
                }
              }
              drag.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                move(
                  pos.x + ({ ArrowLeft: -12, ArrowRight: 12 }[e.key] || 0),
                  pos.y + ({ ArrowUp: -12, ArrowDown: 12 }[e.key] || 0),
                  true,
                );
              }
            }}
          >
            <Scene
              key={active?.id || 0}
              index={current}
              count={count}
              outfit={outfit}
              paused={frozen}
            />
          </button>
          {message && !frozen && (
            <div className="snoopy-speech">
              <b>{message}</b>
            </div>
          )}
          {[0, 34, 51].includes(current) && p && !frozen && (
            <div className="snoopy-speech">
              <b>
                {p.kind === "kits" ? "Olha esse kit!" : "Achei uma oferta!"}
              </b>
              <span>
                {p.name} · {price}
              </span>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
