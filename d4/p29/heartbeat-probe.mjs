// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const [source, expected] = process.argv.slice(2);
assert(source && ['pause', 'still-waiting'].includes(expected));
const { sse } = await import(pathToFileURL(source));
let timer;
let heartbeats = 0;
const controller = new AbortController();
const body = new ReadableStream({
  start(stream) {
    timer = setInterval(() => {
      heartbeats++;
      stream.enqueue(new TextEncoder().encode(': keepalive\n\n'));
    }, 5);
  },
  cancel() { clearInterval(timer); },
});
const pending = sse(body, controller.signal, 100, 40).next();
try {
  const outcome = await Promise.race([
    pending.then(() => 'ended', (err) => err.name === 'Error' && /operation paused/.test(err.message) ? 'pause' : `error:${err.message}`),
    sleep(200).then(() => 'still-waiting'),
  ]);
  assert(heartbeats >= 2, `insufficient heartbeat samples: ${heartbeats}`);
  console.log(JSON.stringify({ outcome, heartbeats, expected, semantic_events: 0, network_requests: 0 }));
  assert.equal(outcome, expected);
} finally {
  controller.abort(new Error('Probe complete'));
  clearInterval(timer);
  await pending.catch(() => {});
}
