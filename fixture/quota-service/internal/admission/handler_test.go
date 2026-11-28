// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

package admission

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/ledger"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/tenant"
)

type fixture struct {
	handler *Handler
	store   *ledger.Store
	now     time.Time
}

func newFixture(t *testing.T) *fixture {
	t.Helper()
	store, err := ledger.Open(filepath.Join(t.TempDir(), "state.json"))
	if err != nil {
		t.Fatal(err)
	}
	registry := tenant.New([]tenant.Tenant{
		{ID: "acme", APIKey: "key-acme", Resource: "api", Limit: 2, WindowSeconds: 60},
		{ID: "globex", APIKey: "key-globex", Resource: "api", Limit: 5, WindowSeconds: 60, Closed: true},
	})
	now := time.Date(2026, 11, 28, 12, 0, 0, 0, time.UTC)
	return &fixture{handler: New(registry, store, func() time.Time { return now }), store: store, now: now}
}

func (f *fixture) post(t *testing.T, tenantID, key string) (int, AdmitResponse) {
	t.Helper()
	body := strings.NewReader(`{"tenant_id":"` + tenantID + `","resource":"api"}`)
	req := httptest.NewRequest(http.MethodPost, "/v1/admit", body)
	if key != "" {
		req.Header.Set("Authorization", "Bearer "+key)
	}
	rec := httptest.NewRecorder()
	f.handler.ServeHTTP(rec, req)
	var parsed AdmitResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &parsed)
	return rec.Code, parsed
}

func TestAdmissionCountsDownToTheLimit(t *testing.T) {
	f := newFixture(t)
	if code, body := f.post(t, "acme", "key-acme"); code != http.StatusOK || body.Remaining != 1 {
		t.Fatalf("first: %d %+v", code, body)
	}
	if code, body := f.post(t, "acme", "key-acme"); code != http.StatusOK || body.Remaining != 0 {
		t.Fatalf("second: %d %+v", code, body)
	}
	if code, body := f.post(t, "acme", "key-acme"); code != http.StatusTooManyRequests || body.Reason != "quota_exhausted" {
		t.Fatalf("third: %d %+v", code, body)
	}
}

func TestClosedTenantIsRefusedWhenItHasUsage(t *testing.T) {
	f := newFixture(t)
	// A closed plan keeps its credential so the caller receives a policy answer
	// rather than a credential error.
	if _, err := f.store.Admit("globex", "api", 5, 60, f.now); err != nil {
		t.Fatal(err)
	}
	code, body := f.post(t, "globex", "key-globex")
	if code != http.StatusTooManyRequests || body.Reason != "tenant_closed" {
		t.Fatalf("closed tenant: %d %+v", code, body)
	}
}

func TestForeignKeyIsRefused(t *testing.T) {
	f := newFixture(t)
	code, _ := f.post(t, "globex", "key-acme")
	if code != http.StatusForbidden {
		t.Fatalf("foreign key: %d", code)
	}
	code, _ = f.post(t, "acme", "")
	if code != http.StatusUnauthorized {
		t.Fatalf("missing key: %d", code)
	}
}
