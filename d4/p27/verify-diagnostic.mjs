// SPDX-License-Identifier: Apache-2.0

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const diagnosticPath = 'd4/p27/diagnostic.json';
const diagnostic = JSON.parse(await readFile(diagnosticPath, 'utf8'));
let failed = false;

for (const trace of diagnostic.trace_commitments) {
  const bytes = await readFile(resolve(trace.path));
  const digest = createHash('sha256').update(bytes).digest('hex');
  const events = bytes.toString('utf8').trim().split(/\r?\n/);
  const valid = digest === trace.sha256 && events.length === trace.events;
  console.log(`${trace.id}: ${valid ? 'ok' : 'mismatch'}`);
  failed ||= !valid;
}

for (const control of diagnostic.controls) {
  for (const entry of control.chronology) {
    const trace = diagnostic.trace_commitments.find((item) => item.id === entry.trace);
    if (!trace || entry.event < 1 || entry.event > trace.events) {
      console.error(`${control.id}: invalid chronology reference`);
      failed = true;
    }
  }
}

if (failed) process.exitCode = 1;
