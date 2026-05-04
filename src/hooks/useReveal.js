import { useEffect, useLayoutEffect, useRef, useState } from "react";

export const useReveal = (options = {}) => {
  const ref = useRef(null);
  // animate: should this element use the fade-in transition?
  // visible: has the element entered the viewport?
  const [state, setState] = useState({ visible: false, animate: true });

  // useLayoutEffect runs synchronously before the browser paints.
  // This means elements already in the viewport on load are set visible
  // before the first paint — they never flash invisible.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Reduced motion — skip animation entirely.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setState({ visible: true, animate: false });
      return;
    }

    // Already in the viewport on mount — reveal instantly, no transition.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setState({ visible: true, animate: false });
      return;
    }

    // Below the fold — watch for scroll-into-view and animate when it happens.
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setState({ visible: true, animate: true });
            io.disconnect();
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: "0px 0px -20px 0px",
        ...options,
      }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, state.visible, state.animate];
};
