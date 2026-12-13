import { ToolLoopAgent, isStepCount } from "ai";

import type { LanguageModel, ToolSet } from "ai";

import { google } from "@ai-sdk/google";

import { QA_INSTRUCTIONS } from "./instructions.js";

import { createSourceTools } from "../tools/sourceTools.js";

import { createBrowserTools } from "../tools/browserTools.js";

import { createApprovalGate, requestApproval } from "../security/approval.js";

import type { ApprovalGate, ApprovalPrompt } from "../security/approval.js";

import { patchSchema } from "../schemas/patch.schema.js";

import type { QAClients } from "../clients/mcpClients.js";

export const MAX_AGENT_STEPS = 20;

interface BuildOptions {
  model: LanguageModel;
  tools: ToolSet;
  gate: ApprovalGate;
  approve: ApprovalPrompt;
}

/** Model and approval prompt are injected so termination and approval are testable without Gemini. */
export function buildQAAgent({ model, tools, gate, approve }: BuildOptions) {
  return new ToolLoopAgent({
    model,
    instructions: QA_INSTRUCTIONS,
    stopWhen: isStepCount(MAX_AGENT_STEPS),
    tools,
    toolApproval: {
      // Only a human answer can approve. Anything else, including a denied
      // or failed prompt, denies and locks mutations for the session.
      applyPatch: async (input) => {
        const parsed = patchSchema.safeParse(input);

        if (!parsed.success || gate.isBlocked()) {
          return "denied";
        }

        if (!(await approve(parsed.data))) {
          gate.deny();
          return "denied";
        }

        return gate.grant(parsed.data) ? "approved" : "denied";
      },
    },
  });
}

export async function createQAAgent(clients: QAClients) {
  const gate = createApprovalGate();

  const auditTools = await clients.audit.tools();

  const checkEnvLeaks = auditTools.check_env_leaks;
  const auditWcagButtons = auditTools.audit_wcag_buttons;

  if (!checkEnvLeaks || !auditWcagButtons) {
    throw new Error("Required audit tools are unavailable.");
  }

  return buildQAAgent({
    model: google(process.env.QA_MODEL ?? "gemini-2.5-flash"),
    tools: {
      check_env_leaks: checkEnvLeaks,
      audit_wcag_buttons: auditWcagButtons,
      ...(await createBrowserTools(clients)),
      ...createSourceTools(gate),
    },
    gate,
    approve: requestApproval,
  });
}
