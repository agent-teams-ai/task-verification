// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Package admission exposes the HTTP admission endpoint. It authenticates the
// caller, applies the tenant's plan policy and asks the ledger for one unit of
// quota; it never keeps counters of its own.
package admission

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/ledger"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/tenant"
)

// Handler serves the admission API.
type Handler struct {
	tenants *tenant.Registry
	store   *ledger.Store
	now     func() time.Time
}

// New wires the handler.
func New(tenants *tenant.Registry, store *ledger.Store, now func() time.Time) *Handler {
	return &Handler{tenants: tenants, store: store, now: now}
}

// AdmitRequest is the body of POST /v1/admit.
type AdmitRequest struct {
	TenantID string `json:"tenant_id"`
	Resource string `json:"resource"`
}

// AdmitResponse is the reply to an admission decision.
type AdmitResponse struct {
	Admitted  bool   `json:"admitted"`
	Reason    string `json:"reason,omitempty"`
	Limit     int    `json:"limit"`
	Remaining int    `json:"remaining"`
	WindowEnd string `json:"window_end,omitempty"`
}

// ServeHTTP routes the admission API.
func (h *Handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	switch r.URL.Path {
	case "/healthz":
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok\n"))
	case "/v1/admit":
		if r.Method != http.MethodPost {
			w.Header().Set("Allow", http.MethodPost)
			writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "method not allowed"})
			return
		}
		h.admit(w, r)
	default:
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
	}
}

func (h *Handler) admit(w http.ResponseWriter, r *http.Request) {
	var body AdmitRequest
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid body"})
		return
	}
	key := bearer(r)
	if key == "" {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "missing api key"})
		return
	}
	caller, err := h.tenants.Authenticate(body.TenantID, key)
	if err != nil {
		// Unknown tenant and wrong key are one answer on purpose: the endpoint
		// must not confirm which tenants exist.
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "unknown tenant or invalid api key"})
		return
	}
	now := h.now()
	if caller.Closed {
		writeJSON(w, http.StatusTooManyRequests, AdmitResponse{Reason: "tenant_closed", Limit: caller.Limit})
		return
	}
	entry, err := h.store.Admit(caller.ID, caller.Resource, caller.Limit, caller.WindowSeconds, now)
	if errors.Is(err, ledger.ErrExhausted) {
		writeJSON(w, http.StatusTooManyRequests, AdmitResponse{
			Reason: "quota_exhausted", Limit: entry.Limit, Remaining: 0,
			WindowEnd: entry.WindowEnd().Format(time.RFC3339),
		})
		return
	}
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "quota state unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, AdmitResponse{
		Admitted: true, Limit: entry.Limit, Remaining: entry.Remaining(),
		WindowEnd: entry.WindowEnd().Format(time.RFC3339),
	})
}

func bearer(r *http.Request) string {
	header := r.Header.Get("Authorization")
	const prefix = "Bearer "
	if !strings.HasPrefix(header, prefix) {
		return ""
	}
	return strings.TrimSpace(strings.TrimPrefix(header, prefix))
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
