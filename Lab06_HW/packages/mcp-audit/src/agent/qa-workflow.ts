import path from "node:path";
import os from "node:os";
import { mkdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { createPatchService } from "../tools/propose-a11y-patch.js";
import { auditWcagRoute } from "../tools/audit-wcag-route.js";
import type { QARequest } from "./qa.schemas.js";

type PatchInput = { file: string; original: string; replacement: string };

export async function reviewPatch(root: string, baseUrl: string, request: QARequest, input: PatchInput) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("Interactive human approval required");
  return reviewPatchWithDecision(root, baseUrl, request, input, path.join(os.homedir(), ".s3t-mcp-approvals"), async diff => {
    console.log("\nProposed unified diff:\n", diff);
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await terminal.question("\nType APPROVE to apply this exact patch: ", { signal: AbortSignal.timeout(120000) });
    } finally {
      terminal.close();
    }
  });
}

export async function reviewPatchWithDecision(
  root: string, baseUrl: string, request: QARequest, input: PatchInput,
  approvalDirectory: string, decide: (diff: string) => Promise<string>,
) {
  await mkdir(approvalDirectory, { recursive: true });
  const service = createPatchService(root, approvalDirectory, true);
  const proposal = await service.propose(input);
  const before = await auditWcagRoute(baseUrl, {route:request.route, viewport:request.viewport});
  const deadline = Date.now() + 120000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let answer: string;
  try {
    answer = await Promise.race([
      decide(proposal.diff),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Approval expired")), 120000);
      }),
    ]);
  } catch {
    return { status: "EXPIRED", modified: false };
  } finally {
    clearTimeout(timer);
  }
  if (Date.now() >= deadline) return { status: "EXPIRED", modified: false };
  if (answer.trim() !== "APPROVE") return { status: "DENIED", modified: false };
  await writeFile(path.join(approvalDirectory, proposal.proposalId + ".approved"), proposal.approvalDigest, { encoding: "utf8", flag: "wx" });
  await service.apply(proposal.proposalId);
  try {
    const after = await auditWcagRoute(baseUrl, {route:request.route, viewport:request.viewport});
    return { status: "APPLIED", modified: true, file: proposal.file, beforeViolations: before.violations.length, afterViolations: after.violations.length, before, after };
  } catch {
    return { status: "APPLIED_UNVERIFIED", modified: true, file: proposal.file, before };
  }
}
