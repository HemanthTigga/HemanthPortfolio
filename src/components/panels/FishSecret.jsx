import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { RESUME_URL } from "../../mock/mock";
import { closePanel, openPanel } from "../../lib/panels";
import { email, impact, profile } from "../../lib/resumeData";

/* Unlocked by feeding the pond five times. The reward: a golden koi now swims in the pond and keeps the visitor company
   for the rest of the visit, and this card hands them the pitch (the three results, in ten seconds) with the next step.
   Everything shown is read from the résumé content. */
const FishSecret = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(email.handle); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { window.location.href = email.href; }
  };
  const top = impact.slice(0, 3);

  return (
    <div className="secret-card px-7 pb-8 pt-9 text-center sm:px-10">
      <div aria-hidden="true" className="secret-koi mx-auto mb-4 h-3 w-3 rounded-full" />
      <p className="lbl" style={{ color: "var(--koi)" }}>Secret unlocked</p>
      <h2 className="display t-h3 mt-3 !text-[clamp(1.8rem,1.3rem+1.8vw,2.5rem)] outline-none" data-autofocus tabIndex={-1}>You found the pond’s secret.</h2>
      <p className="t-body mt-3 text-muted-foreground">A golden koi has joined the pond. It will follow your cursor and keep you company while you look around.</p>

      <div className="mx-auto mt-7 max-w-[440px] text-left">
        <p className="lbl text-center text-muted-foreground">Three results, in ten seconds</p>
        <ul className="mt-3 divide-y" style={{ borderColor: "var(--rule)" }}>
          {top.map((i) => (
            <li key={i.id} className="py-3" style={{ borderColor: "var(--rule)" }}>
              <div className="font-serif-display text-[1.25rem] leading-tight">{i.title}</div>
              <div className="lbl mt-1 !text-[10.5px] text-muted-foreground">{i.meta}</div>
            </li>
          ))}
        </ul>
      </div>

      <p className="t-small mt-6 text-muted-foreground">{profile.tagline}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <a href={RESUME_URL} download className="nav-resume lbl inline-flex">Résumé ↓</a>
        {email && <a href={email.href} className="box-label lbl">Say hello</a>}
        {email && (
          <button type="button" onClick={copy} className="box-label lbl" aria-live="polite">
            {copied ? <><Check size={12} strokeWidth={2} /> Copied</> : <><Copy size={12} strokeWidth={1.8} /> Copy email</>}
          </button>
        )}
        <button type="button" onClick={() => openPanel("match")} className="box-label lbl">Skill match</button>
        <button type="button" onClick={() => openPanel("recruiter")} className="box-label lbl">Recruiter view</button>
      </div>
      <button type="button" onClick={closePanel} className="lbl mt-6 text-muted-foreground underline-offset-4 hover:underline">Back to the pond</button>
    </div>
  );
};

export default FishSecret;
