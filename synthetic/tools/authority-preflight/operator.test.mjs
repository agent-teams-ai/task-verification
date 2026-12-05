// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { prepareOperatorInvocation, sha256, verifyInvocation } from './operator.mjs';
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'tv-p3-'));
  const repo = join(root, 'repo'); mkdirSync(repo); git(repo, ['init', '-q']); git(repo, ['config', 'user.email', 'tv@example.invalid']); git(repo, ['config', 'user.name', 'TV']);
  writeFileSync(join(repo, 'service.txt'), 'base\n'); git(repo, ['add', '.']); git(repo, ['commit', '-qm', 'base']); const base = git(repo, ['rev-parse', 'HEAD']);
  writeFileSync(join(repo, 'service.txt'), 'head\n'); git(repo, ['add', '.']); git(repo, ['commit', '-qm', 'head']); const head = git(repo, ['rev-parse', 'HEAD']);
  const task = Buffer.from(JSON.stringify({ taskId: 'task-1', owner_text: 'Use the new value.', requirements: [{ id: 'R1', text: 'Use the new value.', kind: 'mandatory', source: 'owner_stated', basis: 'Use the new value.' }] }));
  writeFileSync(join(root, 'owner-task.json'), task);
  const authority = { schema: 'tv.operator-authority/v1', taskId: 'task-1', repository: repo, base, head, scopeDigest: sha256(Buffer.from(JSON.stringify(['service.txt']))), ownerArtifact: { path: 'owner-task.json', sha256: sha256(task) } };
  writeFileSync(join(root, 'authority.json'), JSON.stringify(authority));
  return { root, repo, base, head, authorityPath: join(root, 'authority.json'), output: join(root, 'out', 'invocation.json'), scope: ['service.txt'] };
}
const accepted = f => prepareOperatorInvocation({ authorityPath: f.authorityPath, repo: f.repo, base: f.base, head: f.head, scope: f.scope, outputPath: f.output });
test('real Git operator authority produces immutable supplied task binding', () => { const f = fixture(), r = accepted(f); assert.equal(r.status, 'ACCEPT_OPERATOR_OWNER_ONLY'); assert.equal(r.binding.candidate.head, f.head); assert.equal(r.ocrTask.requirements[0].id, 'R1'); assert.equal(verifyInvocation(f.output, r.binding).ocrTask.owner_text, 'Use the new value.'); });
test('stale revision, repository substitution and expanded scope reject', () => { const f = fixture(); assert.throws(() => prepareOperatorInvocation({ authorityPath:f.authorityPath,repo:f.repo,base:f.base,head:f.base,scope:f.scope,outputPath:f.output }), /REJECT_CANDIDATE_MISMATCH/); const other = fixture(); assert.throws(() => prepareOperatorInvocation({ authorityPath:f.authorityPath,repo:other.repo,base:f.base,head:f.head,scope:f.scope,outputPath:f.output }), /REJECT_CANDIDATE_MISMATCH/); assert.throws(() => prepareOperatorInvocation({ authorityPath:f.authorityPath,repo:f.repo,base:f.base,head:f.head,scope:['service.txt','missing.txt'],outputPath:f.output }), /REJECT_SCOPE_MISMATCH/); });
test('mutated owner artifact and plan claims reject', () => { const f = fixture(); writeFileSync(join(f.root, 'owner-task.json'), '{"taskId":"task-1","owner_text":"changed","requirements":[]}'); assert.throws(() => accepted(f), /REJECT_REQUIREMENT_MUTATION/); const g = fixture(), a = JSON.parse(readFileSync(g.authorityPath)); a.plan = { approved: true }; writeFileSync(g.authorityPath, JSON.stringify(a)); assert.throws(() => accepted(g), /REJECT_INVALID_INPUT/); });
test('post-preflight task substitution rejects at invocation verification', () => { const f = fixture(), r = accepted(f); const doc = JSON.parse(readFileSync(f.output)); doc.ocrTask.requirements[0].text = 'changed'; writeFileSync(f.output, JSON.stringify(doc)); assert.throws(() => verifyInvocation(f.output, r.binding), /REJECT_INVOCATION_SUBSTITUTION/); });
