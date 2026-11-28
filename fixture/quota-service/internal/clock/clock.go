// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Package clock supplies the service's notion of "now". Production reads the
// wall clock; an operator can pin it for a deterministic replay of a window
// expiry, which is what makes the service testable without waiting.
package clock

import (
	"fmt"
	"os"
	"time"
)

// Clock reports the current time.
type Clock struct {
	fixed time.Time
	pinned bool
}

// FromEnv pins the clock when QUOTA_NOW holds an RFC3339 timestamp.
func FromEnv() (Clock, error) {
	raw := os.Getenv("QUOTA_NOW")
	if raw == "" {
		return Clock{}, nil
	}
	parsed, err := time.Parse(time.RFC3339, raw)
	if err != nil {
		return Clock{}, fmt.Errorf("clock: QUOTA_NOW is not RFC3339: %w", err)
	}
	return Clock{fixed: parsed.UTC(), pinned: true}, nil
}

// Now returns the pinned time or the wall clock.
func (c Clock) Now() time.Time {
	if c.pinned {
		return c.fixed
	}
	return time.Now().UTC()
}

// Pinned reports whether the clock was pinned.
func (c Clock) Pinned() bool { return c.pinned }
