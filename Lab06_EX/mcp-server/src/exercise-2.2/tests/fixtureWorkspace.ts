import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";

import os from "node:os";

import path from "node:path";

// Isolated synthetic workspace: tests never touch the real client/src.
export const FIXTURE_SOURCE = 'export const Open = () => <button>Open</button>;\n';

export async function createFixtureWorkspace() {
  const root = await mkdtemp(path.join(os.tmpdir(), "lab6-qa-"));

  await mkdir(path.join(root, "client/src"), { recursive: true });

  await writeFile(path.join(root, "client/src/Fixture.tsx"), FIXTURE_SOURCE, "utf8");

  await writeFile(
    path.join(root, "client/src/Leaky.ts"),
    'const API_SECRET = "synthetic-test-secret";\n',
    "utf8"
  );

  await writeFile(path.join(root, "client/.env"), "SYNTHETIC=1\n", "utf8");

  return {
    root,
    file: path.join(root, "client/src/Fixture.tsx"),
    cleanup: () => rm(root, { recursive: true, force: true }),
  };
}

export const toolOptions = () => ({
  toolCallId: "test-call",
  messages: [],
  abortSignal: new AbortController().signal,
  context: {},
});
