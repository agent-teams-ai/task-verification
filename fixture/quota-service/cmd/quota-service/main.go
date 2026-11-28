// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Command quota-service is a small multi-tenant admission service: it accepts
// bearer-authenticated requests, charges them against a persisted per-tenant
// window and rolls windows over in the background.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/admission"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/clock"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/ledger"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/tenant"
	"github.com/agent-teams-ai/task-verification/fixture/quota-service/internal/worker"
)

func main() {
	if err := run(); err != nil {
		log.Fatalf("quota-service: %v", err)
	}
}

func run() error {
	addr := flag.String("addr", envOr("QUOTA_ADDR", "127.0.0.1:8099"), "listen address")
	statePath := flag.String("state", envOr("QUOTA_STATE", "quota-state.json"), "state file")
	tenantsPath := flag.String("tenants", envOr("QUOTA_TENANTS", "tenants.json"), "tenant registry file")
	sweepEvery := flag.Duration("sweep", 30*time.Second, "window sweep interval")
	flag.Parse()

	clk, err := clock.FromEnv()
	if err != nil {
		return err
	}
	if clk.Pinned() {
		log.Printf("clock pinned to %s", clk.Now().Format(time.RFC3339))
	}
	registry, err := tenant.Load(*tenantsPath)
	if err != nil {
		return err
	}
	store, err := ledger.Open(*statePath)
	if err != nil {
		return err
	}

	sweeper := worker.New(store, clk.Now)
	swept, err := sweeper.Sweep(clk.Now())
	if err != nil {
		return fmt.Errorf("initial sweep: %w", err)
	}
	log.Printf("initial sweep re-armed %d window(s)", swept)

	stop := make(chan struct{})
	go sweeper.Run(*sweepEvery, stop)

	listener, err := net.Listen("tcp", *addr)
	if err != nil {
		return err
	}
	server := &http.Server{
		Handler:           admission.New(registry, store, clk.Now),
		ReadHeaderTimeout: 5 * time.Second,
	}
	fmt.Printf("LISTENING %s\n", listener.Addr().String())

	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	go func() {
		<-ctx.Done()
		close(stop)
		shutdownCtx, done := context.WithTimeout(context.Background(), 2*time.Second)
		defer done()
		_ = server.Shutdown(shutdownCtx)
	}()

	if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

func envOr(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}
