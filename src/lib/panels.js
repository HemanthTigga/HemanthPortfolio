// A tiny store for the overlay panels (recruiter view, skill match, pond secret).
// Anything can open one: the nav, the recruiter card, the hero, the pond. Same pattern as lib/sfx.js.
import { useSyncExternalStore } from "react";

let state = { open: null, trigger: null };
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getOpen = () => state.open;
export const usePanel = () => useSyncExternalStore(subscribe, getOpen, () => null);

/** name: "recruiter" | "match" | "secret" */
export const openPanel = (name) => {
  state = { open: name, trigger: document.activeElement };
  emit();
};
export const closePanel = () => {
  const t = state.trigger;
  state = { open: null, trigger: null };
  emit();
  setTimeout(() => t?.focus?.({ preventScroll: true }), 0); // hand focus back to what opened it
};
