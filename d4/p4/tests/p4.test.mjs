// D4-P4 checks: frozen evidence integrity, citation applicability, packet leakage
// and material completeness. These are evaluation checks, not product tests.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const EVIDENCE = path.join(ROOT, 'd4/p3/runs/live-v6');
const P4 = path.join(ROOT, 'docs/experiments/d4-p4');
const RUNS = [
  { run: 'R-S1', kind: 'R', candidate: 'S1' },
  { run: 'R-S2', kind: 'R', candidate: 'S2' },
  { run: 'R-S3', kind: 'R', candidate: 'S3' },
  { run: 'O-S1', kind: 'O', candidate: 'S1' },
  { run: 'O-S2', kind: 'O', candidate: 'S2' },
  { run: 'O-S3', kind: 'O', candidate: 'S3' },
];
const PACKETS = [
  '01-candidate-a-requirements.md',
  '02-candidate-a-review.md',
  '03-candidate-b-review.md',
  '04-candidate-b-requirements.md',
  '05-candidate-c-requirements.md',
  '06-candidate-c-review.md',
];
const STATUS_TOKENS = [
  'supported_satisfaction',
  'confirmed_violation',
  'insufficient_evidence',
  'unassessed',
  'ambiguous',
  'optional_improvement',
  'not_applicable',
];
// Anything that would tell the reader which candidate is which, what was planted,
// or what answer is expected.
const LEAKAGE = [
  [/\bS[123]\b/, 'scenario id'],
  [/oracle/i, 'oracle'],
  [/ground[ -]?truth/i, 'ground truth'],
  [/inject/i, 'injected'],
  [/evaluator/i, 'evaluator'],
  [/\bcontrol\b/i, 'control case'],
  [/\bexpected\b/i, 'expectation'],
  [/\bdefect\b/i, 'defect label'],
  [/\bP[234]\b/, 'phase id'],
  [/glm|gpt-?5|openrouter|z-ai/i, 'model or provider name'],
  [/blind/i, 'blinding'],
];

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}
function rawPath(kind, run) {
  return kind === 'R'
    ? path.join(EVIDENCE, run, 'requirements/result.json')
    : path.join(EVIDENCE, run, 'review.json');
}
function packet(name) {
  return fs.readFileSync(path.join(P4, 'packets', name), 'utf8');
}

test('the six frozen outputs still match freeze.sha256', () => {
  const lines = fs.readFileSync(path.join(EVIDENCE, 'freeze.sha256'), 'utf8').trim().split('\n');
  const entries = lines.map((line) => {
    const [hash, rel] = line.split(/\s+/);
    return { hash, rel };
  });
  assert.equal(entries.length, 6);
  for (const { hash, rel } of entries) {
    const bytes = fs.readFileSync(path.join(EVIDENCE, rel));
    assert.equal(sha256(bytes), hash, `${rel} changed since it was frozen`);
  }
  // The same six documents the batch manifest claims to have run.
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  const expected = manifest.runs
    .map((r) => (r.path === 'R' ? `${r.run}/requirements/result.json` : `${r.run}/review.json`))
    .sort();
  assert.deepEqual(entries.map((e) => e.rel).sort(), expected);
});

test('candidate identity agrees across the manifest, the results and the task', () => {
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  assert.equal(manifest.identity.ocr_commit, 'b7b11802c5b963d51bdd3b06306ac4979eadbf4d');
  assert.equal(manifest.allocation.requests, 85);
  assert.match(manifest.identity.owner_task_sha256, /^[0-9a-f]{64}$/);
  for (const { run, kind } of RUNS) {
    const receipt = manifest.runs.find((r) => r.run === run);
    assert.ok(receipt, `${run} missing from the manifest`);
    const raw = readJSON(rawPath(kind, run));
    if (kind === 'R') {
      assert.equal(raw.candidate.head, receipt.candidate_head, `${run} head`);
      assert.equal(raw.candidate.base, receipt.candidate_base, `${run} base`);
      assert.equal(raw.intent.owner_text_sha256, `sha256:${manifest.identity.owner_task_sha256}`);
    } else {
      assert.equal(raw.manifest.input.resolved_head, receipt.candidate_head, `${run} head`);
      assert.equal(raw.manifest.input.resolved_base, receipt.candidate_base, `${run} base`);
    }
  }
  // One owner task, one base: the comparison is between candidates only.
  const bases = new Set(manifest.runs.map((r) => r.candidate_base));
  assert.equal(bases.size, 1);
});

