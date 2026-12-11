// Everything the recruiter features show is DERIVED from the résumé content in mock/ (no new claims are written here).
import { certifications, education, profile, skillGroups } from "../mock/mock";
import { shelfItems } from "../mock/shelf";

export const roles = shelfItems.filter((i) => i.group === "role");
export const impact = shelfItems.filter((i) => i.group === "impact");
export const projects = shelfItems.filter((i) => i.group === "build");
export const employer = (roles[0]?.kicker || "").split(" / ")[0];
export const email = profile.socials.find((s) => s.label === "Email");
export const github = profile.socials.find((s) => s.label === "GitHub");
export const linkedin = profile.socials.find((s) => s.label === "LinkedIn");
export { certifications, education, profile, skillGroups };
