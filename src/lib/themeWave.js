// Theme switch as a water ripple.
//
// A drop lands on the button: a perfectly circular wavefront spreads outward at a nearly steady speed and
// reveals the new theme, and a small packet of concentric crests trails behind it, each fainter and thinner
// than the one before (energy spreading out), like rings on still water.
//
// Technique: View Transitions API. A circular hole is cut in the flat snapshot of the OLD page, so the live
// NEW page shows through it; the crests are drawn on a canvas that lives in the new page. Falls back to an
// instant switch where the API is missing or animations are off. `apply` must change the DOM synchronously.
import { reducedMotion } from "./motion";

const DURATION = 2500; // ms (shorter = less time with the still snapshot of the old page on screen)
// A real ripple front decelerates only slightly: mostly steady, a touch quicker at the start.
const EASE = (t) => 0.55 * t + 0.45 * (1 - Math.pow(1 - t, 2));
// used by the fish: 0..1 progress of the wavefront at time-fraction t
export const rippleFront = EASE;

const CRESTS = 6;       // size of the trailing packet
const SPACING = 62;     // px between crests (the "wavelength")

// Rectangle with a circular hole (even-odd). Arcs, so the edge is a true circle at any radius.
export const circleHole = (cx, cy, r, W, H) => {
  const rr = Math.max(0.01, r);
  const m = 40;
  return `path(evenodd, "M${-m} ${-m}H${W + m}V${H + m}H${-m}Z M${(cx - rr).toFixed(2)} ${cy.toFixed(2)}A${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(cx + rr).toFixed(2)} ${cy.toFixed(2)}A${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(cx - rr).toFixed(2)} ${cy.toFixed(2)}Z")`;
};

// Crests: a light ridge with a darker trough just outside it, which is how a ripple reads on water.
export const crestCanvas = (cx, cy, maxR, W, H, onDark) => {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:2147483000`;
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const trough = onDark ? 0.34 : 0.28;  // trough is the visible part on a light page
  const ridge = onDark ? 0.5 : 0.85;

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    const front = maxR * EASE(t);
    const fade = Math.pow(1 - t, 0.7);
    const ring = (r, width, rgba) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = rgba;
      ctx.stroke();
    };
    // leading edge: the sharpest line, right on the wavefront
    ring(Math.max(0.5, front - 1.5), 1.6, `rgba(255,255,255,${(ridge * 0.9 * fade).toFixed(3)})`);
    ring(front + 1.5, 2.2, `rgba(6,24,28,${(trough * 0.7 * fade).toFixed(3)})`);
    for (let k = 0; k < CRESTS; k++) {
      const r = front - SPACING * (k + 1) * (1 + k * 0.05);
      if (r < 3) continue;
      // each crest weaker than the last, and weaker still the larger it grows
      const a = Math.pow(0.66, k) * fade / Math.sqrt(1 + r / 380);
      const w = Math.max(1.2, 6.5 * Math.pow(0.78, k));
      ring(r + w * 1.1, w * 1.6, `rgba(6,24,28,${(trough * a).toFixed(3)})`);   // trough
      ring(r - w * 0.2, w * 0.8, `rgba(255,255,255,${(ridge * a).toFixed(3)})`); // ridge
    }
  };
  return { cv, draw };
};

export const themeWave = (x, y, apply) => {
  const root = document.documentElement;
  if (reducedMotion() || typeof document.startViewTransition !== "function") {
    apply();
    return;
  }
  const W = window.innerWidth;
  const H = window.innerHeight;
  const maxR = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 70;

  root.classList.add("theme-switching"); // pauses the body's colour fade so the new theme is crisp
  let crest = null;
  let raf = 0;
  let vt;
  try {
    vt = document.startViewTransition(() => {
      apply();
      crest = crestCanvas(x, y, maxR, W, H, root.classList.contains("dark"));
      document.body.appendChild(crest.cv);
    });
  } catch {
    apply();
    root.classList.remove("theme-switching");
    return;
  }

  const done = () => {
    window.dispatchEvent(new Event("water:ripple-end"));
    cancelAnimationFrame(raf);
    crest?.cv.remove();
    setTimeout(() => root.classList.remove("theme-switching"), 400);
  };
  vt.finished.then(done, done);
  vt.ready
    .then(() => {
      const frames = [];
      const steps = 60;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        frames.push({ offset: t, clipPath: circleHole(x, y, maxR * EASE(t), W, H) });
      }
      window.dispatchEvent(new CustomEvent("water:ripple", { detail: { x, y, t0: performance.now(), duration: DURATION, maxR } }));
      const anim = root.animate(frames, { duration: DURATION, easing: "linear", fill: "forwards", pseudoElement: "::view-transition-old(root)" });
      // draw the crests off the same clock as the reveal, so they stay locked to the wavefront
      const tick = () => {
        const t = Math.min(1, (anim.currentTime || 0) / DURATION);
        crest?.draw(t);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    })
    .catch(done);
};
