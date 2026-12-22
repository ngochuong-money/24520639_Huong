import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { expect, it } from "vitest";

it("enforces remote authorization, protocol and tool discovery over HTTP", async () => {
  const listener = createServer();
  await new Promise<void>(resolve => listener.listen(0, "127.0.0.1", resolve));
  const address = listener.address();
  if (!address || typeof address === "string") throw new Error("No port");
  const {port}=address;
  await new Promise<void>(resolve => listener.close(()=>resolve()));
  const token="synthetic-remote-test-token-000000000";
  const child=spawn(process.execPath,["packages/mcp-audit/dist/http.js"],{env:{MCP_HTTP_PORT:String(port),MCP_HTTP_TOKEN:token,...(process.env.SystemRoot?{SystemRoot:process.env.SystemRoot}:{})},stdio:["ignore","ignore","pipe"]});
  try {
    await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error("Startup timeout")),10000);
      child.stderr.on("data",(data:Buffer)=>{if(data.toString().includes("HTTP listening")){clearTimeout(timer);resolve();}});
      child.once("exit",()=>{clearTimeout(timer);reject(new Error("Exited"))});
    });
    const headers={Origin:"http://127.0.0.1:5173",Authorization:"Bearer "+token,"Content-Type":"application/json",Accept:"application/json, text/event-stream","MCP-Protocol-Version":"2025-11-25"};
    const request=(method:string,params:unknown={},extra:Record<string,string>={})=>fetch("http://127.0.0.1:"+port+"/mcp",{method:"POST",headers:{...headers,...extra},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
    expect((await request("tools/list",{}, {Origin:""})).status).toBe(403);
    expect((await request("tools/list",{}, {Origin:"https://evil.example"})).status).toBe(403);
    expect((await request("tools/list",{}, {Authorization:"Bearer wrong"})).status).toBe(401);
    expect((await request("tools/list",{}, {"MCP-Protocol-Version":"invalid"})).status).toBe(400);
    expect((await request("tools/call",{name:"propose_a11y_patch",arguments:{}})).status).toBe(403);
    const result=await request("tools/list");
    expect(result.status).toBe(200);
    const data=await result.json();
    expect(data.result.tools.map((tool:{name:string})=>tool.name).sort()).toEqual(["audit_wcag_route","scan_env_secrets"]);
    const scan=await request("tools/call",{name:"scan_env_secrets",arguments:{scope:"frontend"}});
    expect(scan.status).toBe(200);
    expect(await scan.json()).toMatchObject({result:{structuredContent:{findings:expect.any(Array)}}});
  } finally {
    if(child.exitCode===null){const exited=new Promise<void>(resolve=>child.once("exit",()=>resolve()));child.kill();await exited;}
  }
},30000);
