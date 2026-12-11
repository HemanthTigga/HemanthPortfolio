import React, { useCallback, useEffect, useRef, useState } from "react";
import Reveal, { Words } from "./Reveal";
import { sfx } from "../lib/sfx";
import { reducedMotion } from "../lib/motion";

/* ───────────────────────────────────────────────────────────────
   "Run it" — three résumé results, replayed.
   Every figure below is on the résumé:
     · Bulk CIF API: 21s -> 8s  (62% faster)
     · OTP cost: Rs 0.80-0.90 -> Rs 0.35 per OTP (about 60% saved)
     · Kafka: 50K+ asynchronous events a day
   Each demo shows its final state in the markup (so it reads with no interaction),
   plays itself once when scrolled into view, and can be replayed.
   ─────────────────────────────────────────────────────────────── */

const reduceMotion = () => reducedMotion();
const inr = (n) => Math.round(n).toLocaleString("en-IN");
const ease = (t) => 1 - Math.pow(1 - t, 3);
const rule = { borderColor: "var(--rule-strong)" };

/* run `cb` once, the first time the element is at least `threshold` visible */
const useFirstView = (cb, threshold = 0.55) => {
  const ref = useRef(null);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          cbRef.current();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return ref;
};

const PanelHead = ({ n, label, big, sub }) => (
  <div>
    <span className="box-label lbl">{n} / {label}</span>
    <div data-split-num className="font-serif-display t-num mt-8">{big}</div>
    <p className="t-small mt-3 max-w-[22rem] text-muted-foreground">{sub}</p>
  </div>
);

/* ───────────── 1. Latency ───────────── */
const SPEED = 5; // playback speed: 21s of API time plays in 4.2s

const Latency = () => {
  const before = useRef(null);
  const after = useRef(null);
  const tB = useRef(null);
  const tA = useRef(null);
  const raf = useRef(0);
  const [running, setRunning] = useState(false);

  const paint = useCallback((sec) => {
    const b = Math.min(sec, 21);
    const a = Math.min(sec, 8);
    before.current.style.transform = `scaleX(${b / 21})`;
    after.current.style.transform = `scaleX(${a / 21})`;
    tB.current.textContent = `${b.toFixed(1)} s`;
    tA.current.textContent = `${a.toFixed(1)} s`;
  }, []);

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (reduceMotion()) return paint(21);
    setRunning(true);
    const t0 = performance.now();
    let lastSec = -1;
    const frame = (now) => {
      const sec = ((now - t0) / 1000) * SPEED;
      paint(sec);
      const whole = Math.floor(Math.min(sec, 21));
      if (whole !== lastSec) {
        lastSec = whole;
        if (whole === 8 || whole === 21) sfx.chime();
        else sfx.tick(0.8 + whole * 0.025, 0.55);
      }
      if (sec < 21) raf.current = requestAnimationFrame(frame);
      else setRunning(false);
    };
    paint(0);
    raf.current = requestAnimationFrame(frame);
  }, [paint]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const wrap = useFirstView(run);

  return (
    <div ref={wrap} className="flex h-full flex-col">
      <PanelHead n="01" label="Latency" big="−62%" sub="Bulk CIF API response time, after re-engineering it with concurrent multithreading." />
      <div className="mt-10 space-y-6">
        <div>
          <div className="lbl mb-2 flex justify-between text-muted-foreground"><span>Before</span><span ref={tB}>21.0 s</span></div>
          <div className="h-[14px] w-full" style={{ background: "hsl(var(--foreground) / 0.08)" }}>
            <div ref={before} className="h-full origin-left" style={{ background: "hsl(var(--foreground) / 0.55)", transform: "scaleX(1)" }} />
          </div>
        </div>
        <div>
          <div className="lbl mb-2 flex justify-between text-cobalt"><span>After</span><span ref={tA}>8.0 s</span></div>
          <div className="h-[14px] w-full" style={{ background: "hsl(var(--foreground) / 0.08)" }}>
            <div ref={after} className="h-full origin-left" style={{ background: "var(--cobalt)", transform: `scaleX(${8 / 21})` }} />
          </div>
        </div>
      </div>
      <p className="lbl mt-6 text-muted-foreground">13 s saved per request · played back at {SPEED}× speed</p>
      <div className="mt-auto pt-8">
        <button type="button" onClick={run} disabled={running} className="btn-art w-full sm:w-auto" data-magnetic>
          {running ? "Running…" : "Replay"} <span aria-hidden="true">↻</span>
        </button>
      </div>
    </div>
  );
};

