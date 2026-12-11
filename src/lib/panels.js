// A tiny store for the overlay panels (recruiter view, skill match, pond secret).
// Anything can open one: the nav, the recruiter card, the hero, the pond. Same pattern as lib/sfx.js.
import { useSyncExternalStore } from "react";
import { popLayer, pushLayer } from "./backStack";

let state = { open: null, trigger: null };
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getOpen = () => state.open;
export const usePanel = () => useSyncExternalStore(subscribe, getOpen, () => null);

let layerId = null; // the history entry for the open panel (so Back closes it)

/** name: "recruiter" | "match" | "secret". Switching from one panel to another keeps the same history entry. */
export const openPanel = (name) => {
  const switching = state.open !== null;
  state = { open: name, trigger: switching ? state.trigger : document.activeElement };
  if (!switching) layerId = pushLayer(hide);
  emit();
};
// hide the UI (called by Back/popstate, or directly when there is no history entry to pop)
const hide = () => {
  const t = state.trigger;
  layerId = null;
  state = { open: null, trigger: null };
  emit();
  setTimeout(() => t?.focus?.({ preventScroll: true }), 0); // hand focus back to what opened it
};
/** the X, Esc, backdrop and "Close" buttons: go Back if there is an entry for it, else just hide */
export const closePanel = () => {
  if (state.open === null) return;
  if (layerId != null && popLayer(layerId)) return;
  hide();
};
