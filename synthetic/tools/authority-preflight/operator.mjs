// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

export const sha256 = bytes => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
const canonical = value => JSON.stringify(value);
const fail = code => Object.assign(new Error(code), { code });
const cleanScope = scope => Array.isArray(scope) && scope.length > 0 &&
  scope.every(path => typeof path === 'string' && path && !isAbsolute(path) && !path.split(/[\\/]/).includes('..')) &&
  new Set(scope).size === scope.length;
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const commit = (repo, value) => git(repo, ['rev-parse', '--verify', `${value}^{commit}`]);
const scopeDigest = scope => sha256(Buffer.from(canonical([...scope].sort()), 'utf8'));

// This trusts an Operator-selected authority file and its containing execution boundary.
// It is intentionally not an identity provider and cannot defend against that Operator.
export function prepareOperatorInvocation({ authorityPath, repo, base, head, scope, outputPath }) {
  const authorityBytes = readFileSync(authorityPath);
  let authority;
  try { authority = JSON.parse(authorityBytes); } catch { throw fail('REJECT_INVALID_INPUT'); }
  if (authority.schema !== 'tv.operator-authority/v1' || authority.plan !== undefined ||
      !authority.taskId || !authority.ownerArtifact || !cleanScope(scope) || !outputPath) throw fail('REJECT_INVALID_INPUT');
  const actualRepo = realpathSync(repo);
  if (actualRepo !== realpathSync(authority.repository)) throw fail('REJECT_CANDIDATE_MISMATCH');
  const actualBase = commit(actualRepo, base);
  const actualHead = commit(actualRepo, head);
  if (actualBase !== authority.base || actualHead !== authority.head) throw fail('REJECT_CANDIDATE_MISMATCH');
  if (scopeDigest(scope) !== authority.scopeDigest) throw fail('REJECT_SCOPE_MISMATCH');
  for (const path of scope) {
    try { git(actualRepo, ['cat-file', '-e', `${actualHead}:${path}`]); } catch { throw fail('REJECT_SCOPE_MISMATCH'); }
  }
  const artifactPath = resolve(dirname(authorityPath), authority.ownerArtifact.path);
  const artifactBytes = readFileSync(artifactPath);
  if (sha256(artifactBytes) !== authority.ownerArtifact.sha256) throw fail('REJECT_REQUIREMENT_MUTATION');
  let task;
  try { task = JSON.parse(artifactBytes); } catch { throw fail('REJECT_INVALID_INPUT'); }
  if (task.taskId !== authority.taskId || typeof task.owner_text !== 'string' || !task.owner_text.trim() ||
      !Array.isArray(task.requirements) || task.requirements.length === 0 ||
      task.requirements.some(r => !r || !r.id || !r.text || !['mandatory', 'optional'].includes(r.kind))) throw fail('REJECT_INVALID_INPUT');
  const ocrTask = { owner_text: task.owner_text, requirements: task.requirements };
  const binding = { schema: 'tv.operator-invocation/v1', taskId: authority.taskId,
    authorityDigest: sha256(authorityBytes), ownerArtifactDigest: sha256(artifactBytes),
    candidate: { repository: actualRepo, base: actualBase, head: actualHead }, scope: [...scope].sort(), scopeDigest: scopeDigest(scope),
    ocrTaskDigest: sha256(Buffer.from(canonical(ocrTask), 'utf8')) };
  mkdirSync(dirname(outputPath), { recursive: true, mode: 0o700 });
  writeFileSync(outputPath, JSON.stringify({ binding, ocrTask }, null, 2) + '\n', { mode: 0o600 });
  return { status: 'ACCEPT_OPERATOR_OWNER_ONLY', binding, ocrTask, outputPath: resolve(outputPath) };
}

export function verifyInvocation(path, expected) {
  const bytes = readFileSync(path);
  const parsed = JSON.parse(bytes);
  if (!parsed.binding || !parsed.ocrTask || !expected ||
      parsed.binding.ocrTaskDigest !== sha256(Buffer.from(canonical(parsed.ocrTask), 'utf8')) ||
      parsed.binding.authorityDigest !== expected.authorityDigest ||
      parsed.binding.ownerArtifactDigest !== expected.ownerArtifactDigest ||
      parsed.binding.candidate.head !== expected.candidate.head ||
      parsed.binding.scopeDigest !== expected.scopeDigest) throw fail('REJECT_INVOCATION_SUBSTITUTION');
  return parsed;
}
