import { useEffect } from "react";
import { gsap, ScrollTrigger, SplitText } from "../lib/gsap";
import { reducedMotion } from "../lib/motion";

/* All GSAP scroll choreography lives here. It is gated so nothing runs under
   reduced motion (system setting, unless the visitor turned animations on), and every effect starts from the element's normal visible state
   (gsap.from / fromTo), so if anything fails the page is simply static, never blank. */
const Choreography = () => {
  useEffect(() => {
    if (reducedMotion()) return undefined;
    let cleanup = () => {};
    const ctx = gsap.context(() => {
      const splits = [];
      const once = (trigger, start = "top 88%") => ({ trigger, start, once: true });

      // 1. Section rules draw themselves in from the left.
      gsap.utils.toArray('[data-gsap="rule"]').forEach((el) => {
        gsap.from(el, { scaleX: 0, transformOrigin: "left center", duration: 1.5, ease: "expo.out", scrollTrigger: once(el, "top 94%") });
      });

      // 2. The About lede "reads in": words brighten as you scroll through the paragraph.
      gsap.utils.toArray("[data-scrub]").forEach((p) => {
        const s = SplitText.create(p, { type: "words" });
        splits.push(s);
        gsap.fromTo(
          s.words,
          { opacity: 0.16 },
          { opacity: 1, ease: "none", stagger: 0.14, scrollTrigger: { trigger: p, start: "top 82%", end: "bottom 50%", scrub: 0.6 } },
        );
      });

      // 3. Big figures roll in letter by letter through a mask.
      gsap.utils.toArray("[data-split-num]").forEach((el) => {
        const s = SplitText.create(el, { type: "chars", mask: "chars" });
        splits.push(s);
        gsap.from(s.chars, { yPercent: 118, duration: 1.3, stagger: 0.07, ease: "expo.out", scrollTrigger: once(el, "top 90%") });
      });

      // 4. The stack map assembles: nodes pop outward from the centre, then the lines come up.
      const map = document.querySelector("#skills svg");
      if (map) {
        const st = once(map, "top 78%");
        gsap.from(map.querySelectorAll("g[role=button]"), {
          scale: 0.8, y: 18, transformOrigin: "50% 50%", duration: 1.1, stagger: { each: 0.06, from: "center" }, ease: "back.out(1.5)", clearProps: "transform", scrollTrigger: st,
        });
        const edges = map.querySelector("[data-edges]");
        if (edges) gsap.from(edges, { opacity: 0, duration: 1.4, delay: 0.35, scrollTrigger: once(map, "top 78%") });
      }

      // 5. Hero depth: as you scroll away, the shelf recedes and the bar drifts up (transform only, no pinning).
      gsap.to(".sh-shelf", { scale: 0.9, yPercent: -5, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".sh-top", { yPercent: -45, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom 30%", scrub: true } });

      // 6. Headings lean into your scroll speed and settle back.
      const heads = gsap.utils.toArray("h2.display");
      const skew = heads.map((h) => gsap.quickTo(h, "skewY", { duration: 0.6, ease: "power3.out" }));
      ScrollTrigger.create({
        onUpdate: (self) => {
          const v = gsap.utils.clamp(-3, 3, self.getVelocity() / -480);
          skew.forEach((set) => set(v));
        },
      });
      // onUpdate stops firing when scrolling stops, so settle flat explicitly.
      const settle = () => skew.forEach((set) => set(0));
      ScrollTrigger.addEventListener("scrollEnd", settle);

      // fonts change layout (the big type is webfont): measure again once they're in.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      cleanup = () => {
        ScrollTrigger.removeEventListener("scrollEnd", settle);
        splits.forEach((s) => s.revert());
      };
    });

    return () => {
      cleanup();
      ctx.revert();
    };
  }, []);

  return null;
};

export default Choreography;
