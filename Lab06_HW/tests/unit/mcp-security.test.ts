import {
  describe,
  expect,
  it,
} from "vitest";

import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
} from "node:fs/promises";

import path from "node:path";
import os from "node:os";

import {
  scanSource,
} from "../../packages/mcp-audit/src/tools/scan-env-secrets.js";

import {
  resolveSafeFile,
} from "../../packages/mcp-audit/src/security/filesystem.js";

import {
  createPatchService,
} from "../../packages/mcp-audit/src/tools/propose-a11y-patch.js";

describe("Secret scanner", () => {
  it("detects hardcoded credentials", () => {
    const findings = scanSource(
      "apps/web/src/fixture.ts",

      'const privateKey = "synthetic-test-secret";',
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]?.rule)
      .toBe("HARDCODED_CREDENTIAL");
  });

  it("redacts credential values", () => {
    const findings = scanSource(
      "apps/web/src/fixture.ts",

      'const password = "synthetic-test-password";',
    );

    expect(
      JSON.stringify(findings),
    ).not.toContain(
      "synthetic-test-password",
    );

    expect(findings[0]?.evidence)
      .toBe("[REDACTED]");
  });

  it("detects exposed frontend environment variables", () => {
    const findings = scanSource(
      "apps/web/src/fixture.ts",

      "const value = import.meta.env.VITE_R2_SECRET_ACCESS_KEY;",
    );

    expect(findings[0]?.rule)
      .toBe("CLIENT_EXPOSED_SECRET");
  });

  it("does not flag public Firebase configuration", () => {
    expect(
      scanSource(
        "apps/web/src/firebase.ts",

        "const key = import.meta.env.VITE_FIREBASE_API_KEY;",
      ),
    ).toEqual([]);
  });
});

describe("Filesystem restrictions", () => {
  it("rejects traversal", async () => {
    await expect(
      resolveSafeFile(
        process.cwd(),
        "apps/web/src/../../../.env",
      ),
    ).rejects.toMatchObject({
      code: "FORBIDDEN_PATH",
    });
  });

  it("rejects environment files", async () => {
    await expect(
      resolveSafeFile(
        process.cwd(),
        "apps/api/.env",
      ),
    ).rejects.toMatchObject({
      code: "FORBIDDEN_PATH",
    });
  });

  it("rejects backend patching", async () => {
    await expect(
      resolveSafeFile(
        process.cwd(),
        "apps/api/src/server.ts",
        true,
      ),
    ).rejects.toMatchObject({
      code: "FORBIDDEN_PATH",
    });
  });
});

describe("Patch approval", () => {
  it("prevents unauthorized writes and consumes approval once", async () => {
    const root = await mkdtemp(
      path.join(os.tmpdir(), "s3t-mcp-"),
    );

    try {
      const directory = path.join(
        root,
        "apps/web/src",
      );

      const approvals = path.join(
        root,
        "approvals",
      );

      await mkdir(directory, {
        recursive: true,
      });

      await mkdir(approvals);

      const file = path.join(
        directory,
        "Fixture.tsx",
      );

      const original =
        "<button><svg /></button>";

      const replacement =
        '<button aria-label="Close"><svg /></button>';

      await writeFile(file, original);

      const service = createPatchService(
        root,
        approvals,
        true,
      );

      const proposal =
        await service.propose({
          file: "apps/web/src/Fixture.tsx",
          original,
          replacement,
        });

      await expect(
        service.apply(proposal.proposalId),
      ).rejects.toMatchObject({
        code: "APPROVAL_REQUIRED",
      });

      expect(
        await readFile(file, "utf8"),
      ).toBe(original);

      await writeFile(
        path.join(
          approvals,
          `${proposal.proposalId}.approved`,
        ),

        proposal.approvalDigest,
      );

      await service.apply(
        proposal.proposalId,
      );

      expect(
        await readFile(file, "utf8"),
      ).toBe(replacement);

      await expect(
        service.apply(proposal.proposalId),
      ).rejects.toMatchObject({
        code: "PROPOSAL_EXPIRED",
      });
    } finally {
      await rm(root, {
        recursive: true,
        force: true,
      });
    }
  });
});

it("rejects stale proposals and directory junctions", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "s3t-mcp-stale-"));
  try {
    const directory = path.join(root, "apps/web/src");
    const approvals = path.join(root, "approvals");
    await mkdir(directory, { recursive: true });
    await mkdir(approvals);
    const file = path.join(directory, "Fixture.tsx");
    await writeFile(file, "<button />");
    const service = createPatchService(root, approvals, true);
    const proposal = await service.propose({ file: "apps/web/src/Fixture.tsx", original: "<button />", replacement: '<button aria-label="Close" />' });
    await writeFile(file, "<button>Changed</button>");
    await writeFile(path.join(approvals, `${proposal.proposalId}.approved`), proposal.approvalDigest);
    await expect(service.apply(proposal.proposalId)).rejects.toMatchObject({code:"STALE_PROPOSAL"});
    const { symlink } = await import("node:fs/promises");
    await symlink(approvals, path.join(directory, "link"), "junction");
    await expect(resolveSafeFile(root, "apps/web/src/link/Fixture.tsx")).rejects.toMatchObject({code:"SYMLINK_DENIED"});
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


it("does not disclose a credential in a patch diff", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "s3t-mcp-redaction-"));
  try {
    const directory = path.join(root, "apps/web/src");
    await mkdir(directory, {recursive:true});
    await writeFile(path.join(directory, "Fixture.tsx"), 'const privateKey = "synthetic-credential";\n<button />');
    const service = createPatchService(root, path.join(root, "approvals"), false);
    await expect(service.propose({file:"apps/web/src/Fixture.tsx", original:"<button />", replacement:'<button aria-label="Close" />'})).rejects.toMatchObject({code:"UNSAFE_PATCH"});
  } finally { await rm(root, {recursive:true, force:true}); }
});
