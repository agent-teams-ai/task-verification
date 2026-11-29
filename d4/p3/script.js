// Scripted fake-upstream turns for offline qualification only.
//
// These turns exist to drive the native loops far enough to exercise admission,
// the request cap, the partial stop and output-ceiling forwarding. They are not a
// model, are not given to a model, and say nothing about real-model behaviour: the
// live comparison must let the model choose its own steps.
export function scriptFor(pathKey) {
  if (pathKey === "R") {
    // Requirements: read an authorized source, then keep investigating until the
    // native request budget ends the run as partial. No submit_result is scripted,
    // so the partial-budget stop is the branch under test.
    const turns = [];
    for (let index = 0; index < 8; index += 1) {
      turns.push({
        tool_calls: [
          {
            name: "file_read",
            arguments: { file_path: "pkg/quota/rollover.go", start_line: 1 + index * 10, end_line: 10 + index * 10 },
          },
        ],
        input_tokens: 5_120 + index * 256,
        output_tokens: 96,
      });
    }
    return turns;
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
