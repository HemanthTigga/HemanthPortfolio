import React, { useEffect, useRef } from "react";
import { Fish, MINI_KINDS, Mini, PALETTES, TAU, angDiff, clamp, rand } from "../lib/fish";
import { reducedMotion } from "../lib/motion";
import { rippleFront } from "../lib/themeWave";
import { sfx } from "../lib/sfx";

/* The pond. Two instances:
   · mode="hero": inside the shelf hero. "back" fish swim behind the tapes, small "front" fish over them.
   · mode="page": fixed to the viewport for the rest of the site. "back" fish are behind the content,
     a few small "front" fish drift over it and steer clear of text.
   Interactions: fish shy from the cursor (small ones are curious first), rush to food you click, scatter when the
   shelf slides, and get nudged by the theme ripple. Canvases are pointer-events:none.
   The loop is self-healing: visibility is checked by a watchdog (not only an observer), a stalled loop restarts,
   one bad fish can't stop the rest, and lost canvas contexts are recovered. */
const COUNTS = {
  hero: { back: { desktop: 5, phone: 3 }, front: { desktop: 3, phone: 2 } },
  page: { back: { desktop: 8, phone: 5 }, front: { desktop: 4, phone: 2 } },
};
const MAX_DPR = { hero: 1.5, page: 1 };
const TEXT_SEL = ".sh-top .sh-logo, .sh-top .sh-status, .sh-top .sh-right, .sh-tabs, .sh-caption, .sh-hint, .sh-foot, main p, main h2, main h3, main dt, main dd, main li, main label, main input, main textarea, main button, main a, main svg[role=group], footer";
const INTERACTIVE = "a, button, input, textarea, select, label, summary, svg, canvas, [role=button], [role=group], .sh-tape, .sh-tabs, .sh-detail, .sh-play";

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const norm = (x, y) => {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};

