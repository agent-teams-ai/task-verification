// Freeze the reader materials and the rubric. Run after the documents are final;
// re-running before any response exists is legitimate, and the study record says
// when it was frozen.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/experiments/d4-p4');

const FILES = [
  'reader/how-to-review.md',
  'reader/response-template.md',
  'evaluator/rubric.md',
  'appendix/raw-output-index.md',
];

export function frozenFiles() {
  const packets = fs
    .readdirSync(path.join(OUT, 'packets'))
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => `packets/${name}`);
  return [...FILES.slice(0, 1), ...packets, ...FILES.slice(1)];
}

export function hashFile(rel) {
  const bytes = fs.readFileSync(path.join(OUT, rel));
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const lines = frozenFiles().map((rel) => `${hashFile(rel)}  ${rel}`);
  fs.writeFileSync(path.join(OUT, 'freeze.sha256'), lines.join('\n') + '\n');
  console.log(`froze ${lines.length} files into docs/experiments/d4-p4/freeze.sha256`);
}
