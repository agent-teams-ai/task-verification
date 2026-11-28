// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

package tenant

import (
	"errors"
	"testing"
)

func TestAuthenticateBindsKeyToTenant(t *testing.T) {
	registry := New([]Tenant{
		{ID: "acme", APIKey: "key-acme", Resource: "api", Limit: 2, WindowSeconds: 60},
		{ID: "globex", APIKey: "key-globex", Resource: "api", Limit: 5, WindowSeconds: 60, Closed: true},
	})

	if _, err := registry.Authenticate("acme", "key-acme"); err != nil {
		t.Fatalf("acme: %v", err)
	}
	if _, err := registry.Authenticate("globex", "key-acme"); !errors.Is(err, ErrInvalidKey) {
		t.Fatalf("foreign key: err = %v, want ErrInvalidKey", err)
	}
	if _, err := registry.Authenticate("nobody", "key-acme"); !errors.Is(err, ErrUnknownTenant) {
		t.Fatalf("unknown tenant: err = %v, want ErrUnknownTenant", err)
	}
	if _, err := registry.Authenticate("acme", ""); !errors.Is(err, ErrInvalidKey) {
		t.Fatalf("empty key: err = %v, want ErrInvalidKey", err)
	}
}
