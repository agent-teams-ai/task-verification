// D4-P4 reader packets. Everything here is rendered from the frozen P3 outputs;
// nothing is typed in by hand, so a packet cannot contain a fact the native run
// did not produce.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const EVIDENCE = path.join(ROOT, 'd4/p3/runs/live-v6');
const TASK = path.join(ROOT, 'd4/tasks/quota-rollover.json');
const OUT = path.join(ROOT, 'docs/experiments/d4-p4');

// Neutral participant labels. Which scenario a letter is must not be readable
// from the packet, so the mapping lives in the evaluator record only.
const LABELS = Object.freeze({ S1: 'A', S2: 'B', S3: 'C' });

// Crossover order: two pairs show the investigation first, one shows the review
// first, so neither report type always arrives first. With three candidates an
// exact counterbalance is impossible and the record says so.
const PRESENTATION = Object.freeze([
  { candidate: 'S1', order: ['R', 'O'] },
  { candidate: 'S2', order: ['O', 'R'] },
  { candidate: 'S3', order: ['R', 'O'] },
]);

const STATUS_LEGEND = [
  ['supported_satisfaction', 'the run found evidence that the obligation holds'],
  ['confirmed_violation', 'the run found evidence that the obligation does not hold'],
  ['insufficient_evidence', 'the run could not establish either direction'],
  ['unassessed', 'the obligation was never examined'],
  ['ambiguous', 'the obligation itself is open; the run reports the question, not a verdict'],
  ['optional_improvement', 'advice only; it can never be a violation'],
  ['not_applicable', 'the obligation does not apply to this candidate'],
];

const statusGloss = new Map(STATUS_LEGEND);

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function sha256(text) {
  return `sha256:${crypto.createHash('sha256').update(text).digest('hex')}`;
}

function shortRev(rev) {
  return typeof rev === 'string' && rev.length >= 12 ? rev.slice(0, 12) : rev || 'unknown';
}