/* ───────────── 2. Cost ───────────── */
const OLD_RATE = 0.85; // midpoint of the résumé's Rs 0.80–0.90
const NEW_RATE = 0.35;

const Cost = () => {
  const [n, setN] = useState(500000);
  const raf = useRef(0);

  const sweep = useCallback(() => {
    if (reduceMotion()) return;
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const from = 40000;
    const to = 500000;
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / 1500);
      setN(Math.round((from + (to - from) * ease(t)) / 10000) * 10000);
      if (t < 1) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const wrap = useFirstView(sweep);

  const oldCost = n * OLD_RATE;
  const newCost = n * NEW_RATE;

  return (
    <div ref={wrap} className="flex h-full flex-col">
      <PanelHead n="02" label="Cost" big="−60%" sub="Cost per OTP, after building an in-house OTP engine on Spring Boot and Redis." />
      <div className="mt-10">
        <div className="lbl mb-1 flex justify-between text-muted-foreground">
          <label htmlFor="otp-volume">OTPs per month</label>
          <span className="text-foreground">{inr(n)}</span>
        </div>
        <input
          id="otp-volume"
          className="range-art"
          type="range"
          min="10000"
          max="2000000"
          step="10000"
          value={n}
          onChange={(e) => {
            cancelAnimationFrame(raf.current);
            const v = Number(e.target.value);
            sfx.tick(0.7 + (v / 2000000) * 1.1, 0.8);
            setN(v);
          }}
          aria-valuetext={`${inr(n)} OTPs per month`}
        />
        <div className="mt-3 space-y-5">
          <div>
            <div className="lbl mb-2 flex justify-between text-muted-foreground"><span>Before · Rs {OLD_RATE.toFixed(2)} each</span><span>Rs {inr(oldCost)}</span></div>
            <div className="h-[14px]" style={{ background: "hsl(var(--foreground) / 0.08)" }}>
              <div className="h-full" style={{ width: "100%", background: "hsl(var(--foreground) / 0.55)" }} />
            </div>
          </div>
          <div>
            <div className="lbl mb-2 flex justify-between text-cobalt"><span>After · Rs {NEW_RATE.toFixed(2)} each</span><span>Rs {inr(newCost)}</span></div>
            <div className="h-[14px]" style={{ background: "hsl(var(--foreground) / 0.08)" }}>
              <div className="h-full" style={{ width: `${(NEW_RATE / OLD_RATE) * 100}%`, background: "var(--cobalt)" }} />
            </div>
          </div>
        </div>
      </div>
      <p className="t-lead mt-6 font-serif-display">
        ≈ Rs {inr(oldCost - newCost)} saved <em className="text-cobalt">every month</em>
      </p>
      <p className="lbl mt-3 leading-[1.6] text-muted-foreground">Computed at Rs 0.85, the midpoint of the Rs 0.80–0.90 it used to cost, versus Rs 0.35.</p>
      <div className="mt-auto" />
    </div>
  );
};

/* ───────────── 3. Throughput ───────────── */
const PER_DAY = 50000;
const REPLAY_SECONDS = 9;

const Throughput = () => {
  const [count, setCount] = useState(PER_DAY);
  const [clock, setClock] = useState("24:00");
  const [running, setRunning] = useState(false);
  const canvas = useRef(null);
  const speedRef = useRef(1); // 1 = real time, >1 while replaying a day
  const raf = useRef(0);

  const replay = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (reduceMotion()) {
      setCount(PER_DAY);
      return;
    }
    setRunning(true);
    speedRef.current = 14;
    const t0 = performance.now();
    let lastBucket = 0;
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / (REPLAY_SECONDS * 1000));
      setCount(Math.round(PER_DAY * t));
      const bucket = Math.floor((PER_DAY * t) / 2500);
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        if (t < 1) sfx.tick(0.85 + t * 0.7, 0.5);
      }
      if (t >= 1) sfx.chime();
      const mins = Math.round(t * 24 * 60);
      setClock(`${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`);
      if (t < 1) raf.current = requestAnimationFrame(frame);
      else {
        setRunning(false);
        speedRef.current = 1;
      }
    };
    setCount(0);
    setClock("00:00");
    raf.current = requestAnimationFrame(frame);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const wrap = useFirstView(replay);

  // event stream: dots flow producer -> consumer; pauses when off-screen, static when motion is reduced
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return undefined;
    const ctx = cv.getContext("2d");
    const reduce = reduceMotion();
    let w = 0, h = 0, raf2 = 0, last = performance.now(), visible = false, spawn = 0;
    let ink = "#888", accent = "#1b6b66";
    const dots = [];
    const readColors = () => {
      const cs = getComputedStyle(cv);
      ink = cs.color;
      accent = getComputedStyle(document.documentElement).getPropertyValue("--cobalt").trim() || accent;
    };
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const y = h / 2;
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = accent;
      dots.forEach((d) => {
        ctx.globalAlpha = Math.min(1, d.x / 30, (w - d.x) / 30);
        ctx.beginPath();
        ctx.arc(d.x, y + d.j, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };
    const tick = (now) => {
      raf2 = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const sp = speedRef.current;
      // real rate: 50,000/day is one event every ~1.7 s. Replay shows a thick stream.
      spawn += dt * (sp > 1 ? 38 : 1 / 1.73);
      while (spawn >= 1) {
        spawn -= 1;
        dots.push({ x: 0, j: (Math.random() - 0.5) * (sp > 1 ? 16 : 0) });
      }
      const v = sp > 1 ? 380 : 70;
      for (let i = dots.length - 1; i >= 0; i--) {
        dots[i].x += v * dt;
        if (dots[i].x > w) dots.splice(i, 1);
      }
      draw();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf2);
      if (visible && !reduce) {
        last = performance.now();
        raf2 = requestAnimationFrame(tick);
      }
    });
    const mo = new MutationObserver(readColors);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const ro = new ResizeObserver(() => { size(); draw(); });
    readColors();
    size();
    if (reduce) for (let i = 0; i < 9; i++) dots.push({ x: 20 + i * ((w - 40) / 8), j: 0 });
    draw();
    io.observe(cv);
    ro.observe(cv);
    return () => { cancelAnimationFrame(raf2); io.disconnect(); mo.disconnect(); ro.disconnect(); };
  }, []);

  return (
    <div ref={wrap} className="flex h-full flex-col">
      <PanelHead n="03" label="Throughput" big="50K+" sub="Asynchronous events a day, after decoupling the notification pipelines with Apache Kafka." />
      <div className="mt-10">
        <div className="flex items-end justify-between">
          <div className="font-serif-display t-num-sm">{inr(count)}</div>
          <div className="lbl pb-1 text-muted-foreground tabular-nums">{clock}</div>
        </div>
        <div className="lbl mt-2 text-muted-foreground">events {running ? "so far today" : "a day"}</div>
        <div className="relative mt-5">
          <canvas ref={canvas} className="block h-[64px] w-full text-foreground" aria-hidden="true" />
          <div className="lbl pointer-events-none absolute inset-x-0 bottom-0 flex justify-between text-muted-foreground"><span>Service</span><span>Notifications</span></div>
        </div>
      </div>
      <p className="lbl mt-6 leading-[1.6] text-muted-foreground">50,000 a day is one event every ~1.7 s, around the clock. Replay shows a whole day in {REPLAY_SECONDS} s.</p>
      <div className="mt-auto pt-8">
        <button type="button" onClick={replay} disabled={running} className="btn-art w-full sm:w-auto" data-magnetic>
          {running ? "Replaying…" : "Replay one day"} <span aria-hidden="true">↻</span>
        </button>
      </div>
    </div>
  );
};

