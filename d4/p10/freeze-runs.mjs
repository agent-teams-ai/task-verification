#!/usr/bin/env node
// Freezes retained P10 run artifacts before any oracle comparison.
//
// d4/p10/design-v2.json requires raw outputs to be hashed before scoring, so a
// later edit to a result cannot be mistaken for the model's answer. The manifest is
// append-only: an existing freeze line is never replaced, and verify mode refuses a
// run whose files no longer match their line.
//
//   node d4/p10/freeze-runs.mjs freeze d4/p10/runs/after
//   node d4/p10/freeze-runs.mjs verify d4/p10/runs/after
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [mode, dir] = process.argv.slice(2);
if (!["freeze", "verify"].includes(mode) || !dir) {
  process.stderr.write("usage: freeze-runs.mjs <freeze|verify> <run-root>\n");
  process.exit(2);
}
const root = path.resolve(dir);
if (!fs.existsSync(root)) {
  process.stderr.write(`no such run root: ${root}\n`);
  process.exit(2);
}

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

function walk(current) {
  const files = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (!entry.name.endsWith(".freeze.sha256")) files.push(full);
  }
  return files.sort();
}

const manifest = path.join(root, "freeze.sha256");
const lines = walk(root).map((file) => `${sha256(file)}  ${path.relative(root, file).replace(/\\/g, "/")}`);

if (mode === "freeze") {
  if (fs.existsSync(manifest)) {
    process.stderr.write(`refusing to replace an existing freeze manifest: ${manifest}\n`);
    process.exit(1);
  }
  fs.writeFileSync(manifest, lines.join("\n") + "\n");
  process.stdout.write(`froze ${lines.length} files -> ${path.relative(process.cwd(), manifest)}\n`);
  process.exit(0);
}

const expected = new Map(
  fs.readFileSync(manifest, "utf8").split("\n").filter(Boolean).map((line) => {
    const [hash, name] = line.split("  ");
    return [name, hash];
  })
);
const drift = [];
for (const file of walk(root)) {
  const name = path.relative(root, file).replace(/\\/g, "/");
  if (name === "freeze.sha256") continue;
  const want = expected.get(name);
  if (!want) drift.push(`added after freeze: ${name}`);
  else if (want !== sha256(file)) drift.push(`changed after freeze: ${name}`);
}
for (const name of expected.keys()) {
  if (!fs.existsSync(path.join(root, name))) drift.push(`removed after freeze: ${name}`);
}
if (drift.length > 0) {
  process.stderr.write(drift.join("\n") + "\n");
  process.exit(1);
}
process.stdout.write(`verified ${expected.size} frozen artifacts in ${path.relative(process.cwd(), root)}\n`);
