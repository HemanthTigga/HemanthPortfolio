// Makes the browser's Back button (and the phone's back gesture) close whatever is open: the book detail sheet, the recruiter
// view, the skill match, the pond secret. Opening one pushes a history entry on the same address; closing it by Back pops
// it, and closing it with the X or Esc pops it too, so the history never fills up with leftovers.
//
//   const id = pushLayer(close)   // `close` hides the UI (it must NOT call popLayer itself)
//   popLayer(id)                  // call this to close from the UI; returns true if it started the Back for you
const layers = []; // { id, close }
let seq = 0;

export const pushLayer = (close) => {
  const id = ++seq;
  try { window.history.pushState({ layer: id }, ""); } catch { /* history unavailable */ }
  layers.push({ id, close });
  return id;
};

/** Close from the UI. If the layer is the top one and its history entry is current, go Back and let the popstate finish the job. */
export const popLayer = (id) => {
  const top = layers[layers.length - 1];
  if (top && top.id === id && window.history.state && window.history.state.layer === id) {
    window.history.back(); // the popstate handler below runs `close`
    return true;
  }
  const i = layers.findIndex((l) => l.id === id);
  if (i >= 0) layers.splice(i, 1);
  return false;
};

if (typeof window !== "undefined") {
  // a reload while a layer was open leaves a stale state behind: clear it so Back behaves
  try { if (window.history.state && window.history.state.layer) window.history.replaceState(null, ""); } catch { /* ignore */ }
  window.addEventListener("popstate", (e) => {
    const sid = e.state && e.state.layer;
    // we landed on an entry older than these layers: close each of them, newest first
    while (layers.length && (sid == null || layers[layers.length - 1].id > sid)) layers.pop().close();
    // Forward onto a layer whose UI is already closed: nothing to show, so tidy the ghost entry
    if (sid != null && !layers.some((l) => l.id === sid)) { try { window.history.replaceState(null, ""); } catch { /* ignore */ } }
  });
}
