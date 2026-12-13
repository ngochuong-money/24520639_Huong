import styles from "./Career.module.css";

interface SkillArea {
  id: string;
  number: string;
  title: string;
  description: string;
  technologies: string[];
  evidence: string;
}

const skills: SkillArea[] = [
  {
    id: "type-safety",
    number: "01",
    title: "Strict Typing & Runtime Schemas",
    description:
      "Build reliable applications using strict TypeScript and runtime validation at external data boundaries.",
    technologies: ["TypeScript", "Zod", "Typed contracts"],
    evidence: "Exercises 0.1, 0.2 and 1.2",
  },
  {
    id: "architecture",
    number: "02",
    title: "Modern Component Architecture",
    description:
      "Develop maintainable component-based applications with reusable modules, predictable state and lifecycle cleanup.",
    technologies: ["React 19", "Hooks", "CSS Modules", "React Router"],
    evidence: "Exercises 0.1–0.2 and Sprint 1",
  },
  {
    id: "backend-security",
    number: "03",
    title: "Backend Engineering & Security",
    description:
      "Design authenticated APIs, secure media uploads, validated persistence and server-controlled authorization.",
    technologies: ["Express 5", "Mongoose 8", "Firebase", "Cloudflare R2"],
    evidence: "Exercises 1.1–1.2 and Sprint 2",
  },
  {
    id: "ci-observability",
    number: "04",
    title: "CI/CD & Observability",
    description:
      "Automate quality gates and understand application health through performance metrics, logs and error monitoring.",
    technologies: ["GitHub Actions", "Vitest", "Playwright", "Core Web Vitals"],
    evidence: "Exercise 3.1 and browser QA",
  },
  {
    id: "ai-verification",
    number: "05",
    title: "AI Verification Discipline",
    description:
      "Review AI-generated code, reproduce genuine defects, verify corrections and require human approval for sensitive actions.",
    technologies: ["AGENTS.md", "ToolLoopAgent", "Human approval", "AI Failure Audit"],
    evidence: "Exercise 2.2 and Sprint 3",
  },
  {
    id: "mcp-accessibility",
    number: "06",
    title: "MCP & Accessibility",
    description:
      "Integrate structured developer tools and evaluate accessible interfaces using automated and manual browser inspection.",
    technologies: ["MCP v2", "WCAG 2.2", "Playwright MCP", "Chrome DevTools MCP"],
    evidence: "Exercises 2.1–2.2 and Sprint 3",
  },
];

export default function CareerPage() {
  return (
    <section className={styles.page} aria-labelledby="career-title">
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Exercise 3.2</p>

        <h1 id="career-title">Career Readiness</h1>

        <p>
          Six essential skill areas for modern web developers, connected to the Lab 6 Social
          Evidence Platform.
        </p>
      </header>

      <ul className={styles.grid}>
        {skills.map((skill) => (
          <li key={skill.id} className={styles.card}>
            <span className={styles.number} aria-hidden="true">
              {skill.number}
            </span>

            <h2>{skill.title}</h2>

            <p>{skill.description}</p>

            <ul className={styles.technologies} aria-label={`${skill.title} technologies`}>
              {skill.technologies.map((technology) => (
                <li key={technology}>{technology}</li>
              ))}
            </ul>

            <p className={styles.evidence}>
              <strong>Project evidence</strong>
              <span>{skill.evidence}</span>
            </p>
          </li>
        ))}
      </ul>

      <aside className={styles.note} aria-labelledby="responsibility-title">
        <h2 id="responsibility-title">Engineering Responsibility</h2>

        <p>
          AI enhances development, but engineers remain responsible for architecture, security,
          accessibility and verified software quality.
        </p>
      </aside>
    </section>
  );
}
