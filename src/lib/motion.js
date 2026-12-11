// One source of truth for "should things animate?"
//  · default: animations ON for everyone (the system "reduce motion" setting is deliberately not used as the default:
//    Windows turns it on whenever "animation effects" are off, which silently disabled the whole site)
//  · a visitor can turn animations off (or back on) with the Motion toggle; remembered, applied on reload
// Everything reads reducedMotion(); CSS reads <html data-motion="reduce|full">.
const KEY = "motion";

export const osReduces = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const getMotionPref = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "full" || v === "reduce" ? v : null;
  } catch {
    return null;
  }
};

export const reducedMotion = () => {
  const p = getMotionPref();
  return p === "reduce"; // no saved choice = animations on
};

export const applyMotionAttr = () => {
  document.documentElement.dataset.motion = reducedMotion() ? "reduce" : "full";
};

// Effects read the setting once at mount, so a reload is the simplest reliable way to apply a change.
export const setMotion = (mode) => {
  try { localStorage.setItem(KEY, mode); } catch { /* ignore */ }
  window.location.reload();
};

applyMotionAttr();
