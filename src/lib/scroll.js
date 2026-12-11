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
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, autoRaf: false, respectReducedMotion: false });
  // Lenis rides GSAP's ticker, so ScrollTrigger and smooth scroll share one clock.
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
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
