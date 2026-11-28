// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Package worker runs the background window rollover. Windows are fixed size and
// start at the tenant's first request; a sweep re-arms every window that has
// passed so a tenant can keep using the service without operator action.
package worker

import (
	"time"

	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/ledger"
)

// Sweeper re-arms expired windows.
type Sweeper struct {
	ledger *ledger.Store
	now    func() time.Time
}

// New builds a sweeper over one store.
func New(store *ledger.Store, now func() time.Time) *Sweeper {
	return &Sweeper{ledger: store, now: now}
}

// Sweep re-arms every entry whose window has elapsed and reports how many it
// touched. It is safe to call at startup and from a ticker.
func (s *Sweeper) Sweep(at time.Time) (int, error) {
	swept := 0
	for _, entry := range s.ledger.Entries() {
		if entry.WindowSeconds <= 0 {
			continue
		}
		if at.Before(entry.WindowEnd()) {
			continue
		}
		tenantID, resource := entry.TenantID, entry.Resource
		if err := s.ledger.Update(tenantID, resource, func(current *ledger.Entry) {
			current.WindowStart = at.UTC()
		}); err != nil {
			return swept, err
		}
		swept++
	}
	return swept, nil
}

// Run sweeps on every tick until the channel closes.
func (s *Sweeper) Run(every time.Duration, stop <-chan struct{}) {
	ticker := time.NewTicker(every)
	defer ticker.Stop()
	for {
		select {
		case <-stop:
			return
		case <-ticker.C:
			_, _ = s.Sweep(s.now())
		}
	}
}
