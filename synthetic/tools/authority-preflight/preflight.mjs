// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto';

// Hash the exact UTF-8 bytes of a supplied immutable artifact, without normalization.
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const reject = status => ({ status });
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function preflight(input, trust) {
  if (!input || input.schema !== 'tv.authority/v1' || !trust ||
      !Buffer.isBuffer(input.ownerBytes) || !Array.isArray(input.requirements) ||
      input.requirements.length === 0 || !input.taskId || !input.candidate ||
      !Array.isArray(input.scope) || input.scope.length === 0 ||
      input.scope.some(p => typeof p !== 'string' || !p || p.startsWith('/') || p.split('/').includes('..')) ||
      new Set(input.scope).size !== input.scope.length ||
      input.requirements.some(r => !r || typeof r.id !== 'string' || !r.id || typeof r.text !== 'string' || !r.text || !['mandatory','optional'].includes(r.kind)) ||
      new Set(input.requirements.map(r => r.id)).size !== input.requirements.length)
    return reject('REJECT_INVALID_INPUT');
  if (typeof trust.verifyOwner !== 'function' || !trust.verifyOwner(input.taskId, digest(input.ownerBytes)))
    return reject('REJECT_UNTRUSTED_OWNER');
  let owner;
  try { owner = JSON.parse(input.ownerBytes.toString('utf8')); } catch { return reject('REJECT_INVALID_INPUT'); }
  if (owner.taskId !== input.taskId || !Array.isArray(owner.requirements) || typeof owner.owner_text !== 'string' || !owner.owner_text.trim())
    return reject('REJECT_INVALID_INPUT');
  if (!eq(owner.requirements, input.requirements)) return reject('REJECT_REQUIREMENT_MUTATION');
  if (!trust.candidate || !eq(input.candidate, trust.candidate)) return reject('REJECT_CANDIDATE_MISMATCH');
  if (!Array.isArray(trust.scope) || !eq([...input.scope].sort(), [...trust.scope].sort())) return reject('REJECT_SCOPE_MISMATCH');
  if (input.plan !== undefined) return reject('REJECT_UNTRUSTED_APPROVAL');
  return { status: 'ACCEPT_OWNER_ONLY', taskDigest: digest(input.ownerBytes),
    ocrTask: { owner_text: owner.owner_text, requirements: owner.requirements },
    candidate: input.candidate, scope: [...input.scope] };
}
