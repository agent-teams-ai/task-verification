# SPDX-License-Identifier: Apache-2.0

import tempfile
import unittest
from pathlib import Path

from citations import CitationValidator
from errors import CitationError
from fixtures import Workspace, line_number, snapshot_entries, write_config, write_manifest
from snapshot import Snapshot, load_config, load_limits, load_manifest


class CitationTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.ws = Workspace(Path(temporary.name).resolve() / "ws")
        limits, _ = load_limits(self.ws.config)
        self.snapshot = Snapshot.validate(self.ws.snapshot, load_manifest(self.ws.manifest), limits)
        self.validator = CitationValidator(self.snapshot)

    def citation(self, **overrides):
        number = line_number(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")
        value = {
            "path": "src/limits.py",
            "line_start": number,
            "line_end": number,
            "evidence_type": "source",
            "description": "Length comparison uses the configured limit.",
            "context": "primary",
        }
        value.update(overrides)
        return value

    def assertCitationError(self, code, citation):
        with self.assertRaises(CitationError) as caught:
            self.validator.validate(citation)
        self.assertEqual(caught.exception.code, code)

    def test_valid_path_and_line_range_citation(self):
        number = line_number(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")
        result = self.validator.validate(self.citation(
            line_start=number, line_end=number + 1, evidence_type="test", context="explanatory",
        ))
        self.assertEqual(result["path"], "src/limits.py")
        self.assertEqual(result["line_start"], number)
        self.assertEqual(result["line_end"], number + 1)
        self.assertEqual(result["evidence_type"], "test")
        self.assertEqual(result["context"], "explanatory")

    def test_valid_symbol_only_and_symbol_with_range(self):
        citation = self.citation(path="src/limits.py", symbol="validate_note")
        citation.pop("line_start")
        citation.pop("line_end")
        result = self.validator.validate(citation)
        self.assertEqual(result["path"], "src/limits.py")
        self.assertEqual((result["line_start"], result["line_end"]), (4, 4))
        self.assertEqual(result["symbol"], "validate_note")
        with_range = self.citation(line_start=4, line_end=5, symbol="validate_note")
        self.assertEqual(self.validator.validate(with_range)["symbol"], "validate_note")

    def test_invalid_citations_are_rejected(self):
        valid = self.citation()
        number = valid["line_start"]
        self.assertCitationError("citation_invalid_path", dict(valid, path="../outside.py"))
        self.assertCitationError("citation_invalid_path", dict(valid, path="https://example.invalid/x"))
        self.assertCitationError("citation_path_not_found", dict(valid, path="src/missing.py"))
        self.assertCitationError("citation_invalid_line_range", dict(valid, line_start=number, line_end=999))
        self.assertCitationError("citation_invalid_line_range", dict(valid, line_start=0, line_end=number))
        self.assertCitationError("citation_invalid_line_range", dict(valid, line_start=number + 1, line_end=number))
        self.assertCitationError("citation_invalid_evidence_type", dict(valid, evidence_type="unsupported"))
        self.assertCitationError("citation_invalid_context", dict(valid, context="other"))
        self.assertCitationError("citation_invalid_description", dict(valid, description=""))
        no_locator = dict(valid)
        no_locator.pop("line_start")
        no_locator.pop("line_end")
        self.assertCitationError("citation_missing_locator", no_locator)
        self.assertCitationError("citation_symbol_not_found", dict(valid, symbol="not_a_symbol"))
        self.assertCitationError("citation_symbol_not_found", dict(valid, line_start=1, line_end=2, symbol="validate_note"))
        self.assertCitationError("citation_invalid_field", dict(valid, extra="not allowed"))
        self.assertCitationError("citation_not_object", ["not", "an", "object"])

    def test_custodian_material_citation_rejected(self):
        with self.assertRaises(CitationError) as caught:
            self.validator.validate(self.citation(path="custodian-ground-truth-mapping.md"))
        self.assertEqual(caught.exception.code, "custodian_material_rejected")

    def test_stale_or_changed_citation_rejected(self):
        citation = self.citation()
        target = self.ws.snapshot / "src" / "limits.py"
        target.write_bytes(target.read_bytes().replace(b"LIMIT = 120", b"LIMIT = 121"))
        self.assertCitationError("citation_stale_or_changed", citation)

    def test_citation_outside_policy_scope_rejected(self):
        config = write_config(self.ws.root / "policy.json", extra={"allowed_paths": ["README.md"]})
        limits, _, policy = load_config(config)
        snapshot = Snapshot.validate(self.ws.snapshot, load_manifest(self.ws.manifest), limits)
        validator = CitationValidator(snapshot, policy)
        with self.assertRaises(CitationError) as caught:
            validator.validate(self.citation())
        self.assertEqual(caught.exception.code, "citation_path_not_allowed")

    def test_non_text_citation_rejected(self):
        binary = self.ws.snapshot / "blob.bin"
        binary.write_bytes(b"\xff\xfe\x00\x01")
        write_manifest(self.ws.manifest, snapshot_entries(self.ws.snapshot))
        limits, _ = load_limits(self.ws.config)
        snapshot = Snapshot.validate(self.ws.snapshot, load_manifest(self.ws.manifest), limits)
        validator = CitationValidator(snapshot)
        with self.assertRaises(CitationError) as caught:
            validator.validate({
                "path": "blob.bin",
                "line_start": 1,
                "line_end": 1,
                "evidence_type": "source",
                "description": "binary",
                "context": "primary",
            })
        self.assertEqual(caught.exception.code, "citation_not_text")


if __name__ == "__main__":
    unittest.main()
