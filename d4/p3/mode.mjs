// Mode, dispatch-target and credential resolution for the D4-P3 launcher.
//
// This module exists so the two execution modes can be tested without spawning a
// process: offline qualification forwards to the local fake upstream, live research
// forwards to the real provider through the same bounded proxy. The launcher is not
// allowed to guess: every inconsistent combination is a hard error here, before a
// child starts, and the resolved values are what the launcher records and uses.
//
// Provider credentials exist in exactly one place: the live proxy's environment.
// They are never handed to the native OCR children (which receive a loopback
// capability token instead) and never to the fake upstream, which needs no auth.

export const PROVIDER_CREDENTIAL_VARS = [
  "OPENROUTER_API_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GEMINI_API_KEY",
  "OCR_LLM_EXTRA_HEADERS",
];

export class ModeError extends Error {
  constructor(code, detail = {}) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

function isLoopbackHost(hostname) {
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "[::1]" || hostname === "::1";
}

function parseOrigin(raw, field) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ModeError("invalid_endpoint", { field, value: raw });
  }
  return url;
}

/**
 * Resolves one mode and its single outbound target.
 *
 * offline: local fake upstream only, no credential, no routable endpoint.
 * live:    the manifest's provider base URL, https, never loopback, with a
 *          credential that must already be present in the environment.
 */
export function resolveMode({ live, authorizeLive, env = process.env, manifest }) {
  const providerBase = manifest?.model?.live_base_url;
  const mode = live ? "live" : "offline";
  if (!live && authorizeLive) {
    throw new ModeError("mode_conflict", { detail: "--authorize-live selects live execution; it cannot qualify an offline run" });
  }
  if (!live) {
    return {
      mode,
      upstream: null, // the launcher substitutes the fake upstream's origin
      useFake: true,
      allowInsecureUpstream: true,
      credential: { source: "none", present: false },
      dispatch: { kind: "fake", host: "127.0.0.1", loopback: true },
    };
  }
  if (!authorizeLive) {
    throw new ModeError("live_not_authorized", { detail: "live execution needs --authorize-live" });
  }
  if (!providerBase) {
    throw new ModeError("live_endpoint_missing", { detail: "manifest.model.live_base_url is not declared" });
  }
  const url = parseOrigin(providerBase, "manifest.model.live_base_url");
  if (url.protocol !== "https:") {
    throw new ModeError("live_endpoint_not_https", { value: providerBase });
  }
  if (isLoopbackHost(url.hostname)) {
    throw new ModeError("live_endpoint_is_loopback", { value: providerBase, detail: "a live run must not be dispatched to a local process" });
  }
  const key = env.OPENROUTER_API_KEY;
  if (typeof key !== "string" || key.trim() === "") {
    throw new ModeError("live_credential_missing", { detail: "OPENROUTER_API_KEY is not set in the launcher environment" });
  }
  return {
    mode,
    upstream: providerBase.replace(/\/+$/, ""),
    useFake: false,
    allowInsecureUpstream: false,
    credential: { source: "env:OPENROUTER_API_KEY", present: true },
    dispatch: { kind: "provider", host: url.hostname, loopback: false },
  };
}

/**
 * The environment the bounded proxy receives. Offline it holds a placeholder, never
 * an inherited credential; live it holds the one credential and nothing else from
 * the provider set. Everything else is passed through because Node still needs it.
 */
export function proxyEnvironment({ mode, env = process.env, home }) {
  const out = { ...env };
  for (const name of PROVIDER_CREDENTIAL_VARS) delete out[name];
  out.HOME = home;
  if (mode === "live") {
    out.OPENROUTER_API_KEY = env.OPENROUTER_API_KEY;
  } else {
    // The proxy's provider client requires a non-empty key string. This value is not
    // a credential: no live route is configured, and the upstream is loopback.
    out.OPENROUTER_API_KEY = "offline-fake-upstream";
  }
  return out;
}

/** Asserts the final proxy arguments agree with the resolved mode. */
export function assertProxyTarget({ resolved, upstream }) {
  const url = parseOrigin(upstream, "--upstream");
  if (resolved.mode === "offline") {
    if (!isLoopbackHost(url.hostname)) {
      throw new ModeError("offline_upstream_not_loopback", { upstream });
    }
    return;
  }
  if (isLoopbackHost(url.hostname) || url.protocol !== "https:") {
    throw new ModeError("live_upstream_not_provider", { upstream });
  }
  if (resolved.dispatch.kind !== "provider" || resolved.dispatch.loopback !== false) {
    throw new ModeError("live_dispatch_inconsistent", { dispatch: resolved.dispatch });
  }
}

/**
 * The native context ordinary Review receives. `ocr review` has no task flag; the
 * supported seam is a system-rule document whose rule text reaches the review
 * prompt for every path. It carries the owner's words and accepted contracts, not
 * a requirements schema, so ordinary review stays ordinary review.
 */
export function reviewRuleDocument({ ownerText, contracts = [] }) {
  const lines = [
    "Owner task (verbatim):",
    ownerText.trim(),
    "",
    "Accepted base contracts that must keep holding:",
  ];
  if (contracts.length === 0) lines.push("  (none declared)");
  for (const contract of contracts) {
    lines.push(`  [${contract.requirement_id}] ${contract.provenance}`);
  }
  lines.push("", "Review this change against the task and contracts above, in the repository's normal review format.");
  return {
    rules: [{ path: "**", rule: lines.join("\n"), merge_system_rule: true }],
  };
}
