# D4-P6 external mechanism review

| Mechanism | Donor | P5 failure addressed | Complexity | Decision |
|---|---|---|---|---|
| Contract-aware intent declaration | Kodus/Qodo | Missing artifact value-level obligation | Low prompt change | Selected as the smallest justified change |
| Compact investigation state | ARTEX | None observed as primary failure | Medium | Deferred |
| Targeted gap investigation | Kodus gap-check | Could help, but navigation was not the failure | Medium | Deferred |
| Artifact/output-shape inspection | Review Router V4 | Directly addresses the false completion | Low | Incorporated into intent guidance |
| Multiple evidence references | ARTEX | Not the observed failure | Medium | Deferred |

Selected improvement: prompt guidance in `requirements_intent.md` requiring an artifact shape/content obligation when base contracts or schemas establish it. No generic graph, indexer or agent hierarchy was added.
