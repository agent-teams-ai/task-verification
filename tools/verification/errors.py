# SPDX-License-Identifier: Apache-2.0

"""Shared error types for the read-only Task Verification engine core."""


class Rejected(ValueError):
    """Raised when input, snapshot, manifest or output validation fails closed."""

    def __init__(self, code, message):
        self.code = str(code)
        self.message = str(message)
        super().__init__(f"{self.code}: {self.message}")


class CitationError(ValueError):
    """Raised when an evidence citation does not resolve inside the snapshot."""

    def __init__(self, code, message):
        self.code = str(code)
        self.message = str(message)
        super().__init__(f"{self.code}: {self.message}")
