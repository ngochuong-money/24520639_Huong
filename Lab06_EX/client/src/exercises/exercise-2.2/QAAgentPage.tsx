import styles from "../../shared/styles/InfoPage.module.css";

const capabilities = [
  {
    id: "secrets",
    title: "Environment Leak Audit",
    description: "Detect potential credentials exposed in source code. Findings are redacted.",
    command: "check_env_leaks",
  },
  {
    id: "accessibility",
    title: "Accessibility Audit",
    description: "Inspect buttons and non-semantic interactive elements.",
    command: "audit_wcag_buttons",
  },
  {
    id: "snapshot",
    title: "Browser Accessibility Snapshot",
    description: "Inspect the accessibility tree using Playwright MCP.",
    command: "browser_snapshot",
  },
  {
    id: "performance",
    title: "Performance & Network",
    description: "Inspect performance traces, network requests and Console diagnostics.",
    command: "Chrome DevTools MCP",
  },
];

export default function QAAgentPage() {
  return (
    <section className={styles.page} aria-labelledby="qa-title">
      <header>
        <p className="eyebrow">EXERCISES 2.1–2.2 · SPRINT 3</p>

        <h1 id="qa-title">Developer QA Agent</h1>

        <p className={styles.lead}>
          Authorized developer tools for inspecting the Social Evidence Platform.
        </p>
      </header>

      <ul className={styles.grid}>
        {capabilities.map((item) => (
          <li key={item.id} className={styles.card}>
            <h2>{item.title}</h2>

            <p>{item.description}</p>

            <code>{item.command}</code>
          </li>
        ))}
      </ul>

      <section className={styles.panel} aria-labelledby="qa-run-title">
        <h2 id="qa-run-title">Run Developer QA</h2>

        <p>Execute the agent from the authorized local developer terminal.</p>

        <pre>
          <code>{"cd mcp-server\nnpm.cmd run build\nnpm.cmd run qa"}</code>
        </pre>

        <p>
          Agent execution is limited to 20 steps. Source modifications require explicit human
          approval typed in that terminal.
        </p>

        <p>This page does not execute developer tools or grant filesystem access.</p>
      </section>
    </section>
  );
}
