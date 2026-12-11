import React, { useEffect, useRef } from "react";
import { gsap, SplitText } from "../lib/gsap";
import { Fish, PALETTES, TAU, clamp } from "../lib/fish";
import { circleHole, crestCanvas, rippleFront } from "../lib/themeWave";
import { startScroll, stopScroll } from "../lib/scroll";
import { audioReady, sfx } from "../lib/sfx";

/* Opening: a gold droplet falls onto the paper, the water ripples out, "Hemanth Tigga" rises letter by letter while two
   goldfish circle the ripple, then the site is revealed by a circular ripple from the centre.
   · plays once per session; never under reduced motion (the <head> script decides, via <html data-intro="on">)
   · it always plays through: a click does not skip it (the first click only unlocks the sound)
   · never a gate: it always ends by itself, with a hard timeout as a safety net */
const T_DROP = 0.9;     // the drop starts falling
const T_IMPACT = 2.7;   // it lands
const T_REVEAL = 5.4;   // the site starts opening by itself
const REVEAL_DUR = 2.8; // seconds for the circular reveal
const HARD_STOP = 15;   // seconds: always finish by here

const Intro = () => {
  const root = useRef(null);
  const cvs = useRef(null);
  const titleRef = useRef(null);
  const subRef = useRef(null);
  const hintRef = useRef(null);
  const nameRef = useRef(null);
  const on = typeof document !== "undefined" && document.documentElement.dataset.intro === "on";

  useEffect(() => {
    if (!on) return undefined;
    const overlay = root.current;
    const canvas = cvs.current;
    const ctx = canvas.getContext("2d");
    const html = document.documentElement;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cx = W / 2;
    const cy = H / 2;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dark = html.classList.contains("dark");
    const pal = PALETTES[dark ? "dark" : "light"];
    const cobalt = getComputedStyle(html).getPropertyValue("--cobalt").trim() || "#1b6b66";
    const maxR = Math.hypot(W / 2, H / 2) + 80;

    window.scrollTo(0, 0);
    if (window.CSS?.supports?.("mask-image", "radial-gradient(#000,#000)") || window.CSS?.supports?.("-webkit-mask-image", "radial-gradient(#000,#000)")) {
      overlay.style.setProperty("--cx", `${cx}px`);
      overlay.style.setProperty("--cy", `${cy}px`);
      overlay.classList.add("soft");
    }
    document.body.style.overflow = "hidden";
    stopScroll();

    // the ripple crests live above everything (so they also cross the page while it is being revealed)
    const crest = crestCanvas(cx, cy, maxR, W, H, dark);
    crest.cv.style.zIndex = "2147483200";
    document.body.appendChild(crest.cv);

    // four goldfish, each on its own lazy loop around the ripple
    const A = Math.random() * TAU;
    const CFG = [
      { type: "gold", l: 1, k: 1, sp: 0.55, dir: 1 },
      { type: "red", l: 0.82, k: 1.25, sp: 0.45, dir: -1 },
      { type: "gold", l: 0.6, k: 0.7, sp: 0.7, dir: 1 },
      { type: "pale", l: 0.7, k: 1.5, sp: 0.36, dir: -1 },
    ];
    const base = clamp(W / 11, 70, 120);
    const fishes = CFG.map((c, i) => {
      const f = new Fish({ layer: "front", len: base * c.l, type: c.type, x: cx, y: cy, a: 0 });
      f.theta = A + (i * TAU) / CFG.length;
      f.dir = c.dir; f.k = c.k; f.sp = c.sp;
      return f;
    });
    const rx = Math.min(W * 0.36, 560);
    const ry = Math.min(H * 0.27, 270);
    const orbit = (f, t) => {
      const e = clamp((t - 0.6) / 2.4, 0, 1);
      const m = 1 + Math.pow(1 - e, 3) * 1.7 + 0.22 * Math.exp(-Math.max(0, t - T_IMPACT) * 0.9) * (t > T_IMPACT ? 1 : 0);
      const th = f.theta + f.dir * f.sp * t;
      return [cx + rx * f.k * m * Math.cos(th), cy + ry * f.k * m * Math.sin(th)];
    };
    // lily pads: they drift very slowly and fade in with the water
    const pads = Array.from({ length: Math.max(4, Math.round(W / 280)) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: 34 + Math.random() * 44, a: Math.random() * TAU, v: (Math.random() - 0.5) * 6, w: (Math.random() - 0.5) * 0.08, hue: Math.random(),
    }));
    const padCol = dark ? ["rgba(70,110,82,", "rgba(88,128,96,"] : ["rgba(116,150,102,", "rgba(98,136,92,"];
    const rain = []; // small ripples from raindrops
    let nextRain = 0.15;
    fishes.forEach((f) => { const [x, y] = orbit(f, 0); f.x = x; f.y = y; f.follow(); });

    // the name
    const title = titleRef.current;
    const split = SplitText.create(title, { type: "chars", mask: "chars" });
    gsap.set(split.chars, { yPercent: 118 });
    gsap.set(title, { visibility: "visible" });
    const sub = subRef.current;
    const hintEl = hintRef.current;
    gsap.set(sub, { yPercent: 130 });

    const drops = [];
    let raf = 0;
    let start = 0;
    let last = 0;
    let impacted = false;
    let hintSet = false;
    let revealAt = null; // seconds
    let done = false;
    const hole = (r) => circleHole(cx, cy, r, W, H);

    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(hard);
      crest.cv.style.transition = "opacity .5s"; // the rings fade rather than vanish
      crest.cv.style.opacity = "0";
      setTimeout(() => crest.cv.remove(), 520);
      overlay.style.display = "none";
      nameRef.current.style.display = "none";
      document.body.style.overflow = "";
      startScroll();
      delete html.dataset.intro;
      window.dispatchEvent(new Event("site:open")); // in case the reveal never started
    };

    const beginReveal = (t) => {
      if (revealAt != null) return;
      revealAt = t;
      const frames = [];
      const soft = overlay.classList.contains("soft");
      for (let k = 0; k <= 48; k++) {
        const u = k / 48;
        frames.push(soft
          ? { offset: u, "--r": `${(-200 + (maxR + 220) * rippleFront(u)).toFixed(1)}px` }
          : { offset: u, clipPath: hole(maxR * rippleFront(u)) });
      }
      overlay.animate(frames, { duration: REVEAL_DUR * 1000, easing: "linear", fill: "forwards" });
      gsap.to(split.chars, { yPercent: -118, duration: 1.2, stagger: 0.05, ease: "power2.in", delay: 0.2 });
      gsap.to(sub, { yPercent: -130, duration: 1, ease: "power2.in", delay: 0.15 });
      gsap.to(hintRef.current, { opacity: 0, duration: 0.3 });
      // the ripple has cleared the whole screen well before its eased tail ends: finish then, not after the tail
      let uDone = 1;
      for (let k = 1; k <= 100; k++) if ((-200 + (maxR + 220) * rippleFront(k / 100)) >= Math.hypot(W, H) / 2 + 20) { uDone = k / 100; break; }
      setTimeout(finish, uDone * REVEAL_DUR * 1000 + 60);
    };

    const hard = setTimeout(finish, HARD_STOP * 1000);

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);

      // the pond: a faint tint of water, drifting light, lily pads, raindrop ripples
      const wa = clamp(t / 0.9, 0, 1);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.6);
      g.addColorStop(0, dark ? "rgba(60,190,175,0.14)" : "rgba(60,160,150,0.10)");
      g.addColorStop(1, dark ? "rgba(6,24,30,0.34)" : "rgba(40,110,110,0.10)");
      ctx.globalAlpha = wa;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 16; i++) {
        const y0 = (H * (i + 0.5)) / 16;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = y0 + Math.sin(x * 0.011 + t * 0.9 + i * 1.7) * 9 + Math.sin(x * 0.027 - t * 0.6 + i) * 4;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = dark ? "rgba(160,235,225,0.05)" : "rgba(255,255,255,0.45)";
        ctx.stroke();
      }
      for (const pd of pads) {
        pd.x += pd.v * dt; pd.a += pd.w * dt;
        ctx.save();
        ctx.translate(pd.x, pd.y);
        ctx.rotate(pd.a);
        ctx.scale(1, 0.82);
        ctx.beginPath();
        ctx.arc(0, 0, pd.r, 0.35, TAU - 0.35);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = padCol[pd.hue > 0.5 ? 1 : 0] + (dark ? "0.55)" : "0.7)");
        ctx.fill();
        ctx.strokeStyle = dark ? "rgba(20,40,28,0.6)" : "rgba(60,90,56,0.5)";
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (t > nextRain && revealAt == null) {
        nextRain = t + 0.35 + Math.random() * 0.5;
        rain.push({ x: Math.random() * W, y: Math.random() * H, born: t });
      }
      for (let i = rain.length - 1; i >= 0; i--) {
        const q = rain[i];
        const age = t - q.born;
        if (age > 2.2) { rain.splice(i, 1); continue; }
        for (let k = 0; k < 2; k++) {
          const ag = age - k * 0.22;
          if (ag <= 0) continue;
          ctx.beginPath();
          ctx.ellipse(q.x, q.y, ag * 70, ag * 70 * 0.6, 0, 0, TAU);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = dark ? `rgba(190,245,235,${0.22 * (1 - ag / 2) })` : `rgba(40,60,120,${0.2 * (1 - ag / 2)})`;
          ctx.stroke();
        }
      }

      // the droplet
      if (t >= T_DROP && t < T_IMPACT) {
        const p = clamp((t - T_DROP) / (T_IMPACT - T_DROP), 0, 1);
        const y = -40 + (cy + 40) * p * p;
        const stretch = 1 + p * 0.9;
        ctx.beginPath();
        ctx.ellipse(cx, y, 6.5, 6.5 * stretch, 0, 0, TAU);
        ctx.fillStyle = cobalt;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 2, y - 2 * stretch, 1.6, 0, TAU);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fill();
      }
      if (t >= T_IMPACT && !impacted) {
        impacted = true;
        for (let i = 0; i < 12; i++) {
          const a = -Math.PI * (0.1 + 0.8 * Math.random());
          const v = 90 + Math.random() * 190;
          drops.push({ x: cx, y: cy, vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v, born: t, life: 0.9 + Math.random() * 0.7, r: 1.3 + Math.random() * 2 });
        }
        fishes.forEach((f) => { f.scare = 1; f.wob = 1; });
        gsap.to(split.chars, { yPercent: 0, duration: 2.2, stagger: 0.09, ease: "power3.out" });
        gsap.to(sub, { yPercent: 0, duration: 1.8, ease: "power3.out", delay: 1 });
        sfx.drip();
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const q = drops[i];
        const age = t - q.born;
        if (age > q.life) { drops.splice(i, 1); continue; }
        q.vy += 380 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r, 0, TAU);
        ctx.fillStyle = cobalt;
        ctx.globalAlpha = 1 - age / q.life;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // fish
      if (t > 0.6) {
        for (const f of fishes) {
          const [x, y] = orbit(f, t);
          const [x2, y2] = orbit(f, t + 0.05);
          f.a = Math.atan2(y2 - y, x2 - x);
          f.x = x;
          f.y = y;
          f.v = Math.hypot(x2 - x, y2 - y) / 0.05;
          f.scare *= Math.exp(-dt * 1.6);
          f.wob *= Math.exp(-dt * 2);
          f.animate(dt);
          f.draw(ctx, pal, dark);
        }
      }

      // ripple crests (after the impact)
      if (impacted) crest.draw(clamp((t - T_IMPACT) / 6.5, 0, 1));

      if (t > 1.2) {
        if (!hintSet) { hintSet = true; hintRef.current.textContent = audioReady() ? "Sound on" : "Tap anywhere for sound"; }
        hintRef.current.style.opacity = revealAt == null ? "1" : "0";
      }
      if (revealAt == null && t >= T_REVEAL) beginReveal(t);
    };

    const go = () => {
      start = performance.now();
      last = start;
      raf = requestAnimationFrame(frame);
    };
    // let the display font load first, so the name never jumps (with a short cap)
    Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(() => { if (!done) go(); });

    return () => {
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(hard);
      crest.cv.remove();
      split.revert();
      gsap.killTweensOf([sub, hintEl]);
      document.body.style.overflow = "";
      startScroll();
    };
  }, [on]);

  if (!on) return null;
  return (
    <>
      <div ref={root} className="intro" aria-hidden="true">
        <canvas ref={cvs} />
        <p ref={hintRef} className="intro-hint lbl" style={{ opacity: 0 }}>
          Tap anywhere for sound
        </p>
      </div>
      <div ref={nameRef} className="intro-name" aria-hidden="true">
        <h1 ref={titleRef} className="intro-title display" style={{ visibility: "hidden" }}>
          Hemanth <em>Tigga</em>
        </h1>
        <div className="intro-sub-mask">
          <p ref={subRef} className="intro-sub lbl">Java &amp; Microservices · Fintech backends</p>
        </div>
      </div>
    </>
  );
};

export default Intro;
