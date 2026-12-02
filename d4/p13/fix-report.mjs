import fs from 'node:fs';

const DOC = 'D:/Project/_d4p1/tv/docs/experiments/d4-p13-sub2api-provisioning-and-protocol-gate.md';

const oldBlock = [
  '- `d4/p12/tests/p12.test.mjs` **7/7**;',
  '- `synthetic/next-family/tests/proxy-path.test.mjs` **7/7**;',
  '- the remaining proxy suites (`proxy-limits`, `budget`, `attempt`, `serialize`, `fixture`) reported no pass count in this run and are recorded as **not re-verified**, not as passing;',
  '- no source file changed, so no Go build, vet or gofmt step applies; the only deployment change was the local untracked `BIND_HOST` value.',
].join('\n');

const newBlock = [
  '- `d4/p12/tests/p12.test.mjs` **7/7**; `synthetic/next-family/tests/proxy-path.test.mjs` **7/7**, `budget` **9/9**, `attempt` **6/6**;',
  '- `proxy-limits`, `serialize` and `fixture` fail before reaching an assertion: the first two import a module from a workspace path that does not exist here (`.isolation-tmp/d12/sdk-src/...`), and `fixture` needs the missing `synthetic/next-family/repo`. They are pre-existing environment failures, recorded as **not re-verified**, not as passing;',
  '- no source file changed, so no Go build, vet or gofmt step applies; the only deployment change was the local untracked `BIND_HOST` value.',
].join('\n');

const text = fs.readFileSync(DOC, 'utf8');
if (!text.includes(oldBlock)) {
  process.stdout.write('verification block not found; nothing written\n');
  process.exit(1);
}
fs.writeFileSync(DOC, text.replace(oldBlock, newBlock));
process.stdout.write('report verification block corrected\n');
