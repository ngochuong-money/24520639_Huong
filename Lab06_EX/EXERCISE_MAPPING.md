# EXERCISE_MAPPING.md — Lab 6

## Exercise 2.1 — Custom MCP Server

Implementation:
- mcp-server/src/exercise-2.1/server.ts
- mcp-server/src/exercise-2.1/schemas/
- mcp-server/src/exercise-2.1/security/
- mcp-server/src/exercise-2.1/tools/
- mcp-server/src/exercise-2.1/utils/
- mcp-server/src/index.ts

Registered tools:
- check_env_leaks
- audit_wcag_buttons

Transport:
- Local STDIO (no Streamable HTTP endpoint, so Origin validation does not apply yet)

Verification:
- Strict schema validation
- Structured MCP results
- Secret redaction
- Authorized workspace access
- Synthetic defect detection
- Runtime error handling
- MCP Inspector integration (manual)
- JSON-RPC protocol integrity

## Exercise 2.2 — ToolLoopAgent & Browser QA

Implementation:
- mcp-server/src/exercise-2.2/agent/
- mcp-server/src/exercise-2.2/clients/
- mcp-server/src/exercise-2.2/security/
- mcp-server/src/exercise-2.2/schemas/
- mcp-server/src/exercise-2.2/tools/
- mcp-server/src/exercise-2.2/runQA.ts

Capabilities:
- Bounded ToolLoopAgent
- Custom MCP developer audits
- Playwright accessibility snapshots
- Chrome DevTools browser inspection
- Human-approved source patches
- Prompt-injection boundaries
- Post-patch verification

Verification:
- Agent termination (mock model, exactly 20 steps)
- Tool registration and execution (real MCP servers)
- Approval and denial behavior (isolated fixture workspace)
- Restricted source access
- Browser performance inspection (LCP/CLS measured; INP needs a real interaction)
- Network, CORS and Console inspection
- Live Gemini run: pending API key
