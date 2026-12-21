import path from "node:path";

import {
  createHash, randomUUID,
} from "node:crypto";

import {
  readFile, lstat, realpath,
  unlink,
  rename,
} from "node:fs/promises";

import {
  AuditError,
} from "./filesystem.js";

export function hashContent(
  content: string,
) {
  return createHash("sha256")
    .update(content)
    .digest("hex");
}

export function approvalDigest(
  proposalId: string,
  file: string,
  originalHash: string,
  replacementHash: string,
) {
  return hashContent(
    JSON.stringify([
      proposalId,
      file,
      originalHash,
      replacementHash,
    ]),
  );
}

export async function consumeApproval(
  directory: string,
  proposalId: string,
  expectedDigest: string,
) {
  if (!/^[a-f0-9-]{36}$/i.test(proposalId)) throw new AuditError("INVALID_APPROVAL", "Invalid proposal identifier");
  const folder = await lstat(directory).catch(() => undefined);
  if (!folder?.isDirectory() || folder.isSymbolicLink() || path.resolve(directory) !== await realpath(directory)) throw new AuditError("APPROVAL_REQUIRED", "Trusted approval directory is unavailable");
  const file = path.join(
    directory,
    `${proposalId}.approved`,
  );

  const claimed = `${file}.${randomUUID()}.consumed`;

  try {
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 128) throw new Error("Invalid approval file");
    await rename(file, claimed);
  } catch {
    throw new AuditError(
      "APPROVAL_REQUIRED",
      "Explicit human approval is required",
    );
  }

  try {
    const info = await lstat(claimed);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 128) throw new AuditError("INVALID_APPROVAL", "Invalid approval file");
    const digest = (
      await readFile(claimed, "utf8")
    ).trim();

    if (digest !== expectedDigest) {
      throw new AuditError(
        "INVALID_APPROVAL",
        "Approval does not match the proposed patch",
      );
    }
  } finally {
    await unlink(claimed).catch(
      () => undefined,
    );
  }
}