test('every requirements finding cites an authorized source', () => {
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  for (const { run, kind } of RUNS.filter((r) => r.kind === 'R')) {
    const raw = readJSON(rawPath(kind, run));
    const receipt = manifest.runs.find((r) => r.run === run);
    const authorized = new Set(
      [...receipt.native.command.matchAll(/--candidate\s+(\S+)/g)].map((m) => m[1]),
    );
    assert.equal(authorized.size, 13, `${run} authorized inventory`);
    const ids = new Set(raw.requirements.map((r) => r.id));
    for (const finding of raw.findings) {
      assert.ok(ids.has(finding.requirement_id), `${run}: ${finding.id} names an unknown requirement`);
      assert.ok(authorized.has(finding.path), `${run}: ${finding.id} cites ${finding.path}, which was not authorized`);
      assert.ok(finding.start_line > 0 && finding.end_line >= finding.start_line, `${run}: ${finding.id} line range`);
      assert.ok(['satisfaction', 'violation'].includes(finding.claim_kind), `${run}: ${finding.id} claim kind`);
      assert.match(finding.observation_id, /^obs-[0-9a-f]+$/, `${run}: ${finding.id} observation binding`);
      assert.match(finding.evidence_sha256, /^sha256:[0-9a-f]{64}$/);
      const owner = raw.requirements.find((r) => r.id === finding.requirement_id);
      assert.ok(owner.findings.includes(finding.id), `${run}: ${finding.id} is not listed under ${owner.id}`);
    }
    // A finding stored on one candidate must not appear in another run's result.
    for (const other of raw.findings) {
      assert.equal(other.candidate_id, raw.candidate.digest);
      assert.equal(other.run_id, raw.run_id);
    }
  }
});

test('the batch has no unresolved liability in its own ledger totals', () => {
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  assert.equal(manifest.ledger.unresolvedUsd, 0);
  assert.equal(manifest.ledger.overrunUsd, 0);
  assert.equal(manifest.ledger.reservedUsd, 0);
  assert.ok(manifest.ledger.committedUsd < manifest.approved_ceiling_usd);
  // Every run settled and finished; the request cap was never exceeded.
  for (const run of manifest.runs) {
    assert.equal(run.settled, true);
    assert.equal(run.status, 'complete');
    assert.equal(run.proxies.halted, null);
    assert.ok(run.proxies.requests_admitted <= run.envelope.requests);
  }
});

test('the six packets exist and carry no answer-leaking term', () => {
  const names = fs.readdirSync(path.join(P4, 'packets')).sort();
  assert.deepEqual(names, PACKETS);
  for (const name of names) {
    const text = packet(name);
    for (const [pattern, label] of LEAKAGE) {
      assert.ok(!pattern.test(text), `${name} leaks ${label}: ${text.match(pattern)?.[0]}`);
    }
    // No oracle prose and no grading vocabulary.
    assert.ok(!/accept(ed)? as complete\W+is (wrong|correct)/i.test(text));
  }
});

test('requirements packets reproduce every native status and citation', () => {
  const cases = [
    { name: '01-candidate-a-requirements.md', run: 'R-S1', superseded: 0 },
    { name: '04-candidate-b-requirements.md', run: 'R-S2', superseded: 1 },
    { name: '05-candidate-c-requirements.md', run: 'R-S3', superseded: 0 },
  ];
  for (const { name, run, superseded } of cases) {
    const text = packet(name);
    const raw = readJSON(rawPath('R', run));
    assert.ok(text.includes(raw.decision), `${name} does not carry the native decision`);
    for (const row of raw.requirements) {
      assert.ok(text.includes(`### ${row.id} · ${row.status}`), `${name} is missing ${row.id} ${row.status}`);
      assert.ok(STATUS_TOKENS.includes(row.status));
    }
    for (const finding of raw.findings) {
      const cite = `${finding.path}:${finding.start_line}-${finding.end_line}`;
      assert.ok(text.includes(cite), `${name} is missing the citation ${cite}`);
    }
    for (const pattern of raw.coverage.patterns || []) {
      assert.ok(text.includes(`\`${pattern}\``), `${name} is missing the search pattern ${pattern}`);
    }
    const marks = text.match(/\*\*Not the verdict — retained claim\.\*\*/g) || [];
    assert.equal(marks.length, superseded, `${name} relabelled ${marks.length} claims, want ${superseded}`);
    if (superseded) {
      assert.ok(text.includes('Why: the obligation is reported violated'), `${name} gives no reason`);
    }
  }
});

