// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Package tenant holds the caller registry: which API key belongs to which
// tenant, and the quota policy the tenant's plan carries.
package tenant

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
)

var (
	// ErrUnknownTenant means the request named a tenant this deployment does not
	// serve.
	ErrUnknownTenant = errors.New("tenant: unknown tenant")
	// ErrInvalidKey means the presented key does not belong to the named tenant.
	ErrInvalidKey = errors.New("tenant: invalid api key")
)

// Tenant is one caller and its plan. Closed marks a plan the operator has
// terminated: authentication still succeeds so the caller receives a policy
// answer instead of a credential error, and the admission layer decides.
type Tenant struct {
	ID            string `json:"id"`
	APIKey        string `json:"api_key"`
	Resource      string `json:"resource"`
	Limit         int    `json:"limit"`
	WindowSeconds int    `json:"window_seconds"`
	Closed        bool   `json:"closed"`
}

// Registry resolves tenants by identity.
type Registry struct {
	byID map[string]Tenant
}

// New builds a registry from an explicit list.
func New(items []Tenant) *Registry {
	r := &Registry{byID: make(map[string]Tenant, len(items))}
	for _, item := range items {
		r.byID[item.ID] = item
	}
	return r
}

// Load reads a tenants file.
func Load(path string) (*Registry, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("tenant: read registry: %w", err)
	}
	var items []Tenant
	if err := json.Unmarshal(raw, &items); err != nil {
		return nil, fmt.Errorf("tenant: parse registry: %w", err)
	}
	return New(items), nil
}

// Get returns one tenant.
func (r *Registry) Get(id string) (Tenant, bool) {
	t, ok := r.byID[id]
	return t, ok
}

// Authenticate binds an API key to the tenant the caller named. A key that
// belongs to a different tenant is refused rather than re-scoped: accepting it
// would let one caller spend another caller's quota.
func (r *Registry) Authenticate(tenantID, apiKey string) (Tenant, error) {
	t, ok := r.byID[tenantID]
	if !ok {
		return Tenant{}, ErrUnknownTenant
	}
	if apiKey == "" || apiKey != t.APIKey {
		return Tenant{}, ErrInvalidKey
	}
	return t, nil
}
