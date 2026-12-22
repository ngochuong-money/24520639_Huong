import { expect, it, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { runQAAgent } from "../../packages/mcp-audit/src/agent/qa-agent.js";

vi.mock("../../packages/mcp-audit/src/agent/mcp-clients.js", () => ({
  connectMCPServers: async () => ({
    connections: [{source:"custom", client:{callTool: async () => ({content:[], structuredContent:{findings:[]}})}}],
    unavailable: ["playwright","devtools"], close: async () => undefined,
  }),
  discoverAllowedTools: async () => ["custom:scan_env_secrets"],
}));

it("stops the actual agent after fifteen model steps", async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{type:"tool-call", toolName:"scan_env_secrets", toolCallId:"scan-" + (++calls), input:'{"scope":"frontend"}'}],
      finishReason:{unified:"tool-calls", raw:undefined},
      usage:{inputTokens:{total:1,noCache:1,cacheRead:0,cacheWrite:0},outputTokens:{total:1,text:1,reasoning:0}},
      warnings:[],
    }),
  });
  const result = await runQAAgent(process.cwd(),"http://127.0.0.1:5173",{route:"/",viewport:"desktop",mode:"audit"},model);
  expect(result.steps).toBe(15);
  expect(result.toolCalls).toBe(15);
  expect(calls).toBe(15);
});

import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { reviewPatchWithDecision } from "../../packages/mcp-audit/src/agent/qa-workflow.js";

vi.mock("../../packages/mcp-audit/src/tools/audit-wcag-route.js", () => ({
  auditWcagRoute: async () => ({violations: [], passed:true}),
}));

it("requires a trusted decision and applies only the approved diff", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(),"qa-workflow-"));
  try {
    const dir = path.join(root,"apps/web/src");
    await mkdir(dir,{recursive:true});
    const file = path.join(dir,"Button.tsx");
    const original = "<button />";
    const replacement = '<button aria-label="Close" />';
    await writeFile(file,original);
    const input = {file:"apps/web/src/Button.tsx",original,replacement};
    const request = {route:"/",viewport:"desktop",mode:"propose"} as const;
    const review = (decide: (diff:string)=>Promise<string>) => reviewPatchWithDecision(root,"http://127.0.0.1:5173",request,input,path.join(root,"approvals"),decide);
    expect(await review(async () => "DENY")).toMatchObject({status:"DENIED",modified:false});
    expect(await review(async () => {throw new Error("Expired");})).toMatchObject({status:"EXPIRED",modified:false});
    expect(await readFile(file,"utf8")).toBe(original);
    expect(await review(async diff => {expect(diff).toContain(replacement);return "APPROVE";})).toMatchObject({status:"APPLIED",modified:true});
    expect(await readFile(file,"utf8")).toBe(replacement);
    await expect(review(async () => "APPROVE")).rejects.toThrow();
  } finally {await rm(root,{recursive:true,force:true});}
});

it("pauses an injected patch request for trusted review", async () => {
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{type:"tool-call", toolName:"propose_a11y_patch", toolCallId:"patch-1", input:JSON.stringify({file:"apps/web/src/Button.tsx",original:"<button />",replacement:'<button aria-label="Close" />'})}],
      finishReason:{unified:"tool-calls",raw:undefined},
      usage:{inputTokens:{total:1,noCache:1,cacheRead:0,cacheWrite:0},outputTokens:{total:1,text:1,reasoning:0}},
      warnings:[],
    }),
  });
  const result=await runQAAgent(process.cwd(),"http://127.0.0.1:5173",{route:"/",viewport:"desktop",mode:"propose"},model);
  expect(result.toolCalls).toBe(0);
  expect(result.pendingPatches).toHaveLength(1);
});
