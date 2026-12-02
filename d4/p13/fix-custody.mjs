import fs from 'node:fs';

const DOC = 'D:/Project/_d4p1/tv/docs/experiments/d4-p13-sub2api-provisioning-and-protocol-gate.md';
const STATE = 'D:/Project/_d4p1/tv/d4/p13/evidence/provisioning-state.json';

const reportOld = 'Credential isolation held: the research key lives only in a mode-`600` file outside both repositories, `deploy/.env` is ignored by `deploy/.gitignore`, no key was written into evidence, and no credential was passed to a child process.';
const reportNew = 'Credential isolation held, with one correction to the P12 wording: the research key lives only in a local file outside both repositories, but this NTFS volume does not enforce a POSIX mode, so `chmod 600` has no effect and custody rests on the file never entering version control. `deploy/.env` is ignored by `deploy/.gitignore`, no key was written into evidence, and no credential was passed to a child process.';

const stateOld = 'local secret file, mode 600, outside both repositories';
const stateNew = 'local secret file outside both repositories; a POSIX mode is not enforceable on this NTFS volume, so custody rests on the path never entering version control';

const doc = fs.readFileSync(DOC, 'utf8');
const state = fs.readFileSync(STATE, 'utf8');
if (!doc.includes(reportOld)) { process.stdout.write('report custody paragraph not found\n'); process.exit(1); }
if (!state.includes(stateOld)) { process.stdout.write('state custody field not found\n'); process.exit(1); }

fs.writeFileSync(DOC, doc.replace(reportOld, reportNew));
fs.writeFileSync(STATE, state.replace(stateOld, stateNew));
process.stdout.write('custody wording corrected in report and evidence\n');
