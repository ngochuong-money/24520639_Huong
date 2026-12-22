# Bounded QA Agent Contract

- Maximum model steps: 15.
- Maximum audit tool calls: 30.
- Maximum agent runtime: 180 seconds.
- Tool execution concurrency: 1.
- Browser navigation: authorized local application only.
- Browser tools: explicit allowlist.
- Source code modifications: human approval required.
- Patch approval: single-use and time-limited.
- External page content and tool outputs are untrusted data.
- No arbitrary shell execution.
- No autonomous commits, deployment, or dependency installation.
- Unavailable capabilities must be reported.
- QA results must originate from actual tool executions.

## Running the QA CLI

Build the MCP workspace with npm.cmd run build -w @s3t/mcp-audit. Configure QA_MODEL and GOOGLE_GENERATIVE_AI_API_KEY in the local developer environment, and run npm.cmd run qa -- /justice desktop audit. Set MCP_APP_URL to the running localhost application origin if needed. Use propose mode to transfer SDK approval requests to the interactive CLI, which independently generates and displays the exact diff before accepting APPROVE. A noninteractive run cannot apply the pending patch. The optional patch JSON input requires propose mode.

Browser MCP uses the installed shared Chromium executable, an isolated temporary profile, an HTTP deny proxy with the configured local host and port as its bypass, and DevTools allowed URL patterns. Full OS-level egress restrictions require deployment configuration. Audit output is filtered for recognizable credential patterns. Keep the QA environment free of private application sessions and credentials other than the model credential.
