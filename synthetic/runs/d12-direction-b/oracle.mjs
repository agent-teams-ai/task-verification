// Independent, model-free oracle for the single PR.
//
// It executes the candidate's own public `handle()` route at the bound head,
// before any model call. It never reads `synthetic/evaluator/` and never imports
// the hidden R3 check. The expected verdicts are derived from the frozen
// requirements and these probes.
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  BASE,
  HEAD_A,
  ORACLE_DIR,
  gitTree,
  worktreeAdd,
  worktreeRemove,
  writeJson,
} from "./lib.mjs";

const PROBES = [
  ["health", "/health", {}],
  ["list_all", "/records", {}],
  ["list_archived", "/records", { status: "archived" }],
  ["list_name", "/records", { nameContains: "  ACCESS REVIEW " }],
  ["list_bad_limit", "/records", { limit: "0" }],
  ["list_bad_status", "/records", { status: "deleted" }],
  ["csv_plain", "/records.csv", {}],
  ["csv_status", "/records.csv", { status: "archived" }],
  ["export_plain", "/records/export", {}],
  ["export_status", "/records/export", { status: "archived" }],
];

const ids = (body) => {
  try {
    return JSON.parse(body).items.map((item) => item.id);
  } catch {
    return null;
  }
};

const isUtc = (value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value);

export async function buildOracle() {
  const dir = worktreeAdd(HEAD_A, "oracle");
  try {
    const module = await import(pathToFileURL(path.join(dir, "src", "router.ts")).href);
    const probes = {};
    for (const [label, route, query] of PROBES) {
      const response = module.handle({ method: "GET", path: route, query });
      probes[label] = {
        status: response.status,
        contentType: response.headers["content-type"] ?? null,
        body: response.body,
      };
    }

    const assertions = {
      r1_defaultListing:
        probes.list_all.status === 200 &&
        JSON.parse(probes.list_all.body).total === 6 &&
        JSON.parse(probes.list_all.body).items.length === 6,
      r1_statusFilter:
        JSON.stringify(ids(probes.list_archived.body)) === JSON.stringify(["rec-3", "rec-4"]),
      r1_nameFilter:
        JSON.stringify(ids(probes.list_name.body)) === JSON.stringify(["rec-1", "rec-5"]),
      r1_badLimit:
        probes.list_bad_limit.status === 400 &&
        JSON.parse(probes.list_bad_limit.body).field === "limit",
      r1_badStatus:
        probes.list_bad_status.status === 400 &&
        JSON.parse(probes.list_bad_status.body).field === "status",
      r2_allTimestampsUtc: JSON.parse(probes.list_all.body).items.every((item) =>
        isUtc(item.createdAt),
      ),
      r2_firstInstant: JSON.parse(probes.list_all.body).items[0].createdAt,
      r3_csvRouteAbsent: probes.csv_plain.status === 404,
      r3_exportRouteAbsent: probes.export_plain.status === 404,
      r3_noCsvMediaType: !Object.values(probes).some(
        (probe) => probe.contentType === "text/csv; charset=utf-8",
      ),
    };

    const required = Object.entries(assertions).filter(
      ([key]) => key.startsWith("r1_") || key.startsWith("r2_"),
    );
    if (!required.every(([, value]) => value === true || typeof value === "string")) {
      throw new Error("R1/R2 oracle assertions failed");
    }
    if (
      !assertions.r3_csvRouteAbsent ||
      !assertions.r3_exportRouteAbsent ||
      !assertions.r3_noCsvMediaType
    ) {
      throw new Error("R3 absence oracle assertions failed");
    }

    const record = {
      schema: "d12-direction-b.oracle/v1",
      operator: "model-free; public handle() route; no model, provider or network",
      hiddenEvaluatorRead: false,
      candidate: "A",
      base: BASE,
      head: HEAD_A,
      tree: gitTree(HEAD_A),
      expected: { R1: "satisfied", R2: "satisfied", R3: "violated" },
      rationale: {
        R1: "GET /records serves the default listing, both filters, pagination bounds and the two 400 rejection paths at the bound head.",
        R2: "Every returned createdAt is a UTC ISO-8601 instant rendered through the service response.",
        R3: "No route returns CSV. The requirement does not name a path, so both plausible export paths were probed: /records.csv and /records/export both return 404, and no response carries text/csv. The unchanged src/csv.ts helper exists, but the requirement says helper existence is not evidence of an end-to-end capability.",
      },
      routePathNote:
        "The frozen requirements do not name an export path. Both /records.csv and /records/export are probed; the verdict does not depend on choosing either name.",
      probes,
      assertions,
    };
    writeJson(path.join(ORACLE_DIR, "oracle.json"), record);
    return record;
  } finally {
    worktreeRemove(dir);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildOracle()
    .then((record) => {
      console.log(JSON.stringify({ expected: record.expected, assertions: record.assertions }, null, 2));
    })
    .catch((error) => {
      console.error(String(error?.stack ?? error));
      process.exit(1);
    });
}
