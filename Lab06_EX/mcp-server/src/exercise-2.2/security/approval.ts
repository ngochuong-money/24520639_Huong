import { createHash } from "node:crypto";

import { createInterface } from "node:readline/promises";

import { stdin, stderr } from "node:process";

import type { PatchInput } from "../schemas/patch.schema.js";

export const APPROVAL_TIMEOUT_MS = 120_000;

export function patchFingerprint(patch: PatchInput): string {
  return createHash("sha256")
    .update(JSON.stringify([patch.file, patch.expectedHash, patch.oldText, patch.newText, patch.reason]))
    .digest("hex");
}

/**
 * Execution-level guard: an approval covers one exact patch, once.
 * A single denial locks mutations for the rest of the session.
 */
export function createApprovalGate() {
  const approved = new Set<string>();

  let blocked = false;

  return {
    grant(patch: PatchInput) {
      if (blocked) return false;

      approved.add(patchFingerprint(patch));

      return true;
    },

    consume(patch: PatchInput) {
      if (blocked) return false;

      return approved.delete(patchFingerprint(patch));
    },

    deny() {
      blocked = true;
      approved.clear();
    },

    isBlocked() {
      return blocked;
    },
  };
}

export type ApprovalGate = ReturnType<typeof createApprovalGate>;

export type ApprovalPrompt = (patch: PatchInput) => Promise<boolean>;

/** Asks the developer in the terminal. Deny by default: no TTY, timeout or any other answer. */
export const requestApproval: ApprovalPrompt = async (patch) => {
  if (!stdin.isTTY) {
    return false;
  }

  const terminal = createInterface({ input: stdin, output: stderr });

  try {
    stderr.write("\n=== PATCH APPROVAL REQUIRED ===\n");
    stderr.write(`${JSON.stringify(patch, null, 2)}\n`);

    const answer = await terminal.question("Type APPROVE to authorize this exact patch: ", {
      signal: AbortSignal.timeout(APPROVAL_TIMEOUT_MS),
    });

    return answer.trim() === "APPROVE";
  } catch {
    return false;
  } finally {
    terminal.close();
  }
};
