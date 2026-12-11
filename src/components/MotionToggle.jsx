import React from "react";
import { Pause, Sparkles } from "lucide-react";
import { reducedMotion, setMotion } from "../lib/motion";

/* Visible override for animations. Defaults to the system setting; the choice is remembered. */
const MotionToggle = ({ className = "", size = 12, tabIndex }) => {
  const off = reducedMotion();
  return (
    <button
      type="button"
      className={className}
      tabIndex={tabIndex}
      onClick={() => setMotion(off ? "full" : "reduce")}
      aria-pressed={!off}
      aria-label={off ? "Animations off. Click to turn on" : "Animations on. Click to turn off"}
      title={off ? "Animations off. Click to turn on" : "Animations on"}
      data-nosfx
    >
      {off ? <Pause size={size} strokeWidth={1.8} /> : <Sparkles size={size} strokeWidth={1.8} />}
    </button>
  );
};

export default MotionToggle;
