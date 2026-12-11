// One place for page scrolling: Lenis smooth scroll, with a native fallback.
// Everything that scrolls the page (nav, hero links, detail sheet CTA) goes through scrollToId.
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";
import { reducedMotion } from "./motion";
import { sfx } from "./sfx";

let lenis = null;

export const initScroll = () => {
  if (lenis || reducedMotion()) return () => {};
  // Lenis has its own check of the OS "reduce motion" setting and turns every programmatic scroll into an instant jump when
  // it is on (and the wheel smoothing off). This site decides that itself (reducedMotion() above, the Motion toggle), so
  // someone who turned animations ON here gets them even if the system setting is on.
  lenis = new Lenis({ lerp: 0.07, wheelMultiplier: 0.95, smoothWheel: true, autoRaf: false, respectReducedMotion: false });
  // Lenis rides GSAP's ticker, so ScrollTrigger and smooth scroll share one clock.
  lenis.on("scroll", ScrollTrigger.update);
  // Lenis moves the page by (elapsed time x speed). Animation-frame timestamps wobble by a millisecond or two even when the
  // screen refreshes evenly, and that wobble showed up on screen as a faint beat in the scroll speed. So Lenis is fed a
  // steadier clock: it advances by the AVERAGE frame time (a slow moving average of GSAP's deltaTime), not each frame's raw
  // wobble. Same speed overall, but even steps. (Measured on a long test page: step-size wobble down by about two thirds.)
  let clock = 0;
  let avg = 16.7;
  let started = false;
  const tick = (time, deltaTime) => {
    if (!lenis) return;
    if (!started) { clock = time * 1000; started = true; }
    avg += (Math.min(deltaTime, 50) - avg) * 0.1;
    clock += avg;
    lenis.raf(clock);
  };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  if (process.env.NODE_ENV !== "production") window.__scroll = { gsap, lenis }; // dev-only: lets tests measure the scrolling
  return () => {
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
};

// Gentle ease in and out with a long, steady middle, and a travel time that grows with the distance, so a CTA scrolls
// you THROUGH the page (each section visibly passing, its reveals playing) instead of cutting to the destination.
const inOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const durationFor = (distance) => Math.min(6, Math.max(1.5, 0.9 + Math.abs(distance) / 1050));

export const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) {
    const d = durationFor(el.getBoundingClientRect().top);
    sfx.travel(d);
    lenis.scrollTo(el, { duration: d, easing: inOut });
  }
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
};

export const scrollToTop = () => {
  if (lenis) {
    const d = durationFor(window.scrollY);
    sfx.travel(d);
    lenis.scrollTo(0, { duration: d, easing: inOut });
  }
  else window.scrollTo({ top: 0, behavior: "smooth" });
};

// Used while the detail sheet is open (body overflow alone does not stop Lenis).
export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();
