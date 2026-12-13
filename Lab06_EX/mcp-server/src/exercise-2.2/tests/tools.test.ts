import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readFile, writeFile } from "node:fs/promises";

import { createApprovalGate } from "../security/approval.js";

import { createSourceTools } from "../tools/sourceTools.js";

import { FIXTURE_SOURCE, createFixtureWorkspace, toolOptions } from "./fixtureWorkspace.js";

type Fixture = Awaited<ReturnType<typeof createFixtureWorkspace>>;

let fixture: Fixture;

beforeEach(async () => {
  fixture = await createFixtureWorkspace();
});

afterEach(async () => {
  await fixture.cleanup();
});

async function readThenPatch(gate = createApprovalGate()) {
  const tools = createSourceTools(gate, fixture.root);

  const read = (await tools.readSource.execute!({ file: "client/src/Fixture.tsx" }, toolOptions())) as {
    hash: string;
  };

  const patch = {
    file: "client/src/Fixture.tsx",
    expectedHash: read.hash,
    oldText: "<button>Open</button>",
    newText: '<button type="button">Open</button>',
    reason: "Prevent unintended submission.",
  };

  return { gate, tools, patch };
}

describe("Source tools on an isolated fixture workspace", () => {
  it("reads authorized source with a content hash", async () => {
    const tools = createSourceTools(createApprovalGate(), fixture.root);

    const result = await tools.readSource.execute!({ file: "client/src/Fixture.tsx" }, toolOptions());

    expect(result).toMatchObject({ isError: false, source: FIXTURE_SOURCE });
  });

  it("withholds source that contains credentials", async () => {
    const tools = createSourceTools(createApprovalGate(), fixture.root);

    const result = await tools.readSource.execute!({ file: "client/src/Leaky.ts" }, toolOptions());

    expect(result).toMatchObject({ isError: true });
    expect(JSON.stringify(result)).not.toContain("synthetic-test-secret");
  });

  it("does not mutate without approval", async () => {
    const { tools, patch } = await readThenPatch();

    const result = await tools.applyPatch.execute!(patch, toolOptions());

    expect(result).toMatchObject({ isError: true });
    expect(await readFile(fixture.file, "utf8")).toBe(FIXTURE_SOURCE);
  });

  it("applies exactly the approved patch once", async () => {
    const { gate, tools, patch } = await readThenPatch();

    gate.grant(patch);

    expect(await tools.applyPatch.execute!(patch, toolOptions())).toMatchObject({ isError: false });
    expect(await readFile(fixture.file, "utf8")).toBe(
      'export const Open = () => <button type="button">Open</button>;\n'
    );
  });

  it("rejects a stale patch after the file changed", async () => {
    const { gate, tools, patch } = await readThenPatch();

    gate.grant(patch);

    const edited = FIXTURE_SOURCE.replace("Open = ", "Open  = ");

    await writeFile(fixture.file, edited, "utf8");

    expect(await tools.applyPatch.execute!(patch, toolOptions())).toMatchObject({ isError: true });
    expect(await readFile(fixture.file, "utf8")).toBe(edited);
  });

  it("does not mutate after denial", async () => {
    const { gate, tools, patch } = await readThenPatch();

    gate.grant(patch);
    gate.deny();

    expect(await tools.applyPatch.execute!(patch, toolOptions())).toMatchObject({ isError: true });
    expect(await readFile(fixture.file, "utf8")).toBe(FIXTURE_SOURCE);
  });
});
