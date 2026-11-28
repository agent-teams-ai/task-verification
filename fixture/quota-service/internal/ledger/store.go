// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Package ledger keeps the durable per-tenant usage state. It is the only
// component that decides whether a request fits inside a window, so admission
// never has to reason about counters itself.
package ledger

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"
)

var (
	// ErrExhausted means the tenant has spent the current window's allowance.
	ErrExhausted = errors.New("ledger: quota exhausted")
	// ErrUnknownEntry means there is no state for that tenant and resource.
	ErrUnknownEntry = errors.New("ledger: no quota entry")
)

// Entry is one tenant's usage inside one window.
//
// Exhausted is a persisted flag rather than a comparison computed at read time:
// an entry is marked when a granted request consumes the last unit, and it stays
// marked until the entry is cleared. Callers that reset usage must therefore
// clear the flag as well, or the tenant stays refused while the counters read
// zero.
type Entry struct {
	TenantID      string    `json:"tenant_id"`
	Resource      string    `json:"resource"`
	Limit         int       `json:"limit"`
	Used          int       `json:"used"`
	WindowSeconds int       `json:"window_seconds"`
	WindowStart   time.Time `json:"window_start"`
	Exhausted     bool      `json:"exhausted"`
}

// WindowEnd is when this entry's current window stops counting.
func (e Entry) WindowEnd() time.Time {
	return e.WindowStart.Add(time.Duration(e.WindowSeconds) * time.Second)
}

// Remaining is the allowance left in the window.
func (e Entry) Remaining() int {
	if e.Exhausted {
		return 0
	}
	left := e.Limit - e.Used
	if left < 0 {
		return 0
	}
	return left
}

// Store is a JSON file guarded by a mutex. It is deliberately tiny: one process,
// one file, atomic replace on every write.
type Store struct {
	path    string
	mu      sync.Mutex
	entries map[string]*Entry
}

func key(tenantID, resource string) string { return tenantID + "\x00" + resource }

// Open loads existing state, or starts empty when the file does not exist.
func Open(path string) (*Store, error) {
	s := &Store{path: path, entries: make(map[string]*Entry)}
	raw, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return s, nil
	}
	if err != nil {
		return nil, fmt.Errorf("ledger: read state: %w", err)
	}
	var items []*Entry
	if err := json.Unmarshal(raw, &items); err != nil {
		return nil, fmt.Errorf("ledger: parse state: %w", err)
	}
	for _, item := range items {
		s.entries[key(item.TenantID, item.Resource)] = item
	}
	return s, nil
}

// Entry returns the tenant's state, creating it on first contact so the window
// starts at the caller's first request rather than at process start.
func (s *Store) Entry(tenantID, resource string, limit, windowSeconds int, now time.Time) (Entry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	existing, ok := s.entries[key(tenantID, resource)]
	if !ok {
		existing = &Entry{
			TenantID: tenantID, Resource: resource, Limit: limit,
			WindowSeconds: windowSeconds, WindowStart: now.UTC(),
		}
		s.entries[key(tenantID, resource)] = existing
		if err := s.save(); err != nil {
			return Entry{}, err
		}
	}
	return *existing, nil
}

// Admit grants one unit if the window allows it, and records the usage before
// returning. The check and the increment happen under one lock so two concurrent
// requests cannot both spend the last unit.
func (s *Store) Admit(tenantID, resource string, limit, windowSeconds int, now time.Time) (Entry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	existing, ok := s.entries[key(tenantID, resource)]
	if !ok {
		existing = &Entry{
			TenantID: tenantID, Resource: resource, Limit: limit,
			WindowSeconds: windowSeconds, WindowStart: now.UTC(),
		}
		s.entries[key(tenantID, resource)] = existing
	}
	if existing.Exhausted || existing.Used >= existing.Limit {
		existing.Exhausted = true
		if err := s.save(); err != nil {
			return Entry{}, err
		}
		return *existing, ErrExhausted
	}
	existing.Used++
	if existing.Used >= existing.Limit {
		existing.Exhausted = true
	}
	if err := s.save(); err != nil {
		return Entry{}, err
	}
	return *existing, nil
}

// Snapshot reports the current state without changing it.
func (s *Store) Snapshot(tenantID, resource string) (Entry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	existing, ok := s.entries[key(tenantID, resource)]
	if !ok {
		return Entry{}, ErrUnknownEntry
	}
	return *existing, nil
}

// Entries returns every entry in a stable order.
func (s *Store) Entries() []Entry {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Entry, 0, len(s.entries))
	for _, item := range s.entries {
		out = append(out, *item)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].TenantID != out[j].TenantID {
			return out[i].TenantID < out[j].TenantID
		}
		return out[i].Resource < out[j].Resource
	})
	return out
}

// Update mutates one entry under the store lock and persists the result. It is
// the only supported way for another component to change counters, so the file
// on disk can never disagree with the process view.
func (s *Store) Update(tenantID, resource string, mutate func(*Entry)) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	existing, ok := s.entries[key(tenantID, resource)]
	if !ok {
		return fmt.Errorf("%w: %s/%s", ErrUnknownEntry, tenantID, resource)
	}
	mutate(existing)
	return s.save()
}

func (s *Store) save() error {
	items := make([]*Entry, 0, len(s.entries))
	keys := make([]string, 0, len(s.entries))
	for k := range s.entries {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		items = append(items, s.entries[k])
	}
	payload, err := json.MarshalIndent(items, "", "  ")
	if err != nil {
		return fmt.Errorf("ledger: encode state: %w", err)
	}
	dir := filepath.Dir(s.path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return fmt.Errorf("ledger: create state dir: %w", err)
	}
	tmp, err := os.CreateTemp(dir, ".quota-*.tmp")
	if err != nil {
		return fmt.Errorf("ledger: create temp state: %w", err)
	}
	name := tmp.Name()
	defer os.Remove(name)
	if _, err := tmp.Write(payload); err != nil {
		tmp.Close()
		return fmt.Errorf("ledger: write state: %w", err)
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return fmt.Errorf("ledger: sync state: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("ledger: close state: %w", err)
	}
	if err := os.Rename(name, s.path); err != nil {
		return fmt.Errorf("ledger: publish state: %w", err)
	}
	return nil
}