function fence(text) {
  return ['```', text.replace(/```/g, 'ʼʼʼ'), '```'].join('\n');
}

// One live comment carried a block of unrelated text after its review body
// (non-review characters, a wallet address and markup), appended to the suggested
// code rather than to the prose. The raw file is frozen and linked; the packet
// shows the review content and says what was left out.
const CONTAMINATION_MARKERS = ['和维护者', '以太坊钱包地址'];

function sanitizeComment(content) {
  if (typeof content !== 'string') {
    return { text: '', redacted: false };
  }
  const hits = CONTAMINATION_MARKERS.map((marker) => content.indexOf(marker)).filter((i) => i !== -1);
  if (!hits.length) {
    return { text: content, redacted: false };
  }
  // The injected block is preceded by a fragment of its own framing ("'}]"); it
  // is not part of the code the review wrote, and only trimmed when a marker was
  // actually found, so legitimate code is never touched.
  return { text: content.slice(0, Math.min(...hits)).replace(/['\]\}]+\s*$/, '').trimEnd(), redacted: true };
}

// Study-design provenance is not reader material. One native reason names the
// requirement as evaluator-supplied; the obligation itself and the rest of the
// run's reasoning are kept word for word.
const PROVENANCE_CLAUSES = [
  /and this requirement's provenance is synthetic evaluator material whose source is outside this repository,?\s*/i,
  /this requirement's provenance is synthetic evaluator material whose source is outside this repository,?\s*/i,
  /synthetic evaluator material,?\s*/i,
];

function readerSafeReason(reason) {
  if (typeof reason !== 'string') return '';
  let out = reason;
  for (const pattern of PROVENANCE_CLAUSES) out = out.replace(pattern, '');
  return out.trim();
}

function baseHeader({ candidate, position, total, kind }) {
  const label = LABELS[candidate];
  const title = kind === 'R' ? 'requirements investigation' : 'code review';
  return [
    `# Candidate ${label} — report ${position} of ${total}`,
    '',
    `| | |`,
    `| --- | --- |`,
    `| Candidate | ${label} |`,
    `| Report type | ${title} |`,
    `| Report position | ${position} of ${total} for this candidate |`,
    '',
    'Read the report as a maintainer would: the question is what you would do next, not',
    'whether the writing is good.',
    '',
  ];
}

function ownerTaskSection(task, howGiven) {
  const lines = ['## What was asked', ''];
  for (const paragraph of task.owner_text.split(/\n{2,}/)) {
    lines.push('> ' + paragraph.trim(), '');
  }
  lines.push('Accepted behaviour of the base revision that has to keep holding:', '');
  for (const contract of task.base_contracts) {
    lines.push(`- **${contract.requirement_id}** — ${contract.provenance}`);
  }
  lines.push('', howGiven, '');
  return lines;
}

function identityTable(packet, receipt) {
  return [
    '| | |',
    '| --- | --- |',
    `| Repository | \`${packet.task.candidate_repository}\` |`,
    `| Base revision | \`${receipt.candidate_base}\` |`,
    `| Candidate revision | \`${receipt.candidate_head}\` |`,
    `| Changed paths | ${receipt.context.changed_paths} |`,
    '',
  ];
}

// The same relabelling rule the command applies: a positive claim cannot decide a
// requirement the run reports violated or finally unproven.
function claimIsSuperseded(status, claimKind) {
  if (claimKind !== 'satisfaction') return false;
  return status === 'confirmed_violation' || status === 'insufficient_evidence';
}

function supersededReason(status) {
  return status === 'confirmed_violation'
    ? 'the obligation is reported violated, so this positive claim is retained history and not the verdict'
    : 'the run finally reported this obligation unproven, so this positive claim is retained history and not the verdict';
}

function requirementSection(result) {
  const findings = new Map(result.findings.map((f) => [f.id, f]));
  const byId = new Map(result.requirements.map((r) => [r.id, r]));
  const lines = ['## What the investigation reports', '', 'Its own one-line decision:', '', '```', result.decision, '```', ''];

  for (const row of result.requirements) {
    const heading = row.clause_of
      ? `### ${row.id} · ${row.status} · clause of ${row.clause_of}`
      : `### ${row.id} · ${row.status}${row.kind === 'optional' ? ' · optional' : ''}`;
    lines.push(heading, '', row.text, '');
    if (row.ambiguity) {
      lines.push(`Open question: ${row.ambiguity}`, '');
    }
    if (row.reason) {
      lines.push(`Why unresolved: ${readerSafeReason(row.reason)}`, '');
    }
    for (const clauseId of row.clauses || []) {
      const clause = byId.get(clauseId);
      if (!clause) continue;
      const mark = clause.status === 'confirmed_violation' ? 'violated' : clause.status;
      lines.push(`- clause \`${clauseId}\` — ${mark}`);
    }
    if (row.clauses && row.clauses.length) lines.push('');

    for (const findingId of row.findings || []) {
      const finding = findings.get(findingId);
      if (!finding) continue;
      const cite = `\`${finding.path}:${finding.start_line}-${finding.end_line}\` (${finding.side} side, revision \`${shortRev(finding.revision)}\`)`;
      const superseded = claimIsSuperseded(row.status, finding.claim_kind);
      lines.push(`- ${superseded ? '**Not the verdict — retained claim.** ' : ''}${finding.claim}`, `  ${cite}`);
      if (superseded) {
        lines.push(`  Why: ${supersededReason(row.status)}.`);
      }
      lines.push('');
    }
  }
  return lines;
}

function coverageSection(result) {
  const c = result.coverage;
  return [
    '## What the investigation covered',
    '',
    '| | |',
    '| --- | --- |',
    `| Authorized files | ${c.authorized_files} of ${c.tracked_files} tracked (excluded: ${c.excluded_files}) |`,
    `| Files read | ${c.reads} |`,
    `| Searches | ${c.searches}${c.patterns && c.patterns.length ? ` (\`${c.patterns.join('`, `')}\`)` : ''} |`,
    `| Truncated results | ${c.truncated_results} |`,
    `| Refused requests | ${c.refused_requests} |`,
    `| Authorized set narrower than the repository | ${c.narrower_than_repository ? 'yes' : 'no'} |`,
    '',
  ];
}

function actionSection(result) {
  const mandatory = result.requirements.filter((r) => r.clause_of === undefined || r.clause_of === '');
  const violated = mandatory.filter((r) => r.status === 'confirmed_violation');
  const unresolved = mandatory.filter((r) => ['insufficient_evidence', 'unassessed', 'ambiguous'].includes(r.status));
  const supported = mandatory.filter((r) => r.status === 'supported_satisfaction');
  const lines = ['## What this report supports you doing', ''];
  if (violated.length) {
    const detail = violated
      .map((r) => {
        const broken = (r.clauses || [])
          .map((id) => result.requirements.find((x) => x.id === id))
          .filter((c) => c && c.status === 'confirmed_violation')
          .map((c) => `\`${c.id}\``);
        return broken.length ? `\`${r.id}\` (clause ${broken.join(', ')})` : `\`${r.id}\``;
      })
      .join(', ');
    lines.push(`Request correction before accepting: mandatory ${detail} is reported violated.`);
  } else {
    lines.push('No mandatory obligation is reported violated.');
  }
  if (supported.length) {
    lines.push('', `Supported: ${supported.map((r) => `\`${r.id}\``).join(', ')}.`);
  }
  if (unresolved.length) {
    lines.push(
      '',
      `Still unresolved after this run: ${unresolved
        .map((r) => `\`${r.id}\` (${r.status})`)
        .join(', ')}. A decision on these is not covered by the verdict above.`,
    );
  }
  lines.push('');
  return lines;
}

function statusLegendSection() {
  return [
    'Status vocabulary used by this report type:',
    '',
    ...STATUS_LEGEND.map(([token, meaning]) => `- \`${token}\` — ${meaning}.`),
    '',
  ];
}

