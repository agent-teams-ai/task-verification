# Appendix — raw outputs behind the packets

Each packet presents one of these files. Open them only after all six packets are read and the
response template is filled in: a raw file shows the run’s internal bookkeeping as well as its
conclusions, and the packets deliberately show only what a maintainer would read.

They are frozen at research commit `69a34ce8b13bb30ab339cbc684ec9302d4f411c4`; the hash below is of
the bytes the run wrote, and `d4/p3/runs/live-v6/freeze.sha256` records the same six files
independently. Nothing in a packet contradicts these files.

| Appendix entry | Packet | Raw output | SHA-256 of the file bytes |
| --- | --- | --- | --- |
| 01 | `01-candidate-a-requirements.md` | [result.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/R-S1/requirements/result.json) | `sha256:ef6c77c5514fdc3a90c9339093ca529b0851e05ffe051162498499e8189a58d1` |
| 02 | `02-candidate-a-review.md` | [review.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/O-S1/review.json) | `sha256:48b8dd11ba3487497751ccc75386077493fe21a67115c0078cd25ecd798b680a` |
| 03 | `03-candidate-b-review.md` | [review.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/O-S2/review.json) | `sha256:58365bc84fda0c066fe3828e10dec41c28644058179696ff124d7b1e05261c71` |
| 04 | `04-candidate-b-requirements.md` | [result.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/R-S2/requirements/result.json) | `sha256:6e25ec60f94b1bb182f1f2cb822cef63fb04ef73b4701743d4bac38c2fa58076` |
| 05 | `05-candidate-c-requirements.md` | [result.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/R-S3/requirements/result.json) | `sha256:1c2c28d01b54cf97b73b9cec56b5ba48a061221575144b73df93f03343bf21b9` |
| 06 | `06-candidate-c-review.md` | [review.json](https://github.com/agent-teams-ai/task-verification/blob/69a34ce8b13bb30ab339cbc684ec9302d4f411c4/d4/p3/runs/live-v6/O-S3/review.json) | `sha256:26ebffa22612e0d87714a28dcb3a28c507b3ee03ebf347c1c7f6077b244177ae` |