test('review packets keep the native comments and add no verdict', () => {
  const cases = [
    { name: '02-candidate-a-review.md', run: 'O-S1' },
    { name: '03-candidate-b-review.md', run: 'O-S2' },
    { name: '06-candidate-c-review.md', run: 'O-S3' },
  ];
  for (const { name, run } of cases) {
    const text = packet(name);
    const raw = readJSON(rawPath('O', run));
    assert.equal(raw.status, 'complete');
    for (const comment of raw.comments) {
      assert.ok(
        text.includes(`${comment.path}:${comment.start_line}-${comment.end_line}`),
        `${name} is missing the comment location`,
      );
      const head = comment.content.replace(/```[\s\S]*$/, '').slice(0, 80);
      assert.ok(text.includes(head.slice(0, 40)), `${name} is missing a native comment body`);
    }
    for (const token of STATUS_TOKENS) {
      assert.ok(!text.includes(token), `${name} invents the requirements status ${token}`);
    }
    assert.ok(text.includes('does not report a requirement-level status'), `${name} hides the report type`);
    // The contaminated block stays out of the reader material.
    assert.ok(!/以太坊|0x1630|<\/script>/.test(text), `${name} still carries the unrelated block`);
    if (run === 'O-S2') {
      assert.ok(text.includes('unrelated characters'), 'the redaction is not disclosed');
    }
  }
});

test('the reader materials exist and the rubric is frozen', () => {
  const template = fs.readFileSync(path.join(P4, 'reader/response-template.md'), 'utf8');
  const blocks = template.match(/^## Packet \d/gm) || [];
  assert.equal(blocks.length, 6, 'the template must ask for six responses');
  for (let n = 1; n <= 7; n += 1) {
    const fields = template.match(new RegExp(`\\*\\*${n}\\.`, 'g')) || [];
    assert.equal(fields.length, 6, `field ${n} appears ${fields.length} times, want 6`);
  }
  const rubric = fs.readFileSync(path.join(P4, 'evaluator/rubric.md'), 'utf8');
  assert.ok(rubric.includes('Primary outcome'));
  assert.ok(rubric.includes('frozen before any reader response'));

  const freeze = fs.readFileSync(path.join(P4, 'freeze.sha256'), 'utf8').trim().split('\n');
  const entries = freeze.map((line) => line.split(/\s+/));
  for (const [hash, rel] of entries) {
    const bytes = fs.readFileSync(path.join(P4, rel));
    assert.equal(sha256(bytes), hash, `${rel} changed after it was frozen`);
  }
  const frozen = new Set(entries.map(([, rel]) => rel));
  for (const name of PACKETS) {
    assert.ok(frozen.has(`packets/${name}`), `${name} is not covered by the freeze`);
  }
  for (const rel of ['evaluator/rubric.md', 'reader/response-template.md']) {
    assert.ok(frozen.has(rel), `${rel} is not covered by the freeze`);
  }
});

test('appendix entries are numbered once each and match the packets', () => {
  const appendix = fs.readFileSync(path.join(P4, 'appendix/raw-output-index.md'), 'utf8');
  const entries = [...appendix.matchAll(/^\| (\d{2}) \| `([^`]+)` \|/gm)].map((m) => [m[1], m[2]]);
  assert.deepEqual(entries.map((e) => e[0]), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(entries.map((e) => e[1]), PACKETS);
  // Each packet points at its own appendix entry, not at the other member of its pair.
  entries.forEach(([entry, name]) => {
    assert.ok(packet(name).includes(`appendix entry ${entry}**`), `${name} does not cite entry ${entry}`);
  });
});

test('the order record covers both report types for every candidate', () => {
  const order = fs.readFileSync(path.join(P4, 'evaluator/presentation-order.md'), 'utf8');
  for (const label of ['A', 'B', 'C']) {
    assert.ok(order.includes(`| Candidate ${label} |`), `candidate ${label} missing from the order record`);
  }
  const reviewFirst = (order.match(/code review → requirements investigation/g) || []).length;
  assert.equal(reviewFirst, 1, 'the recorded crossover does not match the packets');
});

test('no packet or study document contains a credential', () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  };
  walk(P4);
  // The prefix is assembled so this file does not itself trip a scanner.
  const keyPrefix = ['sk', 'or', 'v1'].join('-');
  const keyPattern = new RegExp(`${keyPrefix}-[0-9a-f]{16,}`, 'i');
  const bearerPattern = new RegExp(`Bearer\\s+[A-Za-z0-9._-]{20,}`);
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!keyPattern.test(text), `${file} contains a provider key`);
    assert.ok(!bearerPattern.test(text), `${file} contains a bearer token`);
  }
});