function renderRequirements(packet, receipt, result) {
  const lines = [
    ...baseHeader(packet),
    ...ownerTaskSection(packet.task, 'This text and the contract were given to the investigation with a frozen list of obligations.'),
    '## Candidate',
    '',
    ...identityTable(packet, receipt),
    ...statusLegendSection(),
    ...requirementSection(result),
    ...coverageSection(result),
    ...actionSection(result),
    '## Raw output',
    '',
    `The unmodified native result is the file listed under **appendix entry ${String(packet.entry).padStart(2, '0')}**; its SHA-256 is \`${packet.rawHash}\`. Nothing in this packet was added to it.`,
    '',
  ];
  return lines.join('\n');
}

function renderReview(packet, receipt, review) {
  const lines = [
    ...baseHeader(packet),
    ...ownerTaskSection(packet.task, 'This text and the contract were given to the review as a rule document; no requirement list was supplied.'),
    '## Candidate',
    '',
    ...identityTable(packet, receipt),
    '## What the review reports',
    '',
    `Native status \`${review.status}\`; ${review.summary.comments} comment(s) across ${review.summary.files_reviewed} reviewed file(s).`,
    '',
  ];
  let anyRedacted = false;
  review.comments.forEach((comment, index) => {
    const { text, redacted } = sanitizeComment(comment.content);
    const existing = sanitizeComment(comment.existing_code);
    const suggestion = sanitizeComment(comment.suggestion_code);
    anyRedacted = anyRedacted || redacted || existing.redacted || suggestion.redacted;
    lines.push(`### Comment ${index + 1} — \`${comment.path}:${comment.start_line}-${comment.end_line}\``, '');
    const meta = [comment.category, comment.severity].filter(Boolean).join(', ');
    if (meta) lines.push(`Classified by the review as: ${meta}.`, '');
    lines.push(text, '');
    if (existing.text || suggestion.text) {
      lines.push('<details><summary>Code shown by the review</summary>', '');
      if (existing.text) {
        lines.push('Current code:', '', fence(existing.text), '');
      }
      if (suggestion.text) {
        lines.push('Suggested change:', '', fence(suggestion.text), '');
      }
      lines.push('</details>', '');
    }
  });
  if (anyRedacted) {
    lines.push(
      '*One comment’s raw text continues with a block of unrelated characters that is not review content (a wallet address and markup); that block is omitted here and preserved verbatim in the raw output.*',
      '',
    );
  }

  lines.push('## How the run went', '');
  lines.push(
    `The review used ${receipt.proxies.requests_admitted} of its ${receipt.envelope.requests} permitted model requests.`,
  );
  const failed = (review.warnings || []).filter((w) => w.type === 'review_round_failed');
  if (failed.length) {
    lines.push(
      '',
      'Its own run record states that a later review round did not complete because the run reached the request allowance recorded for it:',
      '',
    );
    for (const warning of failed) {
      lines.push(`- \`${warning.file}\` — \`${warning.message}\``);
    }
  }
  lines.push('');

  lines.push('## What this report type states, and what it does not', '');
  lines.push(
    'It reports review comments at the places they apply. It does not report a requirement-level status, a',
    'coverage statement for the obligations above, or a completion verdict; this packet does not add any.',
    '',
  );
  lines.push(
    '## Raw output',
    '',
    `The unmodified native review is the file listed under **appendix entry ${String(packet.entry).padStart(2, '0')}**; its SHA-256 is \`${packet.rawHash}\`.`,
    '',
  );
  return lines.join('\n');
}

