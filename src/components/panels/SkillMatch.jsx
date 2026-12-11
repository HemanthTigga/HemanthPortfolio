import React, { useMemo, useState } from "react";
import { Check, Minus } from "lucide-react";
import { RESUME_URL } from "../../mock/mock";
import { closePanel } from "../../lib/panels";
import { matchSkills, SUGGESTIONS } from "../../lib/skillMatch";
import { email } from "../../lib/resumeData";

const SkillMatch = () => {
  const [text, setText] = useState("");
  const res = useMemo(() => matchSkills(text), [text]);
  const on = res.filter((r) => r.on).length;
  const add = (s) => setText((t) => (t.trim() ? `${t.trim()}, ${s}` : s));

  return (
    <div className="px-6 pb-8 pt-8 sm:px-10 sm:pb-10">
      <p className="lbl text-cobalt">Skill match</p>
      <h2 className="display t-h3 mt-3 !text-[clamp(1.8rem,1.3rem+2vw,2.6rem)]">Does my résumé cover your role?</h2>
      <p className="t-small mt-2 max-w-[60ch] text-muted-foreground">
        Paste the requirements, or tap a few technologies. I check them against my résumé and I say plainly when something is not on it.
      </p>

      <label htmlFor="sm-input" className="lbl mt-6 block text-muted-foreground">Requirements</label>
      <textarea
        id="sm-input"
        data-autofocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="e.g. Java, Spring Boot, Kafka, PostgreSQL, AWS…"
        className="mt-2 w-full resize-y border bg-transparent p-3 text-[16px] leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-[var(--cobalt)]"
        style={{ borderColor: "var(--rule-strong)", fontFamily: "var(--f-sans)" }}
      />
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Quick add">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => add(s)} className="box-label lbl">{s}</button>
        ))}
      </div>

      <div className="mt-7" aria-live="polite">
        {res.length === 0 ? (
          <p className="t-small text-muted-foreground">Nothing checked yet.</p>
        ) : (
          <>
            <p className="font-serif-display text-[1.5rem] leading-tight">
              <span className="text-cobalt">{on} of {res.length}</span> recognised requirements are on my résumé.
            </p>
            <ul className="mt-4 divide-y" style={{ borderColor: "var(--rule)" }}>
              {res.map((r) => (
                <li key={r.label} className="flex gap-3 py-3" style={{ borderColor: "var(--rule)" }}>
                  <span className="mt-0.5 shrink-0" style={{ color: r.on ? "var(--cobalt)" : "var(--koi)" }}>
                    {r.on ? <Check size={16} strokeWidth={2} aria-label="On my résumé" /> : <Minus size={16} strokeWidth={2} aria-label="Not on my résumé" />}
                  </span>
                  <div>
                    <div className="font-medium">{r.label} <span className="lbl ml-2 text-muted-foreground">{r.on ? "On my résumé" : "Not on my résumé"}</span></div>
                    {r.evidence.map((e) => (
                      <p key={e.title} className="t-small mt-1 text-muted-foreground"><span className="text-foreground">{e.title}.</span> {e.text}</p>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="t-small mt-4 text-muted-foreground">I only check technologies I recognise, and I ignore other words. This compares against my résumé only.</p>
      </div>

      <div className="mt-7 flex flex-wrap gap-2">
        <a href={RESUME_URL} download className="nav-resume lbl inline-flex">Résumé ↓</a>
        {email && <a href={email.href} className="box-label lbl">Email me</a>}
        <button type="button" onClick={closePanel} className="box-label lbl">Close</button>
      </div>
    </div>
  );
};

export default SkillMatch;
