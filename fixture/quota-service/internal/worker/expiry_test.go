// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

package worker

import (
	"path/filepath"
	"testing"
	"time"

	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/ledger"
)

func TestSweepReArmsEveryExpiredWindow(t *testing.T) {
	store, err := ledger.Open(filepath.Join(t.TempDir(), "state.json"))
	if err != nil {
		t.Fatal(err)
	}
	start := time.Date(2026, 11, 28, 12, 0, 0, 0, time.UTC)
	if _, err := store.Admit("acme", "api", 4, 60, start); err != nil {
		t.Fatal(err)
	}
	sweeper := New(store, func() time.Time { return start.Add(90 * time.Second) })

	live, err := sweeper.Sweep(start.Add(30 * time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if live != 0 {
		t.Fatalf("swept %d live windows, want 0", live)
	}

	swept, err := sweeper.Sweep(start.Add(90 * time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if swept != 1 {
		t.Fatalf("swept = %d, want 1", swept)
	}
	entry, err := store.Snapshot("acme", "api")
	if err != nil {
		t.Fatal(err)
	}
	if !entry.WindowStart.Equal(start.Add(90 * time.Second)) {
		t.Fatalf("window start = %s, want the sweep instant", entry.WindowStart)
	}
	if entry.WindowEnd().Before(start.Add(150 * time.Second)) {
		t.Fatalf("window did not move forward: %s", entry.WindowEnd())
	}
}