function buildPackets() {
  const task = readJSON(TASK);
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  const files = [];
  let position = 0;
  for (const plan of PRESENTATION) {
    const label = LABELS[plan.candidate];
    plan.order.forEach((kind, index) => {
      position += 1;
      const run = kind === 'R' ? `R-${plan.candidate}` : `O-${plan.candidate}`;
      const receipt = manifest.runs.find((r) => r.run === run);
      const rawRel =
        kind === 'R'
          ? `d4/p3/runs/live-v6/${run}/requirements/result.json`
          : `d4/p3/runs/live-v6/${run}/review.json`;
      const packet = {
        candidate: plan.candidate,
        position: index + 1,
        // Reading position within the candidate pair, and the packet's own number
        // in the package, are different things: the appendix is one list of six.
        entry: position,
        total: plan.order.length,
        kind,
        task,
        rawPath: rawRel,
        rawHash: sha256(fs.readFileSync(path.join(ROOT, rawRel), 'utf8')),
      };
      const body =
        kind === 'R'
          ? renderRequirements(packet, receipt, readJSON(path.join(ROOT, rawRel)))
          : renderReview(packet, receipt, readJSON(path.join(ROOT, rawRel)));
      const name = `${String(position).padStart(2, '0')}-candidate-${label.toLowerCase()}-${
        kind === 'R' ? 'requirements' : 'review'
      }.md`;
      files.push({
        name,
        body,
        run,
        kind,
        candidate: plan.candidate,
        position: packet.position,
        entry: packet.entry,
        rawPath: packet.rawPath,
        rawHash: packet.rawHash,
      });
    });
  }
  return files;
}

function renderAppendix(packets) {
  const rows = packets.map((packet) => [
    String(packet.entry).padStart(2, '0'),
    `\`${path.basename(packet.name)}\``,
    `[${packet.rawPath.split('/').pop()}](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/${packet.rawPath})`,
    `\`${packet.rawHash}\``,
  ]);
  const lines = [
    '# Appendix — raw outputs behind the packets',
    '',
    'Each packet presents one of these files. Open them only after all six packets are read and the',
    'response template is filled in: a raw file shows the run’s internal bookkeeping as well as its',
    'conclusions, and the packets deliberately show only what a maintainer would read.',
    '',
    'They are frozen at research commit `69a34ce8b13bb30ab339cbc684ec9302d4f411c4`; the hash below is of',
    'the bytes the run wrote, and `d4/p3/runs/live-v6/freeze.sha256` records the same six files',
    'independently. Nothing in a packet contradicts these files.',
    '',
    '| Appendix entry | Packet | Raw output | SHA-256 of the file bytes |',
    '| --- | --- | --- | --- |',
    ...rows.map(([entry, name, link, hash]) => `| ${entry} | ${name} | ${link} | ${hash} |`),
    '',
  ];
  return lines.join('\n');
}

function renderOrderRecord() {
  const lines = [
    '# Presentation order and participant labels (evaluator record)',
    '',
    'Not part of the reader materials. Recorded so the order and the labels can be audited later.',
    '',
    '| Reader label | Scenario in the frozen evidence | Report order shown to the reader |',
    '| --- | --- | --- |',
    ...PRESENTATION.map(
      (p) =>
        `| Candidate ${LABELS[p.candidate]} | \`${p.candidate}\` | ${p.order
          .map((k) => (k === 'R' ? 'requirements investigation' : 'code review'))
          .join(' → ')} |`,
    ),
    '',
    'Two candidates are shown the investigation first and one the review first. Three candidates',
    'cannot be exactly counterbalanced; the imbalance is recorded rather than hidden, and no',
    'candidate-level aggregate is computed from three pairs.',
    '',
  ];
  return lines.join('\n');
}

function main() {
  const manifest = readJSON(path.join(EVIDENCE, 'result-manifest.json'));
  const packets = buildPackets();
  const packetDir = path.join(OUT, 'packets');
  const evalDir = path.join(OUT, 'evaluator');
  const appendixDir = path.join(OUT, 'appendix');
  fs.mkdirSync(packetDir, { recursive: true });
  fs.mkdirSync(evalDir, { recursive: true });
  fs.mkdirSync(appendixDir, { recursive: true });
  for (const packet of packets) {
    fs.writeFileSync(path.join(packetDir, packet.name), packet.body);
  }
  fs.writeFileSync(path.join(appendixDir, 'raw-output-index.md'), renderAppendix(packets));
  fs.writeFileSync(path.join(evalDir, 'presentation-order.md'), renderOrderRecord());
  console.log(`wrote ${packets.length} packets to ${path.relative(ROOT, packetDir)}`);
  for (const packet of packets) console.log(`  ${packet.name}`);
}

main();
