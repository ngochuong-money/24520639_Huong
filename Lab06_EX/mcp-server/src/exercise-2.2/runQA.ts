import "dotenv/config";

import { connectQAClients } from "./clients/mcpClients.js";

import { MAX_AGENT_STEPS, createQAAgent } from "./agent/qaAgent.js";

const RUN_TIMEOUT_MS = 300_000;

const DEFAULT_PROMPT = `
Audit the local Lab 6 application.
Check environment leaks and button accessibility.
Inspect the Playwright accessibility snapshot.
Inspect Chrome performance, network, CORS and Console errors.
Propose minimal source repairs only when supported by evidence.
Request explicit approval before applying any patch.
`;

// A separate CLI, so stdout reporting is fine here (unlike the MCP stdio server).
async function main() {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error("Missing Google Generative AI API key.");
  }

  const clients = await connectQAClients();

  const controller = new AbortController();

  const timeout = setTimeout(() => controller.abort(), RUN_TIMEOUT_MS);

  const cancel = () => controller.abort();

  process.once("SIGINT", cancel);

  try {
    const agent = await createQAAgent(clients);

    const result = await agent.generate({
      prompt: process.argv.slice(2).join(" ") || DEFAULT_PROMPT,
      abortSignal: controller.signal,
    });

    console.log("\n=== QA REPORT ===\n");
    console.log(result.text);
    console.log(`\nSteps used: ${result.steps.length}/${MAX_AGENT_STEPS}`);

    if (result.steps.length > MAX_AGENT_STEPS) {
      throw new Error("Agent step limit exceeded.");
    }
  } finally {
    clearTimeout(timeout);
    process.removeListener("SIGINT", cancel);
    await clients.close();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error && error.message.startsWith("Missing")
      ? `[QA] ${error.message}`
      : "[QA] Agent execution failed or was cancelled."
  );

  process.exitCode = 1;
});
