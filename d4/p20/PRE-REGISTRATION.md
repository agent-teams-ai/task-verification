# D4-P20 live diagnostic authorization and pre-registration

**Decision owner:** Iliya. **Reference:** D4-P20 maintainer directive, 2026-12-02.

The directive authorizes two standalone native `ocr requirements` research runs:
`SUPPLIED_REQUIREMENT_DIAGNOSTIC` and `OWNER_ONLY_AUTONOMOUS_DISCOVERY`. The runs
are bounded loopback Sub2API research only. They do not authorize `ocr review`,
production integration, any provider/account administration, merge or deployment.

Shared invariants: recorder binary OCR `50c1fe01c1767004ba8707c8098e3b04ab41df6a`
SHA-256 `0e6bd6d464863bab10e147cc325e188b8e9672a85d3caa5a769d20df9ff8bd72`;
Review Router base `f69e348a02984e3a1c3c7ac401a04c737065445b`; omission
`3439b3173f807043fab21f5add86bb1088a1e686`; 407 source-only authorized paths;
oracle test excluded; bounded loopback proxy to Sub2API `gpt-6.1-terra`; no
OpenRouter fallback; 24 admitted requests, 262,144 body bytes, 262,720 input tokens
and 8,192 output tokens per request; no retry. Raw trace is private local evidence;
only hashes and sanitized conclusions are published.

Order: supplied requirement first, freeze and score it, then owner-only. An envelope,
provider, recorder or provenance failure stops the batch. A finding unrelated to the
frozen P5 malformed-output contract is never scored as target detection.