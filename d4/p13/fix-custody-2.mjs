import fs from 'node:fs';

const DOC = 'D:/Project/_d4p1/tv/docs/experiments/d4-p13-sub2api-provisioning-and-protocol-gate.md';
const STATE = 'D:/Project/_d4p1/tv/d4/p13/evidence/provisioning-state.json';

const reportOld = 'the research key lives only in a mode-`600` file outside both repositories,';
const reportNew = 'the research key lives only in a local file outside both repositories (a POSIX mode is not enforceable on this NTFS volume, so custody rests on the file never entering version control),';
const stateOld = 'local secret file, mode 600, outside both repositories';
const stateNew = 'local secret file outside both repositories; a POSIX mode is not enforceable on this NTFS volume, so custody rests on the file never entering version control';

let doc = fs.readFileSync(DOC, 'utf8');
let state = fs.readFileSync(STATE, 'utf8');
let changed = 0;
if (doc.includes(reportOld)) { doc = doc.replace(reportOld, reportNew); changed += 1; } else { process.stdout.write('report claim not found\n'); }
if (state.includes(stateOld)) { state = state.replace(stateOld, stateNew); changed += 1; } else { process.stdout.write('state claim not found\n'); }
if (changed === 0) process.exit(1);
fs.writeFileSync(DOC, doc);
fs.writeFileSync(STATE, state);
process.stdout.write('custody claims replaced: ' + changed + '\n');
