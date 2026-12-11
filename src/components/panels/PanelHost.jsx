import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { closePanel, usePanel } from "../../lib/panels";
import { sfx } from "../../lib/sfx";
import { startScroll, stopScroll } from "../../lib/scroll";
import RecruiterView from "./RecruiterView";
import SkillMatch from "./SkillMatch";
import FishSecret from "./FishSecret";

const TITLES = { recruiter: "Recruiter view", match: "Skill match", secret: "You found it" };
const FOCUSABLE = 'a[href], button:not([disabled]), textarea, input, [tabindex]:not([tabindex="-1"])';

/* One overlay shell for every panel: focus moves in and is trapped, Esc closes only this layer, the page behind does not
   scroll or react (no shelf arrows, no pond feeding), and everything is restored exactly as it was on close. */
const PanelHost = () => {
  const open = usePanel();
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stopScroll();
    sfx.panelOpen();
    const el = box.current;
    (el?.querySelector("[data-autofocus]") || el)?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); closePanel(); return; }
      if (e.key === "Tab" && el) {
        const f = [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        return;
      }
      if (e.key.startsWith("Arrow")) e.stopPropagation(); // the shelf must not slide behind a panel (the default action still happens)
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      startScroll();
      sfx.panelClose();
    };
  }, [open]);

  if (!open) return null;
  const Body = { recruiter: RecruiterView, match: SkillMatch, secret: FishSecret }[open];
  const wide = open !== "secret";
  return (
    <div
      className="panel-backdrop fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6"
      data-nofeed
      onMouseDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={TITLES[open]}
        tabIndex={-1}
        data-lenis-prevent
        data-nofeed
        className={`panel-sheet relative w-full ${wide ? "sm:max-w-[920px]" : "sm:max-w-[520px]"} overflow-y-auto outline-none`}
      >
        <button type="button" onClick={closePanel} aria-label="Close" className="nav-icon absolute right-3 top-3 z-10">
          <X size={16} strokeWidth={1.8} />
        </button>
        <Body />
      </div>
    </div>
  );
};

export default PanelHost;
