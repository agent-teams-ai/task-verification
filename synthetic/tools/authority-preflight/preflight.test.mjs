// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { digest, preflight } from './preflight.mjs';
const bytes = Buffer.from(JSON.stringify({taskId:'T1',owner_text:'Keep service working',requirements:[{id:'R1',text:'Keep service working',kind:'mandatory',source:'owner_stated',basis:'Keep service working'}]}));
const candidate = {repository:'fixture',base:'a'.repeat(40),head:'b'.repeat(40)};
const scope = ['src/a.go'];
const requirements = JSON.parse(bytes).requirements;
const input = () => ({schema:'tv.authority/v1',taskId:'T1',ownerBytes:bytes,requirements:structuredClone(requirements),candidate,scope});
const trust = () => ({verifyOwner:(id,h)=>id==='T1' && h===digest(bytes),candidate,scope});
test('owner-only preserves criteria and emits native input',()=>{const r=preflight(input(),trust()); assert.equal(r.status,'ACCEPT_OWNER_ONLY');assert.deepEqual(r.ocrTask.requirements,requirements)});
test('agent self approval and plan additions are rejected',()=>{const x=input(); x.plan={approved:true}; assert.equal(preflight(x,trust()).status,'REJECT_UNTRUSTED_APPROVAL')});
test('criteria removal and mutation fail',()=>{for(const r of [[],[{...requirements[0],kind:'optional'}],[{...requirements[0],text:'different'}]]){const x=input();x.requirements=r;assert.ok(['REJECT_INVALID_INPUT','REJECT_REQUIREMENT_MUTATION'].includes(preflight(x,trust()).status))}});
test('candidate and scope mismatch fail closed',()=>{const x=input(); x.candidate={...candidate,head:'c'.repeat(40)};assert.equal(preflight(x,trust()).status,'REJECT_CANDIDATE_MISMATCH');const y=input();y.scope=['src/b.go'];assert.equal(preflight(y,trust()).status,'REJECT_SCOPE_MISMATCH')});
test('digest is identity not authentication',()=>{assert.equal(preflight(input(),{...trust(),verifyOwner:()=>false}).status,'REJECT_UNTRUSTED_OWNER');assert.notEqual(digest(bytes),digest(Buffer.concat([bytes,Buffer.from(' ')])))});
test('invalid scope and empty task are rejected',()=>{const x=input();x.scope=['../secret'];assert.equal(preflight(x,trust()).status,'REJECT_INVALID_INPUT')});
