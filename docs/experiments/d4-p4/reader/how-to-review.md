# How to review the six packets

Six short reports, two for each of three candidate changes. The question is not whether the
writing is good; it is what you would do with the change if this report were what you had.

## Order

Read them in file-name order — `packets/01-…` through `packets/06-…`. Each candidate's two
reports are adjacent, so you see the same change twice with different material. The order
was fixed in advance and is not a hint: for one candidate the review comes first.

## One packet at a time

For each packet:

1. Read the packet only. Do not open the raw output in `appendix/` yet, and do not open the
   repository; the point is what the report alone lets you decide.
2. Fill that packet's block in `../reader/response-template.md` before moving on. Answers
   written after reading all six are worth much less.
3. If you want to time yourself, note the start and end of each packet in your field 5. If
   you would rather not, write `not measured` — a guessed number is worse than none.

## What the packets do and do not contain

- Each packet is generated from a frozen report produced by a tool run over one candidate
  change. Nothing was added or corrected by hand.
- Requirement ids (`R1`, `R1.1`, …), statuses, file and line citations are the report's own.
  A status vocabulary appears at the top of the investigation packets.
- A review packet lists comments and does not state a requirement-level status; that is the
  report type, not an omission in the packet.
- One review comment's stored text carried an appended block of unrelated characters. The
  packet shows the review content, says so, and the untouched raw file is in the appendix.

## Answering

- Choose the action you would actually take, not the most defensible-sounding one.
- "Unable to decide" and "Defer" are legitimate outcomes; they are results, not failures.
- Reasons can be one sentence. Naming the thing that decided it (a clause, a file, a
  behaviour) is more useful than a verdict word.

When all six are filled, send the file back. It is hashed before anything is scored, and
only then is it compared with the known intent of each candidate.
