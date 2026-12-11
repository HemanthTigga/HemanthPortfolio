import React from "react";
import { Download, Mail } from "lucide-react";
import { RESUME_URL } from "../../mock/mock";
import { closePanel, openPanel } from "../../lib/panels";
import { certifications, education, email, employer, github, impact, linkedin, profile, projects, roles, skillGroups } from "../../lib/resumeData";

const H = ({ children }) => <h3 className="lbl mb-4 mt-9 border-b pb-2 text-muted-foreground" style={{ borderColor: "var(--rule)" }}>{children}</h3>;

/* The whole résumé on one scannable page. Every line is read from the site's own résumé content. */
const RecruiterView = () => (
  <div className="px-6 pb-8 pt-8 sm:px-10 sm:pb-10">
    <p className="lbl text-cobalt">Recruiter view · the short version</p>
    <h2 className="display t-h3 mt-3 !text-[clamp(2rem,1.4rem+2.4vw,3rem)]">{profile.name}</h2>
    <p className="t-body-lg mt-1 text-muted-foreground">{profile.title} · {profile.location}</p>

    <div className="mt-5 flex flex-wrap gap-2">
      <a href={RESUME_URL} download className="nav-resume lbl inline-flex"><Download size={13} strokeWidth={1.8} /> Résumé</a>
      {email && <a href={email.href} className="box-label lbl"><Mail size={12} strokeWidth={1.8} /> {email.handle}</a>}
      {github && <a href={github.href} target="_blank" rel="noreferrer" className="box-label lbl">GitHub</a>}
      {linkedin && <a href={linkedin.href} target="_blank" rel="noreferrer" className="box-label lbl">LinkedIn</a>}
      <button type="button" onClick={() => openPanel("match")} className="box-label lbl">Match my skills to a job</button>
    </div>

    <p className="t-body mt-7 max-w-[68ch] outline-none" data-autofocus tabIndex={-1}>{profile.bio[0]}</p>

    <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden border sm:grid-cols-4" style={{ borderColor: "var(--rule)", background: "var(--rule)" }}>
      {profile.stats.map((s) => (
        <div key={s.label} className="p-4" style={{ background: "hsl(var(--background))" }}>
          <div className="font-serif-display t-num-sm !text-[2rem]">{s.value}</div>
          <div className="lbl mt-2 text-muted-foreground">{s.label}</div>
        </div>
      ))}
    </div>

    <H>Experience · {employer}</H>
    {roles.map((r) => (
      <div key={r.id} className="mb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h4 className="font-serif-display t-h3 !text-[1.35rem]">{r.title}</h4>
          <span className="lbl text-muted-foreground">{r.when}</span>
        </div>
        <p className="t-small mt-1 text-muted-foreground">{r.summary}</p>
        <ul className="t-small mt-2 list-disc space-y-1 pl-5">
          {r.points.map((p) => <li key={p}>{p}</li>)}
        </ul>
      </div>
    ))}

    <H>Results</H>
    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {impact.map((i) => (
        <li key={i.id}>
          <div className="font-serif-display text-[1.1rem]">{i.title}</div>
          <p className="t-small text-muted-foreground">{i.summary}</p>
        </li>
      ))}
    </ul>

    <H>Projects</H>
    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {projects.map((i) => (
        <li key={i.id}>
          <div className="font-serif-display text-[1.1rem]">{i.title}</div>
          <p className="t-small text-muted-foreground">{i.summary}</p>
        </li>
      ))}
    </ul>

    {education.length > 0 && (
      <>
        <H>Education</H>
        {education.map((e) => (
          <div key={e.school} className="mb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h4 className="font-serif-display t-h3 !text-[1.35rem]">{e.school}</h4>
              <span className="lbl text-muted-foreground">{e.when}</span>
            </div>
            <p className="t-small mt-1 text-muted-foreground">{e.degree} · {e.place}</p>
          </div>
        ))}
      </>
    )}

    {certifications.length > 0 && (
      <>
        <H>Certifications</H>
        <ul className="space-y-2">
          {certifications.map((c) => (
            <li key={c.name} className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-serif-display text-[1.1rem]">{c.name}{c.issuer ? <span className="t-small text-muted-foreground"> · {c.issuer}</span> : null}</span>
              {c.when && <span className="lbl text-muted-foreground">{c.when}</span>}
            </li>
          ))}
        </ul>
      </>
    )}

    <H>Skills</H>
    <dl className="space-y-3">
      {skillGroups.map((g) => (
        <div key={g.title} className="grid gap-1 sm:grid-cols-[220px_1fr]">
          <dt className="lbl text-muted-foreground">{g.title}</dt>
          <dd className="t-small">{g.items.join(" · ")}</dd>
        </div>
      ))}
    </dl>

    <div className="mt-9 flex flex-wrap gap-2">
      <button type="button" onClick={closePanel} className="box-label lbl">Back to the site</button>
    </div>
  </div>
);

export default RecruiterView;
