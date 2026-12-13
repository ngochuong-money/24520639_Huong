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
