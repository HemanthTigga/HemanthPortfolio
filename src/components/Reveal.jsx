import React, { useEffect, useLayoutEffect, useRef } from "react";
import { reducedMotion } from "../lib/motion";

const observeOnce = (el, onVisible, threshold = 0.15, rootMargin = "0px 0px -6% 0px") => {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        onVisible();
        io.unobserve(el);
      }
    },
    { threshold, rootMargin },
  );
  io.observe(el);
  return () => io.disconnect();
};

/* Block reveal: clip + rise (no opacity or blur).
   The observed wrapper is never clipped (an IntersectionObserver sees a fully clipped target as invisible);
   the inner element carries the clip. className lands on the wrapper so it still takes grid/layout classes. */
const Reveal = ({ children, delay = 0, as: Tag = "div", className = "", fill = false }) => {
  const ref = useRef(null);
  const inner = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const box = inner.current;
    if (!el || !box) return undefined;
    box.style.setProperty("--reveal-delay", `${delay}ms`);
    return observeOnce(el, () => box.classList.add("is-visible"), 0.1);
  }, [delay]);
  return (
    <Tag ref={ref} className={className}>
      <div ref={inner} className={`reveal${fill ? " h-full" : ""}`}>
        {children}
      </div>
    </Tag>
  );
};

/* Word-by-word mask rise. Wrap a phrase in *asterisks* to set it in cobalt italic. */
export const Words = ({ text, as: Tag = "h2", className = "", delay = 0 }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    return observeOnce(el, () => el.classList.add("is-visible"), 0.1, "0px");
  }, []);

  const words = [];
  text.split("*").forEach((seg, si) => {
    seg.split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, em: si % 2 === 1 }));
  });

  return (
    <Tag ref={ref} className={`words ${className}`} aria-label={text.replace(/\*/g, "")}>
      {words.map(({ w, em }, i) => (
        <React.Fragment key={i}>
          <span className="mw" aria-hidden="true" style={{ "--i": i, "--d": `${delay}ms` }}>
            <span>{em ? <em>{w}</em> : w}</span>
          </span>{" "}
        </React.Fragment>
      ))}
    </Tag>
  );
};

/* Count-up for figures like "85%+", "50K+", "1.5+".
   The final value is in the markup from the start: it animates down to 0 and back up only once the
   figure is actually on screen, so a missed observer or reduced motion always leaves the real number. */
// the figure, with its unit (+, %, K+) picked out in the warm accent
const paint = (el, num, suffix) => {
  el.textContent = num;
  if (suffix) {
    const u = document.createElement("span");
    u.className = "stat-suffix";
    u.textContent = suffix;
    el.appendChild(u);
  }
};
export const CountUp = ({ value, duration = 1600 }) => {
  const ref = useRef(null);
  // show the starting value (0) before the first paint, so the finished number is never visible before it counts up
  useLayoutEffect(() => {
    const el = ref.current;
    const m = /^(\d+(?:\.\d+)?)(.*)$/.exec(value);
    if (!el || !m || reducedMotion()) return;
    paint(el, (0).toFixed((m[1].split(".")[1] || "").length), m[2]);
  }, [value]);
  useEffect(() => {
    const el = ref.current;
    const m = /^(\d+(?:\.\d+)?)(.*)$/.exec(value);
    if (!el || !m || reducedMotion()) return undefined;
    const target = parseFloat(m[1]);
    const decimals = (m[1].split(".")[1] || "").length;
    const suffix = m[2];
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const frame = (now) => {
          const t = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - t, 4);
          paint(el, (target * eased).toFixed(decimals), suffix);
          if (t < 1) raf = requestAnimationFrame(frame);
          else paint(el, m[1], suffix);
        };
        raf = requestAnimationFrame(frame);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.textContent = value;
    };
  }, [value, duration]);
  return <span ref={ref} aria-label={value}>{value}</span>;
};

export default Reveal;
