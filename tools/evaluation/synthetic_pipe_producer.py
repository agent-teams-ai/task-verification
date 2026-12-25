# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 alibaba/open-code-review Contributors

"""Fixed local pipe fixture. Does not launch descendants or use the network."""

import sys
from threading import Event, Thread


def emit(stream, size, byte):
    while size:
        count = min(size, 16384)
        stream.write(byte * count)
        stream.flush()
        size -= count


def both(stdout, stderr):
    workers = [Thread(target=emit, args=(sys.stdout.buffer, stdout, b"o")),
               Thread(target=emit, args=(sys.stderr.buffer, stderr, b"e"))]
    for worker in workers:
        worker.start()
    for worker in workers:
        worker.join()


def main(mode):
    if mode == "empty":
        return 0
    if mode == "early_failure":
        return 7
    if mode == "stdout":
        emit(sys.stdout.buffer, 131072, b"o")
    elif mode == "stderr":
        emit(sys.stderr.buffer, 131072, b"e")
    elif mode == "interleaved":
        for _ in range(32):
            emit(sys.stdout.buffer, 1024, b"o")
            emit(sys.stderr.buffer, 1024, b"e")
    elif mode in {"exact", "overflow", "both_overflow"}:
        sizes = {"exact": (524288, 524288), "overflow": (524288, 524289),
                 "both_overflow": (1048576, 1048576)}
        both(*sizes[mode])
    elif mode == "nonzero":
        both(256, 256)
        return 9
    elif mode == "unresponsive":
        Event().wait()
    elif mode == "stall":
        sys.stdin.buffer.read(1)
    elif mode in {"busy", "slow_both"}:
        stop = Event()

        def watch_stop():
            sys.stdin.buffer.read(1)
            stop.set()

        def write_until_stopped(stream, byte):
            delay = 0.02 if mode == "slow_both" else 0
            while not stop.is_set():
                emit(stream, 1024, byte)
                stop.wait(delay)

        Thread(target=watch_stop, daemon=True).start()
        workers = [Thread(target=write_until_stopped, args=(sys.stdout.buffer, b"o")),
                   Thread(target=write_until_stopped, args=(sys.stderr.buffer, b"e"))]
        for worker in workers:
            worker.start()
        for worker in workers:
            worker.join()
    else:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1]))
