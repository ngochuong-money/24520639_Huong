import {
  Bot,
  Activity,
  GitCompareArrows,
  FileCheck,
} from 'lucide-react';

import styles from '../styles/Page.module.css';

const tools = [
  {
    title: 'Evidence telemetry',
    description: 'Inspect FPS, recoil and synchronization.',
    icon: Activity,
  },
  {
    title: 'Ban timeline comparison',
    description: 'Compare ban records with evidence timestamps.',
    icon: GitCompareArrows,
  },
  {
    title: 'Community appeal',
    description: 'Prepare appeals with explicit human consent.',
    icon: FileCheck,
  },
];

export default function CopilotPage() {
  return (
    <section className={styles.page} aria-labelledby="page-title">
      <header>
        <p className={styles.eyebrow}>Agentic WebMCP</p>

        <h1 id="page-title" className={styles.title}>
          AI Copilot
        </h1>

        <p className={styles.description}>
          An evidence-focused workspace for human users
          and browser AI agents.
        </p>
      </header>

      <div className={styles.grid}>
        {tools.map(({ title, description, icon: Icon }) => (
          <article key={title} className={styles.card}>
            <span className={styles.cardIcon}>
              <Icon size={22} aria-hidden="true" />
            </span>

            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>

      <section
        className={styles.workspace}
        aria-labelledby="copilot-heading"
      >
        <div className={styles.emptyState}>
          <Bot size={48} aria-hidden="true" />

          <h2 id="copilot-heading">Agent workspace</h2>

          <p>
            WebMCP tools are not connected yet.
            Human consent will be required for all agent mutations.
          </p>
        </div>
      </section>
    </section>
  );
}
