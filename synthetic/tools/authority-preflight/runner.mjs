// SPDX-License-Identifier: Apache-2.0
import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { prepareOperatorInvocation, sha256, verifyInvocation } from './operator.mjs';

const now = () => new Date().toISOString();
const hashFile = path => sha256(readFileSync(path));
const fail = code => Object.assign(new Error(code), { code });
const safeDirectory = path => {
  const resolved = resolve(path);
  if (!isAbsolute(path) || basename(resolved) === '' || existsSync(resolved) && !statSync(resolved).isDirectory()) throw fail('REJECT_UNSAFE_OUTPUT');
  return resolved;
};
const listFiles = (root, prefix = '') => readdirSync(join(root, prefix), { withFileTypes: true }).flatMap(entry => {
  const next = join(prefix, entry.name);
  if (entry.isSymbolicLink()) throw fail('REJECT_UNSAFE_OUTPUT');
  return entry.isDirectory() ? listFiles(root, next) : [next.replaceAll('\\', '/')];
});
const copy = (from, to) => { mkdirSync(dirname(to), { recursive: true, mode: 0o700 }); copyFileSync(from, to); };

export function verifyBundle(bundle) {
  const manifestPath = join(bundle, 'manifest.json');
  if (!existsSync(manifestPath)) throw fail('REJECT_MISSING_MANIFEST');
  const manifest = JSON.parse(readFileSync(manifestPath));
  if (manifest.schema !== 'tv.operator-receipt/v1' || !manifest.binding || !Array.isArray(manifest.files)) throw fail('REJECT_INVALID_MANIFEST');
  for (const entry of manifest.files) {
    const path = join(bundle, entry.path);
    if (!existsSync(path) || hashFile(path) !== entry.sha256) throw fail('REJECT_TAMPERED_RECEIPT');
  }
  const invocation = verifyInvocation(join(bundle, 'input', 'invocation.json'), manifest.binding);
  const resultPath = join(bundle, 'ocr', 'result.json');
  if (manifest.execution.status === 'completed' && !existsSync(resultPath)) throw fail('REJECT_MISSING_RESULT');
  if (existsSync(resultPath)) {
    const result = JSON.parse(readFileSync(resultPath));
    if (result.candidate?.head !== manifest.binding.candidate.head || result.intent?.owner_text_sha256 !== sha256(Buffer.from(invocation.ocrTask.owner_text))) throw fail('REJECT_RESULT_IDENTITY');
    if (!Array.isArray(result.requirements) || result.requirements.map(x => x.id).join(',') !== invocation.ocrTask.requirements.map(x => x.id).join(',')) throw fail('REJECT_REQUIREMENT_IDENTITY');
  }
  return manifest;
}

export function runOperatorVerification(options) {
  const artifacts = safeDirectory(options.artifacts);
  if (existsSync(artifacts)) throw fail('REJECT_UNSAFE_OUTPUT');
  const staging = `${artifacts}.staging-${randomUUID()}`;
  mkdirSync(staging, { recursive: true, mode: 0o700 });
  let binding, execution;
  try {
    const invocationPath = join(staging, 'input', 'invocation.json');
    const prepared = prepareOperatorInvocation({ ...options, outputPath: invocationPath });
    binding = prepared.binding;
    writeFileSync(join(staging, 'input', 'task.json'), JSON.stringify(prepared.ocrTask, null, 2) + '\n', { mode: 0o600 });
    const checked = verifyInvocation(invocationPath, binding);
    const taskPath = join(staging, 'input', 'task.json');
    if (sha256(Buffer.from(JSON.stringify(checked.ocrTask))) !== binding.ocrTaskDigest) throw fail('REJECT_INVOCATION_SUBSTITUTION');
    const args = [...options.ocrArgs, 'requirements', '--offline-fake', '--repo', binding.candidate.repository, '--base', binding.candidate.base, '--head', binding.candidate.head, '--task-file', taskPath, '--max-requests', String(options.maxRequests ?? 4), '--out', join(staging, 'ocr'), ...binding.scope.flatMap(path => ['--candidate', path])];
    const startedAt = now();
    const child = spawnSync(options.ocrCommand, args, { cwd: binding.candidate.repository, encoding: 'utf8', timeout: options.timeoutMs ?? 120000, windowsHide: true, shell: false });
    execution = { mode: 'offline-fake', command: options.ocrCommand, args: args.map((arg, index) => index === args.indexOf(taskPath) ? 'input/task.json' : arg === join(staging, 'ocr') ? join(artifacts, 'ocr') : arg), startedAt, endedAt: now(), exitCode: child.status, signal: child.signal ?? null, timedOut: Boolean(child.error?.code === 'ETIMEDOUT'), status: child.status === 0 ? 'completed' : 'execution_failed' };
    writeFileSync(join(staging, 'execution.json'), JSON.stringify(execution, null, 2) + '\n', { mode: 0o600 });
    writeFileSync(join(staging, 'stdout.txt'), child.stdout ?? '', { mode: 0o600 });
    writeFileSync(join(staging, 'stderr.txt'), child.stderr ?? String(child.error ?? ''), { mode: 0o600 });
    const ocrResult = join(staging, 'ocr', 'result.json');
    if (existsSync(ocrResult)) { /* retained below */ }
    const files = listFiles(staging).filter(path => path !== 'manifest.json').map(path => ({ path, sha256: hashFile(join(staging, path)) })).sort((a,b) => a.path.localeCompare(b.path));
    const manifest = { schema: 'tv.operator-receipt/v1', runId: randomUUID(), binding, execution, files };
    writeFileSync(join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
    renameSync(staging, artifacts);
    return { bundle: artifacts, manifest: verifyBundle(artifacts) };
  } catch (error) {
    if (existsSync(staging)) rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}
