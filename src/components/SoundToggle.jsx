import React, { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { getEnabled, setEnabled, subscribe } from "../lib/sfx";

/* Visible, persisted sound switch. Sound is synthesized (no files), quiet, and starts only after a click. */
const SoundToggle = ({ className = "", size = 12, tabIndex }) => {
  const on = useSyncExternalStore(subscribe, getEnabled, getEnabled);
  return (
    <button
      type="button"
      className={className}
      tabIndex={tabIndex}
      onClick={() => setEnabled(!on)}
      aria-pressed={on}
      aria-label={on ? "Sound on. Click to mute" : "Sound off. Click to turn on"}
      title={on ? "Sound on" : "Sound off"}
      data-nosfx
    >
      {on ? <Volume2 size={size} strokeWidth={1.8} /> : <VolumeX size={size} strokeWidth={1.8} />}
    </button>
  );
};

export default SoundToggle;