/* ───────────── Section ───────────── */
const Proof = () => (
  <section id="proof" className="py-16 md:py-44">
    <div className="mx-auto w-full max-w-[1320px] px-6 sm:px-10 lg:px-16">
      <Reveal>
        <div className="mb-12 flex items-center gap-5 md:mb-20">
          <span className="box-label lbl">02 / Proof</span>
          <span className="h-px flex-1" style={{ background: "var(--rule)" }} />
          <span className="lbl hidden text-muted-foreground sm:block">Run it yourself</span>
        </div>
      </Reveal>
      <Words as="h2" className="display t-h2 max-w-[18ch]" text="Don’t take my word. *Run it.*" />
      <Reveal delay={120}>
        <p className="t-body mt-8 max-w-[34rem] text-muted-foreground">
          Three results from my résumé, replayed. The figures are the ones on my CV; the animations just make them easier to feel.
        </p>
      </Reveal>

      <div className="mt-16 grid grid-cols-1 border-y md:mt-24 lg:grid-cols-3" style={{ ...rule, background: "hsl(var(--foreground) / 0.025)" }}>
        {[Latency, Cost, Throughput].map((Panel, i) => (
          <Reveal key={i} delay={i * 100} fill>
            <div
              className={`h-full py-10 lg:px-9 lg:py-12 ${i > 0 ? "border-t lg:border-l lg:border-t-0" : ""} ${i === 0 ? "lg:pl-0" : ""} ${i === 2 ? "lg:pr-0" : ""}`}
              style={rule}
            >
              <Panel />
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

export default Proof;
