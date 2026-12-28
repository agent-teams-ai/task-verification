# TV-R81 source mapping

Source: `agent-teams-ai/open-code-review`, branch
`tv-r68/github-hosted-evaluation-preparation`, committed HEAD
`597b1b28258f96aa58ac38016e6451a9f1b38ade` plus the six local entries in
[inventory](source-inventory.md). Destination: `agent-teams-ai/task-verification`,
branch `feat/tv-r81-evaluation-migration`, base
`f6fed714a1105afe9dc967494740cfc74904f1c9`.
These are different repositories and histories. This is a working-tree file
copy, not a merge, move, submodule or claim of shared history.

All paths in this table are under `tools/evaluation/`. SHA-256 values refer to
exact original working-tree bytes. For the nine copied files, destination bytes
and staged Git blobs match the same hash; no integration edits were required.

| Original filename | State / destination | Original SHA-256 (= destination when copied) |
| --- | --- | --- |
| `collector.py` | Tracked unchanged; same path | `53192448cc6245afa48f68d928d242ad48339aaa8f54da8b10f2b4b923c8bbd4` |
| `test_collector.py` | Tracked modified; same path, local tests included | `93243f9237ab325936f68b6b63a49f48f7a2b638003eb3b9ac750bc97445b50a` |
| `stream_capture.py` | Untracked; same path | `85ef4ce9a7719f12361f7257ab2a3c1afededcada4fdb25d41a43470af1fcf9e` |
| `test_stream_capture.py` | Untracked; same path | `13f2a2ef97b0578cafb203c5013b9251d4aa526006b0d124e541f2c01eab23c6` |
| `stream_supervisor.py` | Untracked TV-R76 repair; same path | `0c71a37da0fd969892735cb08c2282636f9b6bf21ef8872212aa17596426a3d1` |
| `test_stream_supervisor.py` | Untracked TV-R76 tests; same path | `cd71a1d491af92a665320929e1235188c9f08574721349da9a55b93f484504c7` |
| `synthetic_pipe_producer.py` | Untracked; same path | `9ecee0c553cc4aabe0d7abc34abc53273e80d6aeaedc745e09a06fa16a54b86d` |
| `check_contract.py` | Tracked unchanged; same path | `c2b7e7f08edfbc4136c458d30b1c36797e26e44e5a3e28b3b6fff3b10a7f2d7c` |
| `contract.json` | Tracked unchanged; same path | `5223976c6cb9fee5173d0154c525c4c9fb70b667ef3109ac79c5c8bb82553a7a` |
| `runner_probe.py` | Not copied: optional host observation, outside dependency closure | `5e6280421dff222210125d885b6b47d7ba0d2c8f9009287b3792865338618ac2` |
| `README.md` | Not copied: replaced by new canonical usage documentation | `80bccaa402786bce9eb42805fda8564783eec740d18f489a577742e97a600fa6` |

The two TV-R76 principal hashes also match the historical TV-R76 report.
New files: canonical evaluation README, scoped attribution NOTICE and six
TV-R81 reports plus manifest. The experiment index gains a navigation link.

## Licensing and attribution

Both root code licenses are Apache-2.0; all eight copied Python files retain
their existing SPDX and `Copyright 2026 alibaba/open-code-review Contributors`
headers. The unchanged JSON is covered by the donor code license. No third-party
application import is part of this closure. The applicable upstream attribution
from the donor root NOTICE is retained in `tools/evaluation/NOTICE`; unrelated
managed ReviewRouter import notices are identified as outside the migration.
The destination root LICENSE supplies the Apache-2.0 license text. New research
reports follow destination LICENSE-DOCS; imported code is not relicensed as
documentation. No actual license incompatibility was found.
