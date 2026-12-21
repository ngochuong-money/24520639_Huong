import { scanSource } from "./scan-env-secrets.js";
import {
  randomUUID,
} from "node:crypto";

import {
  writeFile,
  rename,
  unlink,
} from "node:fs/promises";

import {
  createTwoFilesPatch,
} from "diff";

import {
  AuditError, MAX_FILE_BYTES,
  readSafeFile,
} from "../security/filesystem.js";

import {
  hashContent,
  approvalDigest,
  consumeApproval,
} from "../security/approval.js";

interface Proposal {
  id: string;
  file: string;
  originalHash: string;
  replacement: string;
  digest: string;
  diff: string;
  expiresAt: number;
}

export function createPatchService(
  root: string,
  approvalDirectory: string,
  allowWrites: boolean,
) {
  const proposals =
    new Map<string, Proposal>();

  const applying = new Set<string>();

  async function propose(input: {
    file: string;
    original: string;
    replacement: string;
  }) {
    for (const [id, proposal] of proposals) {
      if (proposal.expiresAt <= Date.now()) {
        proposals.delete(id);
      }
    }

    if (proposals.size >= 50) {
      throw new AuditError(
        "PROPOSAL_LIMIT",
        "Too many pending proposals",
      );
    }

    const { content } = await readSafeFile(
      root,
      input.file,
      true,
    );

    const first = content.indexOf(
      input.original,
    );

    if (
      first === -1 ||
      first !== content.lastIndexOf(
        input.original,
      )
    ) {
      throw new AuditError(
        "AMBIGUOUS_PATCH",
        "Original snippet must occur exactly once",
      );
    }

    const updated = content.replace(
      input.original,
      () => input.replacement,
    );

    if (updated === content) {
      throw new AuditError(
        "EMPTY_PATCH",
        "Patch contains no changes",
      );
    }

    if (Buffer.byteLength(updated) > MAX_FILE_BYTES || scanSource(input.file, content).length || scanSource(input.file, updated).length) { throw new AuditError("UNSAFE_PATCH", "Patch contains sensitive content or exceeds size limit"); }
    const id = randomUUID();

    const originalHash = hashContent(
      content,
    );

    const digest = approvalDigest(
      id,
      input.file,
      originalHash,
      hashContent(updated),
    );

    const diff = createTwoFilesPatch(
      input.file,
      input.file,
      content,
      updated,
    );

    const proposal: Proposal = {
      id,
      file: input.file,
      originalHash,
      replacement: updated,
      digest,
      diff,
      expiresAt:
        Date.now() + 15 * 60 * 1000,
    };

    proposals.set(id, proposal);

    return {
      proposalId: id,

      file: input.file,

      status: "PROPOSED" as const,

      diff,

      approvalDigest: digest,
    };
  }

  async function apply(
    proposalId: string,
  ) {
    if (!allowWrites) {
      throw new AuditError(
        "WRITE_DISABLED",
        "File modifications are disabled",
      );
    }

    const proposal = proposals.get(
      proposalId,
    );

    if (
      !proposal ||
      proposal.expiresAt <= Date.now()
    ) {
      throw new AuditError(
        "PROPOSAL_EXPIRED",
        "Proposal is missing or expired",
      );
    }

    if (applying.has(proposal.file)) {
      throw new AuditError(
        "ACTION_IN_PROGRESS",
        "Patch is already being applied",
      );
    }

    applying.add(proposal.file);

    try {
      const { file, content } =
        await readSafeFile(
          root,
          proposal.file,
          true,
        );

      if (
        hashContent(content) !==
        proposal.originalHash
      ) {
        throw new AuditError(
          "STALE_PROPOSAL",
          "Source file changed after proposal",
        );
      }

      await consumeApproval(
        approvalDirectory,
        proposalId,
        proposal.digest,
      );

      const latest = await readSafeFile(
        root,
        proposal.file,
        true,
      );

      if (
        hashContent(latest.content) !==
        proposal.originalHash
      ) {
        throw new AuditError(
          "STALE_PROPOSAL",
          "Source file changed before application",
        );
      }

      const temporary =
        `${file}.${randomUUID()}.tmp`;

      try {
        await writeFile(
          temporary,
          proposal.replacement,

          {
            encoding: "utf8",
            flag: "wx",
          },
        );

        const current = await readSafeFile(root, proposal.file, true);
        if (current.file !== file || hashContent(current.content) !== proposal.originalHash) throw new AuditError("STALE_PROPOSAL", "Source changed before application");
        await rename(
          temporary,
          file,
        );
      } finally {
        await unlink(temporary).catch(
          () => undefined,
        );
      }

      const verified = await readSafeFile(root, proposal.file, true);
      if (hashContent(verified.content) !== hashContent(proposal.replacement)) throw new AuditError("VERIFICATION_FAILED", "Applied patch could not be verified");
      proposals.delete(proposalId);

      return {
        proposalId,

        file: proposal.file,

        status: "APPLIED" as const,

        diff: proposal.diff,

        approvalDigest: proposal.digest,
      };
    } finally {
      applying.delete(proposal.file);
    }
  }

  return {
    propose,
    apply,
  };
}
