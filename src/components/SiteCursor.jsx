import React, { useEffect, useRef } from "react";
import { reducedMotion } from "../lib/motion";

/* Soft ring cursor for the rest of the page (the shelf hero has its own). Fine pointers only. */
const SiteCursor = () => {
  const ref = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return undefined;
    const el = ref.current;
    const reduce = reducedMotion();
    document.documentElement.classList.add("sc");
    let x = -100, y = -100, cx = -100, cy = -100, raf = 0, state = "off", seen = false, mag = null;
    const unstick = () => { if (mag) { mag.style.transform = ""; mag = null; } };

    const setState = (s) => {
      if (s === state) return;
      state = s;
      el.className = `site-cursor ${s}`;
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!seen) { seen = true; cx = x; cy = y; }
      const t = e.target;
      if (!(t instanceof Element)) return;
      const m = !reduce ? t.closest("[data-magnetic]") : null;
      if (m !== mag) unstick();
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = Math.max(-10, Math.min(10, (x - (r.left + r.width / 2)) * 0.22));
        const dy = Math.max(-8, Math.min(8, (y - (r.top + r.height / 2)) * 0.28));
        m.style.transform = `translate(${dx}px, ${dy}px)`;
        mag = m;
      }
      if (t.closest(".shelf-hero, input, textarea, select")) setState("off");
      else if (t.closest("a, button, label, summary, [role='button']")) setState("link");
      else setState("");
    };
    const onLeave = () => { setState("off"); unstick(); };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const k = reduce ? 1 : 0.2;
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      el.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("sc");
    };
  }, []);

  return (
    <div ref={ref} className="site-cursor off" aria-hidden="true">
      <i className="sc-ring" />
      <i className="sc-dot" />
    </div>
  );
};

export default SiteCursor;
