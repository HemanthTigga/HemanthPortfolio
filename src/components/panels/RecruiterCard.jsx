import React, { useEffect, useState } from "react";
import { ChevronDown, Download, X } from "lucide-react";
import { RESUME_URL } from "../../mock/mock";
import { openPanel, usePanel } from "../../lib/panels";
import { employer, profile } from "../../lib/resumeData";

const KEY = "rc-dismissed";
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

/* A small card for the person skimming the page: who, where, three numbers, and the next step.
   It shows up once the opening is over and the visitor is past the hero, stays out of the way, and can be dismissed
   or folded into a tab. Everything on it is read from the résumé content. */
const RecruiterCard = () => {
  const panel = usePanel();
  const [ready, setReady] = useState(false);
  const [past, setPast] = useState(false);
  const [dismissed, setDismissed] = useState(() => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [folded, setFolded] = useState(isPhone);
  const [covered, setCovered] = useState(false);   // the hero detail sheet is open
  const [atContact, setAtContact] = useState(false);

  // wait for the opening animation (the "site:open" event), then a few seconds more
  useEffect(() => {
    let t;
    const go = () => { t = setTimeout(() => setReady(true), 6000); };
    if (document.documentElement.dataset.intro === "on") window.addEventListener("site:open", go, { once: true });
    else go();
    return () => { clearTimeout(t); window.removeEventListener("site:open", go); };
  }, []);

  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { // the shelf's detail sheet locks the body scroll: step aside while it is open
    const check = () => setCovered(document.body.style.overflow === "hidden");
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => { // the contact form is already the call to action there
    const el = document.getElementById("contact");
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const show = ready && past && !dismissed && !covered && !atContact && !panel;
  const dismiss = () => { setDismissed(true); try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ } };
  const stats = profile.stats.slice(0, 3);

  return (
    <aside
      data-nofeed
      aria-label="Recruiter quick facts"
      className="nav-glass fixed bottom-3 right-3 z-[50] w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-3xl"
      style={{
        transform: show ? "translateY(0)" : "translateY(140%)",
        opacity: show ? 1 : 0,
        pointerEvents: show ? "auto" : "none",
        transition: "transform .8s var(--ease-out), opacity .5s",
      }}
    >
      {folded ? (
        <button type="button" onClick={() => setFolded(false)} className="lbl flex w-full items-center justify-between gap-3 px-5 py-3.5" tabIndex={show ? 0 : -1}>
          <span className="flex items-center gap-2.5"><span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: "var(--koi)", boxShadow: "0 0 12px var(--koi)" }} />Hiring? Quick facts</span>
          <ChevronDown size={14} strokeWidth={1.8} className="rotate-180" />
        </button>
      ) : (
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="lbl text-muted-foreground">Hiring? The 10-second version</p>
            <span className="-mr-2 -mt-2 flex">
              <button type="button" onClick={() => setFolded(true)} aria-label="Fold into a tab" className="nav-icon !h-8 !w-8" tabIndex={show ? 0 : -1}><ChevronDown size={15} strokeWidth={1.8} /></button>
              <button type="button" onClick={dismiss} aria-label="Dismiss" className="nav-icon !h-8 !w-8" tabIndex={show ? 0 : -1}><X size={15} strokeWidth={1.8} /></button>
            </span>
          </div>
          <h2 className="display mt-2 text-[1.45rem] leading-tight" style={{ fontWeight: 400 }}>{profile.name}</h2>
          <p className="t-small text-muted-foreground">{profile.title} · {employer}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-serif-display text-[1.55rem] leading-none tracking-tight">{s.value}</div>
                <div className="lbl mt-1.5 !text-[10.5px] text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={RESUME_URL} download className="nav-resume lbl inline-flex" tabIndex={show ? 0 : -1}><Download size={13} strokeWidth={1.8} /> Résumé</a>
            <button type="button" onClick={() => openPanel("recruiter")} className="box-label lbl" tabIndex={show ? 0 : -1}>Recruiter view</button>
            <button type="button" onClick={() => openPanel("match")} className="box-label lbl" tabIndex={show ? 0 : -1}>Skill match</button>
          </div>
        </div>
      )}
    </aside>
  );
};

export default RecruiterCard;
