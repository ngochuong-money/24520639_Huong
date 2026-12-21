# MCP audit tool contracts

- scan_env_secrets: bounded read-only scan of frontend, backend, shared or all authorized source directories. Findings contain file, line, rule, severity and redacted evidence.
- audit_wcag_route: audit a local route at mobile, tablet or desktop viewport using an isolated browser and axe.
- propose_a11y_patch: produce a bounded diff; apply requires a matching, unexpired, one-time approval from the trusted host. Writes default to disabled.
- Strict inputs and structured success outputs are validated; operational failures return isError. No arbitrary paths, network destinations or shell execution.
- Stdio reserves stdout for JSON-RPC. HTTP binds to loopback with origin validation and bearer authentication.
