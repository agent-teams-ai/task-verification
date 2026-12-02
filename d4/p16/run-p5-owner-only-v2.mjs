import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, "..", "..");
const RUN = "P16-P5-RO-owner-only-v2";
const OUT = path.join(HERE, "runs", RUN);
const expectedBinary = "646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8";
const binary = process.env.D4_P16_OCR_BINARY ?? "";
const keyFile = process.env.D12_INFERENCE_API_KEY_FILE ?? "";
if (!binary || !fs.existsSync(binary)) throw new Error("D4_P16_OCR_BINARY must name the rebuilt PR binary");
if (!fs.existsSync(keyFile)) throw new Error("D12_INFERENCE_API_KEY_FILE is required");
if (process.env.D12_INFERENCE_PROVIDER !== "sub2api" || process.env.D12_INFERENCE_BASE_URL !== "http://127.0.0.1:8080/v1" || process.env.D12_INFERENCE_MODEL !== "gpt-6.1-terra") throw new Error("Sub2API identity gate failed");
if (process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_BASE_URL) throw new Error("OpenRouter fallback is forbidden");
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
if (sha(binary) !== expectedBinary) throw new Error("binary differs from P13-qualified PR identity");
if (fs.existsSync(OUT)) throw new Error(`${RUN} already exists; formal runs are immutable`);
const p10 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4", "p10", "candidates.json"), "utf8"));
const c = p10.candidates["real-omit"];
const task = path.join(ROOT, "d4", "p5", "tasks", "review-router-short.json");
const oracle = "__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts";
if (c.authorized.source.includes(oracle)) throw new Error("oracle leakage in source inventory");
for (const commit of [c.base, c.head]) {
 const r = spawnSync("git", ["-C", c.repo, "cat-file", "-e", `${commit}^{commit}`]);
 if (r.status !== 0) throw new Error(`missing pinned commit ${commit}`);
}
fs.mkdirSync(OUT, { recursive: true });
const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p=s.address().port; s.close(()=>resolve(p)); }); });
const proxyPath = "D:/Project/agent-teams-ai-task-verification-m2-synthetic/synthetic/tooling/openrouter-bounded-proxy.mjs";
const ledger = path.join(OUT, "proxy-ledger.jsonl");
const cap = { requests:24, bodyBytes:262144, inputTokens:262720, outputTokens:8192, specialTokens:576 };
const proxyArgs=[proxyPath,"--stage",RUN,"--port",String(port),"--max-requests",String(cap.requests),"--max-input-tokens",String(cap.requests*cap.inputTokens),"--max-output-tokens",String(cap.requests*cap.outputTokens),"--request-input-bytes",String(cap.bodyBytes),"--request-input-tokens",String(cap.inputTokens),"--request-output-tokens",String(cap.outputTokens),"--input-special-token-allowance",String(cap.specialTokens),"--request-timeout-ms","150000","--model","openai/gpt-6.1-terra","--service-tier","default","--effort","medium","--enforce-identity","--require-observed-model","--allow-observed-provider","OpenRouter,OpenAI","--ledger",ledger];
let proxyLog=""; const proxy=spawn(process.execPath,proxyArgs,{stdio:["ignore","pipe","pipe"]}); proxy.stdout.on("data",b=>proxyLog+=b);proxy.stderr.on("data",b=>proxyLog+=b);
const wait=async()=>{for(let i=0;i<150;i++){const yes=await new Promise(r=>{const s=net.connect(port,"127.0.0.1");s.on("connect",()=>{s.destroy();r(true)});s.on("error",()=>r(false));});if(yes)return;await new Promise(r=>setTimeout(r,100));}throw new Error("proxy did not start")};
let stdout="",stderr="",code=-1; const startedAt=new Date().toISOString();const start=Date.now();
try { await wait(); const args=["requirements","--repo",c.repo,"--base",c.base,"--head",c.head,"--max-requests",String(cap.requests),"--max-completion-tokens",String(cap.outputTokens),"--out",path.join(OUT,"requirements"),"--live","--llm-url",`http://127.0.0.1:${port}/v1`,"--llm-token","p16-owner-only-capability","--model","openai/gpt-6.1-terra","--llm-protocol","openai-responses","--run-label",RUN,"--task-file",task]; for(const source of c.authorized.source)args.push("--candidate",source); fs.writeFileSync(path.join(OUT,"command.json"),JSON.stringify({binary,args:[...args.slice(0,14),"--candidate",`<${c.authorized.source.length} authorized paths>`]},null,2)); const child=spawn(binary,args,{cwd:c.repo,stdio:["ignore","pipe","pipe"]});child.stdout.on("data",b=>stdout+=b);child.stderr.on("data",b=>stderr+=b);code=await new Promise(r=>child.on("close",r)); } finally { proxy.kill("SIGKILL"); fs.writeFileSync(path.join(OUT,"proxy.log"),proxyLog);fs.writeFileSync(path.join(OUT,"stdout.txt"),stdout);fs.writeFileSync(path.join(OUT,"stderr.txt"),stderr); }
const elapsedMs=Date.now()-start;const records=fs.existsSync(ledger)?fs.readFileSync(ledger,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse):[];const forwarded=records.filter(x=>x.decision==="forwarded");const resultPath=path.join(OUT,"requirements","result.json");const result=fs.existsSync(resultPath)?JSON.parse(fs.readFileSync(resultPath,"utf8")):null;
const receipt={schema:"d4-p16.p5-owner-only-receipt/v1",run:RUN,startedAt,elapsedMs,binarySha256:sha(binary),task:{path:"d4/p5/tasks/review-router-short.json",sha256:sha(task)},candidate:{repo:c.repo,base:c.base,head:c.head,authorizedSources:c.authorized.source.length,oracleExcluded:oracle},model:{request:"openai/gpt-6.1-terra",observed:forwarded.map(x=>x.observedModel)},caps:cap,nativeExitCode:code,forwardedRequests:forwarded.length,charged:{inputTokens:forwarded.reduce((n,x)=>n+(x.chargedInputTokens??0),0),outputTokens:forwarded.reduce((n,x)=>n+(x.chargedOutputTokens??0),0)},requirementsStatus:result?.status??null,stopCause:result?.stop_cause??null,statuses:Object.fromEntries((result?.requirements??[]).map(x=>[x.id,x.status])),findings:(result?.findings??[]).map(x=>({requirement:x.requirement_id,kind:x.claim_kind,path:x.path,commit:x.commit,revision:x.revision,claim:x.claim})),resultSha256:result?sha(resultPath):null};fs.writeFileSync(path.join(OUT,"receipt.json"),JSON.stringify(receipt,null,2)+"\n");fs.writeFileSync(path.join(OUT,"FREEZE.sha256"),["PRE-REGISTRATION.md","receipt.json","proxy-ledger.jsonl","proxy.log","stdout.txt","stderr.txt","requirements/result.json"].filter(x=>fs.existsSync(path.join(HERE,x))||fs.existsSync(path.join(OUT,x))).map(x=>{const f=fs.existsSync(path.join(OUT,x))?path.join(OUT,x):path.join(HERE,x);return `${sha(f)}  ${path.relative(HERE,f).replaceAll("\\","/")}`}).join("\n")+"\n"); console.log(JSON.stringify(receipt,null,2));process.exit(code===0?0:5);
