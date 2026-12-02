import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..");
const OUT = import.meta.dirname;
const binary = process.env.D4_P13_OCR_BINARY ?? "";
if (!binary || !fs.existsSync(binary)) throw new Error("D4_P13_OCR_BINARY must name the built PR binary");
if (process.env.D12_INFERENCE_PROVIDER || process.env.OPENROUTER_API_KEY) throw new Error("prepare is model-free");
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const task = path.join(ROOT, "d4", "tasks", "quota-rollover.json");
const proxy = "D:/Project/agent-teams-ai-task-verification-m2-synthetic/synthetic/tooling/openrouter-bounded-proxy.mjs";
const fixtures = "D:/Project/_d4p1/eval-r3/fixtures";
const sources = ["README.md", "cmd/quota-service/main.go", "go.mod", "internal/admission/handler.go", "internal/admission/handler_test.go", "internal/clock/clock.go", "internal/ledger/store.go", "internal/ledger/store_test.go", "internal/tenant/tenant.go", "internal/tenant/tenant_test.go", "internal/worker/expiry.go", "internal/worker/expiry_test.go", "tenants.json"];
const cases = {
  "P13-S1-control": { repo: path.join(fixtures, "S1"), base: "edca0d56d5364d91ba77e51f8976408ce472f1b0", head: "805d737a37466d57adad66eab83f03fe595b8e60" },
  "P13-S2-incomplete": { repo: path.join(fixtures, "S2"), base: "edca0d56d5364d91ba77e51f8976408ce472f1b0", head: "408c7357dd00f94ce4f6ba1c691e81323bb003fb" },
};
for (const [name, item] of Object.entries(cases)) {
  const { execFileSync } = await import("node:child_process");
  if (execFileSync("git", ["-C", item.repo, "rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== item.head) throw new Error(`${name}: wrong fixture head`);
}
const manifest = {
  schema: "d4-p13.current-pr-e2e/v1",
  createdAt: new Date().toISOString(),
  preRegistration: "PRE-REGISTRATION.md",
  binary: { path: binary, sha256: sha(binary) },
  task: { path: task, sha256: sha(task) },
  proxy: { path: proxy, sha256: sha(proxy) },
  model: { request: "openai/gpt-6.1-terra", observed: "gpt-6.1-terra", serviceTier: "default", effort: "medium" },
  caps: { maxRequests: 12, inputBodyBytes: 131072, inputTokens: 131136, outputTokens: 4096, specialTokenAllowance: 64 },
  sources,
  cases,
  oracle: { S1: "no mandatory violation", S2: "R1.1 confirmed_violation; ordinary checks green" },
  implementation: { "prepare.mjs": sha(path.join(OUT, "prepare.mjs")), "run.mjs": sha(path.join(OUT, "run.mjs")) },
};
fs.writeFileSync(path.join(OUT, "FREEZE.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ schema: manifest.schema, binary: manifest.binary.sha256, task: manifest.task.sha256, proxy: manifest.proxy.sha256, cases: Object.keys(cases), caps: manifest.caps }, null, 2));
