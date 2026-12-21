# MCP audit tool contracts

- scan_env_secrets: bounded read-only scan of frontend, backend, shared or all authorized source directories. Findings contain file, line, rule, severity and redacted evidence.
- audit_wcag_route: audit a local route at mobile, tablet or desktop viewport using an isolated browser and axe.
- propose_a11y_patch: produce a bounded diff; apply requires a matching, unexpired, one-time approval from the trusted host. Writes default to disabled.
- Strict inputs and structured success outputs are validated; operational failures return isError. No arbitrary paths, network destinations or shell execution.
- Stdio reserves stdout for JSON-RPC. HTTP binds to loopback with origin validation and bearer authentication.

## Local execution and approval

Run `npm.cmd run build -w @s3t/mcp-audit` before starting either transport.
Use `npm.cmd run start -w @s3t/mcp-audit` for stdio. For HTTP set a private MCP_HTTP_TOKEN of at least 32 characters, optionally MCP_HTTP_PORT (default 3001), then run `npm.cmd run start:http -w @s3t/mcp-audit`. HTTP writes are disabled; only the configured localhost origins are accepted.

Start the stdio server with MCP_ALLOW_WRITES=true only when the host can isolate the approval directory from the agent. Review the proposed diff and create a file named <proposalId>.approved in ~/.s3t-mcp-approvals containing the exact approvalDigest. Use a trusted host terminal or approval service. The proposal expires after 15 minutes, and the approval is consumed once. The host's OS permissions must prevent agents from creating or altering approvals. An agent with unrestricted shell access defeats this boundary.
