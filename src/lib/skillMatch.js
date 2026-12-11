// Skill match: which of a job's requirements appear on the résumé?
// Honest by design: it only judges technologies it recognises, and says plainly when one is NOT on the résumé.
// "On the résumé" is decided by searching the résumé content itself (mock/), not by a hand-written list of claims.
import { profile, skillGroups } from "../mock/mock";
import { shelfItems } from "../mock/shelf";

// recognised technologies: label + the spellings people use. (This is a dictionary of names, not a list of claims.)
const T = (label, aliases, cs = false) => ({ label, aliases, cs });
export const VOCAB = [
  T("Java", ["Java", "Core Java", "JDK", "J2EE", "JEE"]),
  T("Java 17", ["Java 17", "Java17"]),
  T("Spring Boot", ["Spring Boot", "SpringBoot", "Spring-Boot"]),
  T("Spring", ["Spring Framework", "Spring"]),
  T("Spring Security", ["Spring Security"]),
  T("Spring Cloud", ["Spring Cloud"]),
  T("Hibernate", ["Hibernate"]),
  T("JPA", ["JPA", "Java Persistence"], true),
  T("Microservices", ["Microservices", "Microservice", "Micro-services"]),
  T("REST APIs", ["RESTful APIs", "RESTful API", "REST APIs", "REST API", "RESTful", "REST"], true),
  T("GraphQL", ["GraphQL"]),
  T("Apache Kafka", ["Apache Kafka", "Kafka"]),
  T("RabbitMQ", ["RabbitMQ"]),
  T("Event-driven architecture", ["Event-driven", "Event driven"]),
  T("Multithreading", ["Multithreading", "Multi-threading", "Concurrency", "Concurrent programming"]),
  T("PostgreSQL", ["PostgreSQL", "Postgres", "Postgre SQL"]),
  T("Oracle", ["Oracle"]),
  T("MySQL", ["MySQL"]),
  T("MongoDB", ["MongoDB", "Mongo DB"]),
  T("SQL", ["SQL"], true),
  T("PL/SQL", ["PL/SQL", "PLSQL"]),
  T("NoSQL", ["NoSQL"]),
  T("Redis", ["Redis"]),
  T("Elasticsearch", ["Elasticsearch", "Elastic Search"]),
  T("Docker", ["Docker", "Containerization", "Containerisation"]),
  T("Kubernetes", ["Kubernetes", "K8s"]),
  T("CI/CD", ["CI/CD", "CICD", "CI-CD", "Continuous Integration", "Continuous Delivery", "Continuous Deployment"]),
  T("GitLab CI/CD", ["GitLab CI/CD", "GitLab CI", "GitLab"]),
  T("Jenkins", ["Jenkins"]),
  T("Git", ["Git"], true),
  T("Maven", ["Maven"]),
  T("Gradle", ["Gradle"]),
  T("JUnit", ["JUnit 5", "JUnit5", "JUnit"]),
  T("Mockito", ["Mockito"]),
  T("Integration testing", ["Integration Testing", "Integration Tests"]),
  T("Test automation", ["Test Automation", "Automated testing", "TDD", "Unit testing", "Unit tests"]),
  T("Postman", ["Postman"]),
  T("OAuth2", ["OAuth2", "OAuth 2.0", "OAuth"]),
  T("JWT", ["JWT", "JSON Web Token"], true),
  T("Design patterns", ["Design Patterns"]),
  T("OOP", ["OOP", "Object-oriented", "Object oriented"]),
  T("Debugging", ["Debugging", "Troubleshooting"]),
  T("API integration", ["API Integration", "Third-party integration"]),
  T("AWS", ["AWS", "Amazon Web Services", "EC2", "S3", "Lambda"], true),
  T("Azure", ["Azure"]),
  T("Google Cloud", ["GCP", "Google Cloud"]),
  T("Terraform", ["Terraform"]),
  T("Linux", ["Linux", "Unix"]),
  T("Python", ["Python"]),
  T("JavaScript", ["JavaScript", "Java Script"]),
  T("TypeScript", ["TypeScript"]),
  T("Node.js", ["Node.js", "NodeJS", "Node js"]),
  T("React", ["React.js", "ReactJS", "React"]),
  T("Angular", ["Angular"]),
  T("Go", ["Golang"]),
  T("C#", ["C#"]),
  T(".NET", [".NET", "dotnet"]),
  T("C++", ["C++"]),
  T("Scala", ["Scala"]),
  T("Kotlin", ["Kotlin"]),
  T("Agile", ["Agile", "Scrum", "Kanban"]),
  T("Machine learning", ["Machine Learning", "ML"], true),
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// boundaries that treat letters and digits as part of a word ("Java" must not match inside "JavaScript")
const build = (t) => new RegExp(`(?<![A-Za-z0-9])(?:${[...t.aliases].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![A-Za-z0-9])`, t.cs ? "g" : "gi");
const RES = VOCAB.map((t) => ({ ...t, re: build(t) }));

// the résumé, as searchable text
const itemText = (i) => [i.title, i.summary, ...(i.points || []), ...(i.tags || [])].join(" · ");
const CORPUS = [...profile.bio, ...skillGroups.flatMap((g) => g.items), ...shelfItems.map(itemText)].join("\n");
const hit = (t, text) => { t.re.lastIndex = 0; return t.re.test(text); };

// Terms for which a more specific sibling is also on the résumé shouldn't count "Spring" via "Spring Boot" twice etc.,
// but a plain mention is still real evidence, so the corpus test is simply "does the résumé text contain it".
const onResume = (t) => hit(t, CORPUS);

const evidenceFor = (t) => {
  const out = [];
  for (const i of shelfItems) if (hit(t, itemText(i))) out.push({ title: i.title, text: i.summary });
  if (out.length) return out.slice(0, 2);
  const g = skillGroups.find((g) => g.items.some((x) => hit(t, x)));
  return g ? [{ title: g.title, text: "Listed under this skill group on my résumé." }] : [];
};

/** Find the recognised technologies in `text`; longest spelling wins ("Spring Boot" is not also "Spring"). */
export const matchSkills = (text) => {
  const cands = [];
  for (const t of RES) {
    t.re.lastIndex = 0;
    let m;
    while ((m = t.re.exec(text))) cands.push({ t, start: m.index, end: m.index + m[0].length });
  }
  cands.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const taken = [];
  const seen = new Set();
  const found = [];
  for (const c of cands) {
    if (taken.some((x) => c.start < x.end && c.end > x.start)) continue;
    taken.push(c);
    if (seen.has(c.t.label)) continue;
    seen.add(c.t.label);
    found.push({ c });
  }
  found.sort((a, b) => a.c.start - b.c.start);
  return found.map(({ c }) => {
    const on = onResume(c.t);
    return { label: c.t.label, on, evidence: on ? evidenceFor(c.t) : [] };
  });
};

export const SUGGESTIONS = ["Java", "Spring Boot", "Microservices", "Kafka", "PostgreSQL", "Docker", "Kubernetes", "REST APIs", "JUnit", "AWS", "Python", "React"];
