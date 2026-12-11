import React, { useEffect, useRef, useState } from "react";
import { openPanel } from "../../lib/panels";
import { sfx } from "../../lib/sfx";

const NEED = 5;
const KEY = "pond-secret"; // remembered for the visit only so the golden koi stays; it never blocks the secret from happening again

/* Feed the pond five times (each real feed fires "pond:fed") and the secret opens: sparkles, a golden koi, and a card.
   It works on every page load. Feeding five more times after that gives another sparkle burst (no second card).
   A quiet counter shows progress. */
const FishHint = () => {
  const [label, setLabel] = useState("");
  const count = useRef(0);        // feeds since the last reward
  const cardShown = useRef(false); // the card opens once per page load
  const timer = useRef(0);
  const hide = useRef(0);

  useEffect(() => {
    const onFed = () => {
      count.current += 1;
      if (count.current >= NEED) {
        count.current = 0;
        setLabel("");
        sfx.reveal();
        window.dispatchEvent(new Event("pond:celebrate")); // sparkles, rings, and the golden koi
        try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
        if (!cardShown.current) {
          cardShown.current = true;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => openPanel("secret"), 1900); // let the pond have its moment first
        }
        return;
      }
      setLabel(`Fed the pond ${count.current} of ${NEED} · ${cardShown.current ? "another sparkle at 5" : "keep going"}`);
      clearTimeout(hide.current);
      hide.current = setTimeout(() => setLabel(""), 4200);
    };
    window.addEventListener("pond:fed", onFed);
    return () => { window.removeEventListener("pond:fed", onFed); clearTimeout(timer.current); clearTimeout(hide.current); };
  }, []);

  const show = label !== "";
  return (
    <div
      aria-live="polite"
      data-nofeed
      className="nav-glass lbl pointer-events-none fixed bottom-3 left-3 z-[50] rounded-full px-4 py-2.5 text-muted-foreground"
      style={{ opacity: show ? 1 : 0, transform: show ? "translateY(0)" : "translateY(12px)", transition: "opacity .4s, transform .5s var(--ease-out)" }}
    >
      {label}
    </div>
  );
};

export default FishHint;
