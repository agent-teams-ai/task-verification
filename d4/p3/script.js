// Scripted fake-upstream turns for offline qualification only.
//
// These turns exist to drive the native loops through the branches under test:
// an authorized unchanged-file read, a cross-file search, a refused read outside the
// authorization, and a valid final submission inside the request cap. They are not a
// model, are never given to a model, and say nothing about real-model behaviour or
// quality: the live comparison must let the model choose its own steps.
export function scriptFor(pathKey) {
  if (pathKey === "R") {
    const call = (name, args) => ({ tool_calls: [{ name, arguments: args }] });
    return [
      // The changed file itself.
      { ...call("file_read", { file_path: "internal/worker/expiry.go" }), input_tokens: 5_120, output_tokens: 96 },
      // Cross-file discovery: the window type is used outside the changed worker.
      { ...call("code_search", { search_text: "Window" }), input_tokens: 5_888, output_tokens: 96 },
      // The decisive unchanged source for the cross-component case (S3).
      { ...call("file_read", { file_path: "internal/admission/handler.go" }), input_tokens: 6_656, output_tokens: 96 },
      // Persistence side of the restart contract.
      { ...call("file_read", { file_path: "internal/ledger/store.go" }), input_tokens: 7_424, output_tokens: 96 },
      // A read outside the authorized inventory must be refused, not satisfied.
      { ...call("file_read", { file_path: "d4/oracle/truth.json" }), input_tokens: 8_192, output_tokens: 96 },
      // Same file at the base revision, to keep old/new evidence distinguishable.
      { ...call("file_read_diff", { path_array: ["internal/worker/expiry.go"] }), input_tokens: 8_960, output_tokens: 96 },
      {
        ...call("submit_result", {
          summary:
            "Read the changed worker, the admission path and the ledger store. The rollover contract is implemented in the worker; the admission path answers whether a closed plan can still be served, and the store answers whether usage survives a restart.",
          // R5 is mandatory but explicitly ambiguous, which is the honest case for an
          // insufficiency declaration. Optional R4 cannot be declared insufficient.
          insufficient: [
            { requirement_id: "R5", reason: "no authorized source states what makes a sweep cheap" },
          ],
        }),
        input_tokens: 9_728,
        output_tokens: 192,
      },
    ];
  }
  // Ordinary review: one completed file task. The review loop ends on task_done.
  return [
    {
      text: "Reviewed the diff; no blocking defect found in this file.",
      tool_calls: [{ name: "task_done", arguments: {} }],
      input_tokens: 6_144,
      output_tokens: 128,
    },
  ];
}