const Pond = ({ mode = "hero" }) => {
  const wrap = useRef(null);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const isPage = mode === "page";

  useEffect(() => {
    if (reducedMotion()) return undefined; // static page: no pond
    const hero = isPage ? null : wrap.current.parentElement;
    const back = backRef.current;
    const front = frontRef.current;
    const bctx = back.getContext("2d");
    const fctx = front.getContext("2d");
    const dpr = Math.min(MAX_DPR[mode], window.devicePixelRatio || 1);
    const root = document.documentElement;

    const world = {
      W: 0, H: 0, time: 0, scrollVel: 0, scrollDy: 0, wake: 0,
      fish: [], pellets: [], rings: [], parts: [], waves: [],
      pointer: { x: -999, y: -999, vx: 0, vy: 0, speed: 0, active: false, t: 0 },
      rects: [], sparks: [],
    };
    if (process.env.NODE_ENV !== "production") (window.__ponds ||= {})[mode] = world; // dev-only hook for tests

    /* ───────── sizing + places fish keep clear of ───────── */
    const sizeOf = () => {
      if (isPage) return [window.innerWidth, window.innerHeight, 0, -window.scrollY];
      const r = hero.getBoundingClientRect();
      return [r.width, r.height, r.left, r.top];
    };
    const collectRects = () => {
      const [W, H, ox, oy] = sizeOf();
      const rects = [];
      if (isPage) {
        let n = 0;
        const sy = window.scrollY;
        document.querySelectorAll(TEXT_SEL).forEach((el) => {
          if (n > 600) return;
          const b = el.getBoundingClientRect();
          if (b.width < 8 || b.height < 8) return;
          rects.push({ x: b.left - 18, y: b.top + sy - 14, w: b.width + 36, h: b.height + 28, kind: "ui" });
          n++;
        });
        const hh = document.getElementById("hero");
        if (hh) { // the open cover in the middle of the hero: small front fish keep off it
          const hb = hh.getBoundingClientRect();
          const Hh = Math.min(H * 0.46, W * 0.31);
          rects.push({ x: W / 2 - Hh * 0.34, y: hb.top + sy + hb.height / 2 - Hh * 0.58, w: Hh * 0.68, h: Hh * 1.16, kind: "cover" });
        }
      } else {
        for (const sel of [".sh-top .sh-logo", ".sh-top .sh-status", ".sh-top .sh-right", ".sh-tabs", ".sh-caption", ".sh-hint", ".sh-foot"]) {
          const el = hero.querySelector(sel);
          if (!el) continue;
          const b = el.getBoundingClientRect();
          rects.push({ x: b.left - ox - 30, y: b.top - oy - 22, w: b.width + 60, h: b.height + 44, kind: "ui" });
        }
        const probe = hero.querySelector(".sh-probe");
        const Hh = probe ? probe.offsetHeight : 300;
        rects.push({ x: W / 2 - Hh * 0.34, y: H / 2 - Hh * 0.58, w: Hh * 0.68, h: Hh * 1.16, kind: "cover" }); // the open cover
      }
      world.rects = rects;
    };
    const measure = () => {
      const [W, H] = sizeOf();
      if (W < 40 || H < 40) return; // ignore transient zero sizes (e.g. while the page is mid-transition)
      world.W = W;
      world.H = isPage ? Math.max(H, document.documentElement.scrollHeight) : H; // the page pond is as tall as the whole page
      world.vh = H;
      for (const c of [back, front]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
        c.style.width = `${W}px`;
        c.style.height = `${H}px`;
      }
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      collectRects();
    };

    const phone = () => window.innerWidth < 768;
    /* Fish come and go: each one swims in from a random edge, wanders for a while, then leaves and is gone
       for a random time. So the pond is never the same twice and never always on screen. */
    const stayFor = () => rand(isPage ? 16 : 14, isPage ? 44 : 38);
    const enterFish = (f) => {
      const { W, H } = world;
      if (isPage) { // the page pond has no edges to come in from: fish simply live somewhere on the page
        f.x = rand(80, W - 80); f.y = rand(80, H - 80); f.a = rand(0, TAU); f.av = 0;
        f.spine.forEach((q, i) => { q.x = f.x - Math.cos(f.a) * f.seg * i; q.y = f.y - Math.sin(f.a) * f.seg * i; });
        f.state = "in"; f.timer = 1e9; f.scare = f.excite = f.wob = 0;
        return;
      }
      const edge = Math.floor(Math.random() * 4);
      const m = 170;
      const x = edge === 0 ? -m : edge === 1 ? W + m : rand(0, W);
      const y = edge === 2 ? -m : edge === 3 ? H + m : rand(0, H);
      f.x = x; f.y = y;
      f.a = Math.atan2(H * rand(0.25, 0.75) - y, W * rand(0.25, 0.75) - x);
      f.av = 0;
      f.spine.forEach((q, i) => { q.x = x - Math.cos(f.a) * f.seg * i; q.y = y - Math.sin(f.a) * f.seg * i; });
      f.state = "enter";
      f.timer = stayFor();
      f.scare = f.excite = f.wob = 0;
    };
    const callBack = () => { // food in the water: hidden fish soon turn up
      for (const f of world.fish) if (f.state === "away") f.timer = Math.min(f.timer, rand(0.4, 3));
    };
    const spawn = () => {
      world.fish = [];
      const f = clamp(world.W / 1440, 0.62, 1.15);
      const nb = COUNTS[mode].back[phone() ? "phone" : "desktop"];
      const nf = COUNTS[mode].front[phone() ? "phone" : "desktop"];
      const types = ["gold", "gold", "red", "pale"];
      const make = (layer, len) => {
        const f = new Fish({ layer, len, type: types[Math.floor(Math.random() * types.length)], x: -400, y: -400, a: 0 });
        world.fish.push(f);
        if (!isPage && Math.random() < 0.45) { f.state = "away"; f.timer = rand(0.5, 12); } // some are elsewhere in the pond
        else enterFish(f);
      };
      for (let i = 0; i < nb; i++) make("back", rand(108, 150) * f);
      for (let i = 0; i < nf; i++) make("front", rand(46, 64) * f);
      // the small, cute species: a few of each kind, half behind the content and half over it
      const nm = isPage ? (phone() ? 6 : 13) : phone() ? 4 : 7;
      for (let i = 0; i < nm; i++) {
        const kind = MINI_KINDS[i % MINI_KINDS.length];
        const m = new Mini({ layer: i % 2 ? "front" : "back", len: rand(30, 44) * f, kind, x: -400, y: -400, a: 0 });
        world.fish.push(m);
        if (!isPage && Math.random() < 0.4) { m.state = "away"; m.timer = rand(0.5, 12); } else enterFish(m);
      }
      if (isPage) { // spread them evenly down the whole page, in a random order, so there is always something to find
        const order = world.fish.map((_, i) => i).sort(() => Math.random() - 0.5);
        order.forEach((fi, k) => {
          const f = world.fish[fi];
          f.y = ((k + rand(0.15, 0.85)) / order.length) * world.H;
          f.spine.forEach((q, i) => { q.x = f.x - Math.cos(f.a) * f.seg * i; q.y = f.y - Math.sin(f.a) * f.seg * i; });
        });
      }
    };

    /* ───────── water: rings, droplets, bubbles, pellets ───────── */
    const ring = (x, y, strength = 1, life = 2.6) => world.rings.push({ x, y, t0: world.time, life, max: 70 + 70 * strength, str: strength });
    const splash = (x, y) => {
      for (let i = 0; i < 9; i++) {
        const a = rand(-Math.PI, 0);
        const v = rand(60, 170);
        world.parts.push({ kind: "drop", x, y, vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v, born: world.time, life: rand(0.5, 0.9), r: rand(1.2, 2.6) });
      }
    };
    const bubbles = (x, y, n) => {
      for (let i = 0; i < n; i++) world.parts.push({ kind: "bubble", x: x + rand(-6, 6), y: y + rand(-4, 4), vx: 0, vy: -rand(18, 34), born: world.time, life: rand(1.1, 1.9), r: rand(1.6, 3.4), sw: rand(0, TAU) });
    };
    /* ───────── the golden koi: the reward for finding the pond's secret ───────── */
    const GOLD = ["#ffe98a", "#ffbb33", "#ffd45c"];
    let gpFor = null;
    let gp = null;
    const goldPal = (pal) => (gpFor === pal ? gp : ((gpFor = pal), (gp = { ...pal, body: { ...pal.body, gold: GOLD } }))); // cached per palette
    const spark = (x, y, vx, vy, life, r) => { if (world.sparks.length < 260) world.sparks.push({ x, y, vx, vy, born: world.time, life, r }); };
    const koi = () => {
      if (!isPage || world.fish.some((q) => q.golden)) return;
      const k = clamp(world.W / 1440, 0.62, 1.15);
      const f = new Fish({ layer: "front", len: 118 * k, type: "gold", x: world.W / 2, y: window.scrollY + world.vh * 0.55, a: rand(0, TAU) });
      f.golden = true; f.curious = true; f.state = "in"; f.timer = 1e9; f.patches = []; f.base *= 1.1; f.trail = 0;
      world.fish.push(f);
    };
    const celebrate = () => {
      if (!isPage) return;
      koi();
      const cx = world.W / 2;
      const cy = window.scrollY + world.vh / 2;
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * TAU + rand(-0.1, 0.1);
        const v = rand(60, 330);
        spark(cx, cy, Math.cos(a) * v, Math.sin(a) * v, rand(1.1, 2.3), rand(1.4, 3.4));
      }
      ring(cx, cy, 1.5, 3.4);
      setTimeout(() => ring(cx, cy, 1.2, 3.0), 260);
      setTimeout(() => ring(cx, cy, 0.9, 2.6), 520);
      for (const f of world.fish) { f.excite = Math.max(f.excite, 0.9); f.mode = "flick"; f.modeT = rand(0.5, 0.9); }
    };
    const startle = (x, y, radius, amount) => {
      for (const f of world.fish) {
        const d = dist(f.x, f.y, x, y);
        if (d < radius) f.scare = Math.max(f.scare, (1 - d / radius) * amount);
      }
    };

    /* ───────── input ───────── */
    const local = (e) => {
      const [, , ox, oy] = sizeOf();
      return [e.clientX - ox, e.clientY - oy];
    };
    let downAt = null;
    const onMove = (e) => {
      const [x, y] = local(e);
      const p = world.pointer;
      const now = performance.now();
      if (p.t) {
        const dt = Math.max(1, now - p.t) / 1000;
        p.vx = (x - p.x) / dt;
        p.vy = (y - p.y) / dt;
        p.speed = Math.hypot(p.vx, p.vy);
      }
      p.x = x;
      p.y = y;
      p.cy = e.clientY;
      p.t = now;
      p.active = e.pointerType === "mouse";
    };
    const onLeave = () => { world.pointer.active = false; };
    const onDown = (e) => { downAt = [e.clientX, e.clientY]; };
    const onClick = (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest(".sh-tape, button, a, .sh-tabs, .sh-detail, .sh-play, [data-nofeed]")) return;
      if (isPage) {
        if (!t.closest(".shelf-hero") && t.closest(INTERACTIVE)) return; // never feed over controls
        if (window.getSelection && String(window.getSelection()).length > 0) return; // don't fight text selection
      }
      if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
      const [x, y] = local(e);
      ring(x, y, 1.15, 2.8);
      ring(x, y, 0.55, 2.0);
      splash(x, y);
      for (let i = 0; i < 4; i++) world.pellets.push({ x: x + rand(-16, 16), y: y + rand(-16, 16), born: world.time, ate: false, seed: rand(0, TAU) });
      callBack();
      window.dispatchEvent(new Event("pond:fed")); // the recruiter "secret" counts these
      // everyone nearby notices and darts over
      for (const f of world.fish) {
        if (dist(f.x, f.y, x, y) < 700) { f.mode = "flick"; f.modeT = rand(0.4, 0.7); f.excite = Math.max(f.excite, 0.8); }
      }
      sfx.drip();
    };
    const onDisturb = (e) => {
      const [, , ox, oy] = sizeOf();
      const { x, y, strength = 1 } = e.detail;
      ring(x - ox, y - oy, 0.8 * strength, 2.2);
      startle(x - ox, y - oy, 340, 0.9 * strength);
    };
    const onWave = (e) => {
      const [, , ox, oy] = sizeOf();
      if (!isPage) {
        const r = hero.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
      }
      const { x, y, t0, duration, maxR } = e.detail;
      world.waves.push({ x: x - ox, y: y - oy, t0, duration, maxR });
    };
    const target = isPage ? window : hero;
    target.addEventListener("pointermove", onMove, { passive: true });
    if (!isPage) hero.addEventListener("pointerleave", onLeave);
    target.addEventListener("pointerdown", onDown, { passive: true });
    target.addEventListener("click", onClick);
    window.addEventListener("water:disturb", onDisturb);
    window.addEventListener("pond:celebrate", celebrate);
    window.addEventListener("water:ripple", onWave);
    const onLost = (e) => e.preventDefault();
    const onRestored = () => measure();
    back.addEventListener("contextlost", onLost);
    front.addEventListener("contextlost", onLost);
    back.addEventListener("contextrestored", onRestored);
    front.addEventListener("contextrestored", onRestored);

    /* ───────── behaviour ───────── */
    const steer = (f, dt) => {
      const { W, H, pointer: p, rects, time } = world;
      if (f.state === "away") {
        f.timer -= dt;
        if (f.timer <= 0) enterFish(f);
        return;
      }
      const sc = Math.sqrt(f.scale);
      const fx = Math.cos(f.a);
      const fy = Math.sin(f.a);
      const w = Math.sin(time * 0.7 + f.seed) * 0.8 + Math.sin(time * 1.9 + f.seed * 2.3) * 0.4;
      let tx = fx - fy * w * 0.5;
      let ty = fy + fx * w * 0.5;

      if (isPage) { // each fish heads for a destination of its own choosing somewhere on the page, then picks another
        let straying = false;
        if (f.golden) {
          const off = f.y - (window.scrollY + world.vh / 2);
          if (Math.abs(off) > world.vh * 2.2) { // the visitor jumped far: the koi swims back in from just off-screen
            f.y = window.scrollY + (off > 0 ? world.vh + 140 : -140);
            f.x = rand(160, W - 160);
            f.a = off > 0 ? -Math.PI / 2 : Math.PI / 2;
            f.spine.forEach((q, i) => { q.x = f.x - Math.cos(f.a) * f.seg * i; q.y = f.y - Math.sin(f.a) * f.seg * i; });
          }
          if (Math.abs(off) > world.vh * 0.8) { f.wp = null; straying = true; } // otherwise it stays near the visitor
        }
        if (!f.wp || time > f.wpT || dist(f.x, f.y, f.wp.x, f.wp.y) < 120) {
          if (f.golden) {
            f.wp = { x: rand(100, W - 100), y: clamp(window.scrollY + world.vh * rand(0.2, 0.8), 80, H - 80) };
            f.wpT = time + rand(6, 12);
          } else {
            const far = Math.random() < 0.55;
            f.wp = { x: rand(80, W - 80), y: clamp(f.y + (Math.random() < 0.5 ? -1 : 1) * rand(far ? 700 : 150, far ? 2600 : 600), 80, H - 80) };
            f.wpT = time + rand(30, 70);
          }
        }
        if (f.golden) f.speedMul = straying ? 1.7 : 1; // hurries back when the visitor scrolls away
        const [wx, wy] = norm(f.wp.x - f.x, f.wp.y - f.y);
        tx += wx * 1.15;
        ty += wy * 1.15;
      }
      const inside = f.x > 40 && f.x < W - 40 && f.y > 40 && f.y < H - 40;
      if (f.state === "enter" && inside) f.state = "in";
      if (f.kind === "tetra" && f.state === "in") { // tetras like company: drift toward the others
        let cx = 0, cy = 0, n = 0;
        for (const o of world.fish) if (o !== f && o.kind === "tetra" && o.state === "in") { cx += o.x; cy += o.y; n++; }
        if (n) {
          cx /= n; cy /= n;
          const d = dist(f.x, f.y, cx, cy);
          if (d > 90) { const [nx, ny] = norm(cx - f.x, cy - f.y); tx += nx * 0.8; ty += ny * 0.8; }
        }
      }
      if (f.state === "in") {
        f.timer -= dt;
        if (f.timer <= 0) { // time to leave: head outward from where it is
          f.state = "leave";
          f.exitA = Math.atan2(f.y - H / 2, f.x - W / 2) + rand(-0.5, 0.5);
        }
        const m = 70;
        tx += ((f.x < m ? (m - f.x) / m : 0) - (f.x > W - m ? (f.x - (W - m)) / m : 0)) * 2.4;
        ty += ((f.y < m ? (m - f.y) / m : 0) - (f.y > H - m ? (f.y - (H - m)) / m : 0)) * 2.4;
      } else if (f.state === "leave") {
        tx += Math.cos(f.exitA) * 3;
        ty += Math.sin(f.exitA) * 3;
        if (f.x < -150 || f.x > W + 150 || f.y < -150 || f.y > H + 150) {
          f.state = "away";
          f.timer = rand(7, 26);
          return;
        }
      }

      // text and (for small fish in the hero) the open cover: look ahead and veer early.
      // Page "back" fish are behind the content, so they don't need to avoid it.
      if (f.layer === "front" || !isPage) {
        const ahead = 55 * sc + f.v * 0.35;
        const ax = f.x + Math.cos(f.a) * ahead;
        const ay = f.y + Math.sin(f.a) * ahead;
        for (const r of rects) {
          if (r.kind === "cover" && f.layer !== "front") continue;
          const inside = (px, py) => px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h;
          if (inside(f.x, f.y) || inside(ax, ay)) {
            const [nx, ny] = norm(ax - (r.x + r.w / 2), ay - (r.y + r.h / 2));
            tx += nx * 3.4;
            ty += ny * 3.4;
            if (inside(f.x, f.y)) f.scare = Math.max(f.scare, 0.25);
          }
        }
      }

      if (p.active && f.golden) {
        const d = dist(f.x, f.y, p.x, p.y);
        if (d > 150 && d < 1000) { // it likes company: it swims over to you and lingers close by
          const [nx, ny] = norm(p.x - f.x, p.y - f.y);
          tx += nx * 1.2;
          ty += ny * 1.2;
          f.speedMul = 1;
        } else if (d <= 150) { f.speedMul = 0.35; tx *= 0.4; ty *= 0.4; }
      } else if (p.active) {
        const d = dist(f.x, f.y, p.x, p.y);
        const R = 150 * sc;
        if (!f.curious || d < 90 || p.speed > 900) {
          if (d < R) {
            const [nx, ny] = norm(f.x - p.x, f.y - p.y);
            const k = 1 - d / R;
            tx += nx * k * 3.2;
            ty += ny * k * 3.2;
            f.scare = Math.max(f.scare, k * (p.speed > 900 ? 1 : 0.7));
            if (k > 0.5 && f.mode !== "flick") { f.mode = "flick"; f.modeT = 0.45; }
          }
        } else if (d < 380) {
          const [nx, ny] = norm(p.x - f.x, p.y - f.y);
          tx += nx * 0.7 - ny * 0.35;
          ty += ny * 0.7 + nx * 0.35;
          if (d < 200 && f.mode === "cruise") { f.mode = "hover"; f.modeT = 1.2; } // curious: hovers to look
        }
      }

      // food
      let best = null;
      let bd = 1100;
      for (const pe of world.pellets) {
        if (pe.ate) continue;
        const d = dist(f.x, f.y, pe.x, pe.y);
        if (d < bd) { bd = d; best = pe; }
      }
      if (best) {
        const [nx, ny] = norm(best.x - f.x, best.y - f.y);
        tx += nx * (2.6 + f.excite);
        ty += ny * (2.6 + f.excite);
        f.excite = Math.max(f.excite, 0.6);
        if (f.state === "leave") { f.state = "in"; f.timer = stayFor(); }
        if (f.mode === "hover") f.mode = "cruise";
        if (bd < 14 * sc + 10) {
          best.ate = true;
          f.excite = 1;
          ring(best.x, best.y, 0.5, 1.8);
          bubbles(best.x, best.y, 3);
          sfx.nibble();
        }
      }

      // the theme ripple pushes fish out just behind its front, where the new scene is visible
      const now = performance.now();
      for (const wv of world.waves) {
        const t = (now - wv.t0) / wv.duration;
        if (t < 0 || t > 1) continue;
        const front = wv.maxR * rippleFront(t);
        const d = dist(f.x, f.y, wv.x, wv.y);
        const gap = front - d;
        if (gap > 0 && gap < 160) {
          const k = 1 - gap / 160;
          const [nx, ny] = norm(f.x - wv.x, f.y - wv.y);
          f.x += nx * k * dt * 260;
          f.y += ny * k * dt * 260;
          tx += nx * k * 1.4 - ny * k * 0.6;
          ty += ny * k * 1.4 + nx * k * 0.6;
          f.scare = Math.max(f.scare, k * 0.8);
          f.wob = Math.max(f.wob, k);
        }
      }

      const want = Math.atan2(ty, tx);
      const turn = (f.mode === "hover" ? 1.2 : 2.2) + 4.5 * f.scare;
      // heading: ease the turn rate itself (not just the heading), so paths are smooth arcs
      const wantAv = clamp(angDiff(f.a, want) * 2.6, -turn, turn);
      f.av += (wantAv - f.av) * Math.min(1, dt * 4);
      f.a += f.av * dt;
      const goal = f.base * f.speedMul * (1 + 0.9 * f.excite + 2.4 * f.scare);
      f.v += (goal - f.v) * Math.min(1, dt * 3);
      f.x = clamp(f.x + Math.cos(f.a) * f.v * dt, -320, W + 320);
      f.y = clamp(f.y + Math.sin(f.a) * f.v * dt, -320, H + 320);
      f.scare *= Math.exp(-dt * 1.4);
      f.excite *= Math.exp(-dt * 0.9);
      f.wob *= Math.exp(-dt * 2.2);
      f.animate(dt);
      f.nextSurface -= dt;
      if (f.nextSurface <= 0) {
        f.nextSurface = rand(5, 12);
        if (f.x > 0 && f.x < W && f.y > 0 && f.y < H) ring(f.x, f.y, 0.35, 2.2);
      }
    };

    // never let one bad number (or exception) stop the whole pond
    const sane = (f) => {
      if ([f.x, f.y, f.a, f.v, f.phase].every(Number.isFinite)) return;
      f.x = rand(0, world.W);
      f.y = rand(0, world.H);
      f.a = rand(0, TAU);
      f.v = f.base;
      f.phase = 0;
      f.scare = f.excite = f.wob = 0;
      f.speedMul = 1;
    };

    /* ───────── drawing ───────── */
    const drawWater = (ctx, pal, dt) => {
      for (let i = world.rings.length - 1; i >= 0; i--) {
        const r = world.rings[i];
        const age = (world.time - r.t0) / r.life;
        if (age >= 1) { world.rings.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - age, 2.2);
        const a = Math.pow(1 - age, 1.3);
        for (const [k, off] of [[1, 0], [0.6, 0.18]]) {
          const rr = r.max * clamp(e - off * e, 0, 1);
          if (rr < 1) continue;
          ctx.beginPath();
          ctx.arc(r.x, r.y, rr, 0, TAU);
          ctx.strokeStyle = `rgba(${pal.ring},${(0.5 * a * k * (0.55 + 0.45 * r.str)).toFixed(3)})`;
          ctx.lineWidth = 1.7 * k;
          ctx.stroke();
        }
      }
      for (let i = world.pellets.length - 1; i >= 0; i--) {
        const pe = world.pellets[i];
        const age = world.time - pe.born;
        if (pe.ate || age > 10) { world.pellets.splice(i, 1); continue; }
        pe.y += (12 + 5 * Math.sin(age * 3 + pe.seed)) * dt; // sinks, swaying
        pe.x += Math.sin(age * 2.2 + pe.seed) * 9 * dt;
        ctx.globalAlpha = clamp(1 - (age - 7) / 3, 0, 1);
        ctx.beginPath();
        ctx.arc(pe.x, pe.y, 3.6, 0, TAU);
        ctx.fillStyle = pal.pellet;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pe.x - 1, pe.y - 1, 1.1, 0, TAU);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (let i = world.parts.length - 1; i >= 0; i--) {
        const q = world.parts[i];
        const age = world.time - q.born;
        if (age > q.life) { world.parts.splice(i, 1); continue; }
        const k = 1 - age / q.life;
        if (q.kind === "drop") {
          q.vy += 520 * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          ctx.beginPath();
          ctx.arc(q.x, q.y, q.r * (0.6 + 0.4 * k), 0, TAU);
          ctx.fillStyle = `rgba(${pal.ring},${(0.55 * k).toFixed(3)})`;
          ctx.fill();
        } else {
          q.y += q.vy * dt;
          q.x += Math.sin(age * 4 + q.sw) * 10 * dt;
          ctx.beginPath();
          ctx.arc(q.x, q.y, q.r, 0, TAU);
          ctx.strokeStyle = `rgba(${pal.ring},${(0.55 * k).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    };

    /* ───────── loop ───────── */
    let raf = 0;
    let last = performance.now();
    let lastFrame = performance.now();
    let running = false;
    let cleared = false;
    let rectT = 0;
    const detail = isPage ? null : hero.querySelector(".sh-detail");
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      lastFrame = now;
      // up to 0.1 s per step, so a slow machine slows the pond a little instead of freezing it
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (detail && detail.style.visibility === "visible") {
        if (!cleared) { bctx.clearRect(0, 0, world.W, world.H); fctx.clearRect(0, 0, world.W, world.H); cleared = true; }
        return;
      }
      cleared = false;
      world.time += dt;
      if (isPage) world.pointer.y = world.pointer.cy + window.scrollY; // the cursor stays put on screen while the page moves
      world.waves = world.waves.filter((wv) => performance.now() - wv.t0 < wv.duration);
      if (isPage && now - rectT > 450) { rectT = now; collectRects(); }
      for (const f of world.fish) {
        try { steer(f, dt); } catch { sane(f); }
        sane(f);
      }
      const dark = root.classList.contains("dark");
      const pal = PALETTES[dark ? "dark" : "light"];
      back.style.opacity = isPage && document.body.style.overflow === "hidden" ? 0 : 1; // hidden only while the shelf's detail sheet is open
      front.style.opacity = back.style.opacity;
      bctx.clearRect(0, 0, world.W, world.vh);
      fctx.clearRect(0, 0, world.W, world.vh);
      const sy = isPage ? window.scrollY : 0;
      bctx.save(); fctx.save();
      bctx.translate(0, -sy); fctx.translate(0, -sy);
      drawWater(bctx, pal, dt);
      for (const f of world.fish) {
        if (f.state === "away") continue;
        if (isPage && (f.y < sy - 260 || f.y > sy + world.vh + 260)) continue; // off screen: simulated, not drawn
        try {
          if (f.golden) { // a warm halo that breathes, then the fish in pure gold
            const gl = f.len * (1.25 + 0.12 * Math.sin(world.time * 2.2));
            const g = fctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, gl);
            g.addColorStop(0, dark ? "rgba(255,200,90,0.34)" : "rgba(255,170,60,0.30)");
            g.addColorStop(1, "rgba(255,190,80,0)");
            fctx.fillStyle = g;
            fctx.fillRect(f.x - gl, f.y - gl, gl * 2, gl * 2);
            f.draw(fctx, goldPal(pal), dark);
          } else f.draw(f.layer === "front" ? fctx : bctx, pal, dark);
        } catch { sane(f); }
        if (f.golden) { // sparkle trail
          f.trail -= dt;
          if (f.trail <= 0) {
            f.trail = 0.06;
            const bx = f.x - Math.cos(f.a) * f.len * 0.45;
            const by = f.y - Math.sin(f.a) * f.len * 0.45;
            spark(bx + rand(-5, 5), by + rand(-5, 5), rand(-14, 14), rand(-16, 8), rand(0.8, 1.5), rand(1.1, 2.6));
          }
        }
      }
      // sparks (the burst and the koi's trail)
      fctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      for (let i = world.sparks.length - 1; i >= 0; i--) {
        const q = world.sparks[i];
        const age = world.time - q.born;
        if (age > q.life) { world.sparks.splice(i, 1); continue; }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.985;
        q.vy *= 0.985;
        if (q.y < sy - 60 || q.y > sy + world.vh + 60) continue;
        const k = 1 - age / q.life;
        fctx.beginPath();
        fctx.arc(q.x, q.y, q.r * (0.5 + k), 0, TAU);
        fctx.fillStyle = `rgba(255,${190 + Math.round(40 * k)},${dark ? 110 : 60},${(0.9 * k).toFixed(3)})`;
        fctx.fill();
      }
      fctx.globalCompositeOperation = "source-over";
      bctx.restore(); fctx.restore();
    };
    const start = () => {
      if (running) return;
      running = true;
      last = lastFrame = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const visible = () => {
      if (document.hidden) return false;
      if (!isPage) {
        const r = hero.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
      }
      return true; // the page pond never waits for the scroll position: fish live on the page, not on the screen
    };
    // watchdog: starts/stops by position, and restarts a loop that stalled for any reason
    const watch = setInterval(() => {
      const v = visible();
      if (v && !running) start();
      else if (!v && running) {
        stop();
        bctx.clearRect(0, 0, world.W, world.H);
        fctx.clearRect(0, 0, world.W, world.H);
      } else if (v && running && performance.now() - lastFrame > 900) {
        stop();
        measure();
        start();
      }
    }, 350);
    const onVT = () => { if (running) { stop(); measure(); start(); } }; // re-measure and restart after a theme transition
    window.addEventListener("water:ripple-end", onVT);
    const ro = new ResizeObserver(measure);

    measure();
    spawn();
    try { if (isPage && sessionStorage.getItem("pond-secret") === "1") koi(); } catch { /* ignore */ }
    start();
    ro.observe(isPage ? document.documentElement : hero);
    const later = setTimeout(measure, 3200);
    document.fonts?.ready.then(measure);

    return () => {
      stop();
      clearInterval(watch);
      clearTimeout(later);
      ro.disconnect();
      target.removeEventListener("pointermove", onMove);
      if (!isPage) hero.removeEventListener("pointerleave", onLeave);
      target.removeEventListener("pointerdown", onDown);
      target.removeEventListener("click", onClick);
      window.removeEventListener("water:disturb", onDisturb);
      window.removeEventListener("pond:celebrate", celebrate);
      window.removeEventListener("water:ripple", onWave);
      window.removeEventListener("water:ripple-end", onVT);
      back.removeEventListener("contextlost", onLost);
      front.removeEventListener("contextlost", onLost);
      back.removeEventListener("contextrestored", onRestored);
      front.removeEventListener("contextrestored", onRestored);
      if (window.__ponds && window.__ponds[mode] === world) delete window.__ponds[mode];
    };
  }, [isPage, mode]);

  // hero: back canvas under the shelf (z 5 < 10), front over it but under the caption/arrows/tabs (z 11).
  // page: back canvas under <main> (z 1 < 10), front above it but under the top bar and hero (z 20).
  return (
    <div ref={wrap} className={isPage ? "pond-page" : "sh-pond"} aria-hidden="true">
      <canvas ref={backRef} className={isPage ? "pond-page-back" : "sh-pond-back"} />
      <canvas ref={frontRef} className={isPage ? "pond-page-front" : "sh-pond-front"} />
    </div>
  );
};

export default Pond;
