// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

package ledger

import (
	"errors"
	"path/filepath"
	"sync"
	"testing"
	"time"
)

func TestAdmitStopsAtLimitAndSurvivesReopen(t *testing.T) {
	path := filepath.Join(t.TempDir(), "state.json")
	now := time.Date(2026, 11, 28, 12, 0, 0, 0, time.UTC)
	store, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 2; i++ {
		if _, err := store.Admit("acme", "api", 2, 60, now); err != nil {
			t.Fatalf("admit %d: %v", i, err)
		}
	}
	entry, err := store.Admit("acme", "api", 2, 60, now)
	if !errors.Is(err, ErrExhausted) {
		t.Fatalf("third admit: err = %v, want ErrExhausted", err)
	}
	if entry.Used != 2 || entry.Remaining() != 0 {
		t.Fatalf("entry = %+v", entry)
	}

	reopened, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	again, err := reopened.Snapshot("acme", "api")
	if err != nil {
		t.Fatal(err)
	}
	if again.Used != 2 || !again.Exhausted {
		t.Fatalf("reopened entry = %+v, want used 2 and exhausted", again)
	}
}

func TestConcurrentAdmitsNeverExceedLimit(t *testing.T) {
	store, err := Open(filepath.Join(t.TempDir(), "state.json"))
	if err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 11, 28, 12, 0, 0, 0, time.UTC)
	const limit = 5
	var wg sync.WaitGroup
	var mu sync.Mutex
	granted := 0
	for i := 0; i < 25; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := store.Admit("acme", "api", limit, 60, now); err == nil {
				mu.Lock()
				granted++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	if granted != limit {
		t.Fatalf("granted = %d, want %d", granted, limit)
	}
}

func TestUpdateRefusesUnknownEntry(t *testing.T) {
	store, err := Open(filepath.Join(t.TempDir(), "state.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Update("nobody", "api", func(*Entry) {}); !errors.Is(err, ErrUnknownEntry) {
		t.Fatalf("err = %v, want ErrUnknownEntry", err)
	}
}
