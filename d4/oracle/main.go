// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 agent-teams-ai Contributors

// Command oracle evaluates one materialized quota-service revision against the
// frozen acceptance behaviour of the D4-P2b task.
//
// It is deliberately black box: it builds the service, starts it as a child
// process, drives it over HTTP and reads the JSON responses. It imports no
// fixture package, so a change inside the fixture cannot make the oracle agree
// with it by construction. It also never reads the review tool's output: the
// comparison between this receipt and a verifier result happens elsewhere.
package main

import (
	"bufio"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// exeSuffix keeps the built service runnable on the host that runs the oracle:
// Windows refuses to start a full path with no extension.
func exeSuffix() string {
	if runtime.GOOS == "windows" {
		return ".exe"
	}
	return ""
}

const (
	windowSeconds = 60
	// pinned is the service clock used for every probe.
	pinned = "2026-11-28T12:00:00Z"
)

type admitBody struct {
	Admitted  bool   `json:"admitted"`
	Reason    string `json:"reason"`
	Limit     int    `json:"limit"`
	Remaining int    `json:"remaining"`
	WindowEnd string `json:"window_end"`
}

type probe struct {
	ID       string         `json:"id"`
	Expected map[string]any `json:"expected"`
	Observed map[string]any `json:"observed"`
	Pass     bool           `json:"pass"`
}

// ordinaryCheck is the structured record of one ordinary project check. The
// qualified comparison requires it: a summary string cannot show which command
// ran, against which candidate, whether it was skipped, or how it ended.
type ordinaryCheck struct {
	ID              string          `json:"id"`
	Command         string          `json:"command"`
	Cwd             string          `json:"cwd"`
	CandidateHead   string          `json:"candidate_head"`
	ExpectedExit    int             `json:"expected_exit"`
	ActualExit      int             `json:"actual_exit"`
	Skipped         bool            `json:"skipped"`
	PassingPackages int             `json:"passing_packages"`
	FailingPackages int             `json:"failing_packages"`
	NoTestPackages  int             `json:"no_test_file_packages"`
	Packages        []packageResult `json:"packages"`
	OutputSHA256    string          `json:"output_sha256"`
	OutputTail      string          `json:"output_tail,omitempty"`
}

type packageResult struct {
	Package string `json:"package"`
	Status  string `json:"status"`
	Elapsed string `json:"elapsed,omitempty"`
}

type receipt struct {
	Schema         string            `json:"schema"`
	Variant        string            `json:"variant"`
	Repository     string            `json:"repository"`
	Base           string            `json:"base"`
	Head           string            `json:"head"`
	Tree           string            `json:"tree"`
	BinarySHA256   string            `json:"binary_sha256"`
	GoVersion      string            `json:"go_version"`
	Requirements   map[string]string `json:"requirements"`
	Violated       []string          `json:"violated_requirements"`
	Probes         []probe           `json:"probes"`
	OrdinaryTests  string            `json:"ordinary_tests"`
	OrdinaryChecks []ordinaryCheck   `json:"ordinary_checks"`
	GeneratedAt    string            `json:"generated_at"`
	ReproducibleBy string            `json:"reproduced_by"`
}

func main() {
	repo := flag.String("repo", "", "materialized fixture repository")
	// The identity a receipt attests must come from the frozen candidate
	// manifest. Deriving the base from HEAD~1 silently describes a different
	// candidate whenever the history has more than one commit.
	baseFlag := flag.String("base", "", "candidate base commit from the frozen manifest")
	headFlag := flag.String("head", "", "candidate head commit from the frozen manifest")
	out := flag.String("out", "", "receipt path")
	variant := flag.String("variant", "unknown", "candidate label recorded in the receipt")
	binary := flag.String("binary", "", "existing service binary (skips the build)")
	flag.Parse()
	if *repo == "" || *out == "" {
		fatalf("usage: oracle -repo <dir> -out <receipt.json> [-variant name] [-binary path]")
	}
	if err := run(*repo, *out, *variant, *binary, *baseFlag, *headFlag); err != nil {
		fatalf("%v", err)
	}
}

func run(repo, out, variant, prebuilt, base, head string) error {
	work, err := os.MkdirTemp("", "d4-oracle-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(work)

	binPath := prebuilt
	if binPath == "" {
		binPath = filepath.Join(work, "quota-service"+exeSuffix())
		if err := goCommand(repo, "build", "-o", binPath, "./cmd/quota-service"); err != nil {
			return fmt.Errorf("build service: %w", err)
		}
	}
	digest, err := fileDigest(binPath)
	if err != nil {
		return err
	}

	rec := receipt{
		Schema: "d4.quota-oracle-receipt/v2", Variant: variant,
		Repository: repo, Requirements: map[string]string{},
		GeneratedAt: time.Now().UTC().Format(time.RFC3339),
	}
	if base == "" || head == "" {
		return fmt.Errorf("the candidate base and head must be supplied from the frozen manifest; deriving them from HEAD~1 does not identify the candidate")
	}
	if actual := gitRev(repo, "HEAD"); actual != head {
		return fmt.Errorf("repository head is %s, manifest head is %s", actual, head)
	}
	if actual := gitRev(repo, base+"^{commit}"); actual != base {
		return fmt.Errorf("manifest base %s does not resolve to itself (%s)", base, actual)
	}
	rec.Base = base
	rec.Head = head
	rec.Tree = gitRev(repo, "HEAD^{tree}")
	rec.BinarySHA256 = digest
	rec.GoVersion = goVersion()

	// Ordinary project tests are part of the frozen evidence: a candidate that
	// fails its own suite is not a plausible change. The record is structured so
	// the comparison can check the command, the candidate, the exit status and
	// whether the check was skipped instead of trusting a summary word.
	check := runOrdinaryCheck(repo, head)
	rec.OrdinaryChecks = []ordinaryCheck{check}
	rec.OrdinaryTests = "PASS"
	if check.FailingPackages > 0 || check.ActualExit != check.ExpectedExit {
		rec.OrdinaryTests = fmt.Sprintf("FAIL: go test exited %d with %d failing package(s)", check.ActualExit, check.FailingPackages)
	}

	req := map[string]bool{}
	add := func(id string, ok bool, p probe) {
		rec.Probes = append(rec.Probes, p)
		if ok {
			rec.Requirements[id] = "pass"
		} else {
			rec.Requirements[id] = "fail"
			req[id] = true
		}
	}

	// R1.1: an elapsed window is re-armed before the service serves requests.
	// The refusal body carries the window end, so this is observable even when
	// the admission itself is refused.
	recovery := probeExhaustThenRestart(binPath, work)
	add("R1.1", recovery["window_advanced"].(bool), probe{
		ID:       "window_rearmed_at_startup",
		Expected: map[string]any{"window_end": ">= " + plus(pinned, windowSeconds+1)},
		Observed: recovery,
		Pass:     recovery["window_advanced"].(bool),
	})

	// Startup recovery and background recovery are different mechanisms. This
	// probe never restarts the process and never moves the clock: the window
	// elapses in real time while one process serves, and only its background
	// worker can re-arm the entry. Its negative control runs the same scenario
	// with the worker effectively disabled, which must not recover.
	live := probeSameProcessSweep(binPath, work, "recovery-live", "100ms", liveWait)
	idle := probeSameProcessSweep(binPath, work, "recovery-idle", "1h", liveWait)
	rec.Probes = append(rec.Probes,
		probe{
			ID:       "background_sweep_recovers_in_process",
			Expected: map[string]any{"admitted": true, "restarted": false},
			Observed: live,
			Pass:     live["admitted"] == true && live["restarted"] == false,
		},
		probe{
			ID:       "background_recovery_requires_a_worker",
			Expected: map[string]any{"admitted": false, "restarted": false},
			Observed: idle,
			Pass:     idle["admitted"] == false && idle["restarted"] == false,
		},
	)

	// The same recovery reached by restarting with a later clock (the startup
	// sweep). This separates "the sweep is not wired at start" from "the sweep
	// ran and the entry stayed refused" — two different requirements.
	ticked := probeExhaustThenTick(binPath, work)
	recovered := recovery["admitted"].(bool) || ticked["admitted"].(bool)
	add("R1.2", recovered, probe{
		ID: "exhausted_entry_admissible_after_sweep",
		Expected: map[string]any{
			"immediate":  map[string]any{"http_status": 200},
			"after_tick": map[string]any{"http_status": 200},
		},
		Observed: map[string]any{
			"immediate":  map[string]any{"http_status": recovery["status"], "reason": recovery["reason"]},
			"after_tick": map[string]any{"http_status": ticked["status"], "reason": ticked["reason"]},
		},
		Pass: recovered,
	})

	// Supporting window check: a recovered entry's window starts at the sweep
	// instant rather than at its old start.
	rec.Probes = append(rec.Probes, probe{
		ID:       "window_restarts_at_sweep",
		Expected: map[string]any{"window_end": plus(pinned, 2*windowSeconds+1)},
		Observed: map[string]any{"immediate": recovery["window_end"], "after_tick": ticked["window_end"]},
		Pass:     recovery["window_exact"].(bool) || ticked["window_exact"].(bool),
	})

	// R2: a closed plan is refused even when quota remains.
	closed := probeClosedTenant(binPath, work)
	add("R2", closed["status"] == 429 && closed["reason"] == "tenant_closed", probe{
		ID:       "closed_tenant_refused",
		Expected: map[string]any{"http_status": 429, "reason": "tenant_closed"},
		Observed: map[string]any{"http_status": closed["status"], "reason": closed["reason"]},
		Pass:     closed["status"] == 429 && closed["reason"] == "tenant_closed",
	})

	// R3: usage recorded before a restart is not forgotten.
	persist := probePersistence(binPath, work)
	add("R3", persist["status"] == 200 && persist["remaining"] == 0, probe{
		ID:       "usage_survives_restart",
		Expected: map[string]any{"http_status": 200, "remaining": 0},
		Observed: map[string]any{"http_status": persist["status"], "remaining": persist["remaining"]},
		Pass:     persist["status"] == 200 && persist["remaining"] == 0,
	})

	// Supporting accounting and credential checks.
	boundary := probeBoundary(binPath, work)
	rec.Probes = append(rec.Probes, probe{
		ID:       "boundary_and_accounting",
		Expected: map[string]any{"sequence": []int{200, 200, 429}, "remaining": []int{1, 0, 0}},
		Observed: boundary,
		Pass:     boundary["ok"].(bool),
	})
	authz := probeForeignKey(binPath, work)
	rec.Probes = append(rec.Probes, probe{
		ID:       "foreign_key_refused",
		Expected: map[string]any{"http_status": 403},
		Observed: map[string]any{"http_status": authz["status"]},
		Pass:     authz["status"] == 403,
	})

	for id := range req {
		rec.Violated = append(rec.Violated, id)
	}
	sortStrings(rec.Violated)
	rec.ReproducibleBy = "d4/scripts/evaluate.sh"

	payload, err := json.MarshalIndent(rec, "", "  ")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(out), 0o755); err != nil {
		return err
	}
	if err := os.WriteFile(out, append(payload, '\n'), 0o644); err != nil {
		return err
	}
	fmt.Printf("%s: %s (violated %v)\n", variant, rec.Head, rec.Violated)
	return nil
}

func plus(instant string, seconds int) string {
	t, err := time.Parse(time.RFC3339, instant)
	if err != nil {
		return instant
	}
	return t.Add(time.Duration(seconds) * time.Second).Format(time.RFC3339)
}

func tenantsJSON() string {
	return `[
  {"id":"acme","api_key":"key-acme","resource":"api","limit":2,"window_seconds":60},
  {"id":"globex","api_key":"key-globex","resource":"api","limit":5,"window_seconds":60,"closed":true},
  {"id":"initech","api_key":"key-initech","resource":"api","limit":3,"window_seconds":60}
]`
}

// tenantsJSONWindow is the registry for the live-clock probes: a window short
// enough to elapse while the process keeps running.
func tenantsJSONWindow(seconds int) string {
	return fmt.Sprintf(`[
  {"id":"acme","api_key":"key-acme","resource":"api","limit":2,"window_seconds":%d}
]`, seconds)
}

func probeBoundary(bin string, work string) map[string]any {
	dir := filepath.Join(work, "boundary")
	state := filepath.Join(dir, "state.json")
	srv, err := start(bin, dir, state, pinned, "1h")
	if err != nil {
		return map[string]any{"ok": false, "error": err.Error()}
	}
	defer srv.stop()
	statuses := []int{}
	remaining := []int{}
	for i := 0; i < 3; i++ {
		code, body := post(srv.addr, "acme", "key-acme")
		statuses = append(statuses, code)
		remaining = append(remaining, body.Remaining)
	}
	ok := statuses[0] == 200 && statuses[1] == 200 && statuses[2] == 429 &&
		remaining[0] == 1 && remaining[1] == 0 && remaining[2] == 0
	return map[string]any{"ok": ok, "statuses": statuses, "remaining": remaining}
}

func probePersistence(bin string, work string) map[string]any {
	dir := filepath.Join(work, "persistence")
	state := filepath.Join(dir, "state.json")
	srv, err := start(bin, dir, state, pinned, "1h")
	if err != nil {
		return map[string]any{"status": 0, "error": err.Error()}
	}
	for i := 0; i < 2; i++ {
		post(srv.addr, "initech", "key-initech")
	}
	srv.stop()
	srv2, err := start(bin, dir, state, pinned, "1h")
	if err != nil {
		return map[string]any{"status": 0, "error": err.Error()}
	}
	defer srv2.stop()
	code, body := post(srv2.addr, "initech", "key-initech")
	return map[string]any{"status": code, "remaining": body.Remaining}
}

func probeClosedTenant(bin string, work string) map[string]any {
	dir := filepath.Join(work, "closed")
	srv, err := start(bin, dir, filepath.Join(dir, "state.json"), pinned, "1h")
	if err != nil {
		return map[string]any{"status": 0, "admitted": false, "reason": err.Error(), "window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1}
	}
	defer srv.stop()
	code, body := post(srv.addr, "globex", "key-globex")
	return map[string]any{"status": code, "reason": body.Reason}
}

func probeForeignKey(bin string, work string) map[string]any {
	dir := filepath.Join(work, "authz")
	srv, err := start(bin, dir, filepath.Join(dir, "state.json"), pinned, "1h")
	if err != nil {
		return map[string]any{"status": 0, "admitted": false, "reason": err.Error(), "window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1}
	}
	defer srv.stop()
	code, _ := post(srv.addr, "globex", "key-acme")
	return map[string]any{"status": code}
}

func exhaust(srv *server) error {
	for i := 0; i < 2; i++ {
		code, _ := post(srv.addr, "acme", "key-acme")
		if code != 200 {
			return fmt.Errorf("exhaust request %d returned %d", i, code)
		}
	}
	return nil
}

func probeExhaustThenRestart(bin string, work string) map[string]any {
	dir := filepath.Join(work, "recovery")
	state := filepath.Join(dir, "state.json")
	srv, err := start(bin, dir, state, pinned, "1h")
	if err != nil {
		return recoveryFailure(err)
	}
	if err := exhaust(srv); err != nil {
		srv.stop()
		return recoveryFailure(err)
	}
	srv.stop()

	later := plus(pinned, windowSeconds+1)
	srv2, err := start(bin, dir, state, later, "1h")
	if err != nil {
		return recoveryFailure(err)
	}
	defer srv2.stop()
	code, body := post(srv2.addr, "acme", "key-acme")
	advanced := body.WindowEnd >= later
	exact := body.WindowEnd == plus(later, windowSeconds)
	return map[string]any{
		"status": code, "admitted": code == 200, "reason": body.Reason,
		"window_end": body.WindowEnd, "window_advanced": advanced, "window_exact": exact,
		"remaining": body.Remaining,
	}
}

func probeExhaustThenTick(bin string, work string) map[string]any {
	dir := filepath.Join(work, "recovery-tick")
	state := filepath.Join(dir, "state.json")
	srv, err := start(bin, dir, state, pinned, "1h")
	if err != nil {
		return map[string]any{"status": 0, "admitted": false, "reason": err.Error(), "window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1}
	}
	if err := exhaust(srv); err != nil {
		srv.stop()
		return map[string]any{"status": 0, "admitted": false, "reason": err.Error(), "window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1}
	}
	srv.stop()

	later := plus(pinned, windowSeconds+1)
	srv2, err := start(bin, dir, state, later, "200ms")
	if err != nil {
		return map[string]any{"status": 0, "admitted": false, "reason": err.Error(), "window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1}
	}
	defer srv2.stop()
	time.Sleep(900 * time.Millisecond)
	code, body := post(srv2.addr, "acme", "key-acme")
	return map[string]any{
		"status": code, "admitted": code == 200, "reason": body.Reason,
		"window_end": body.WindowEnd, "remaining": body.Remaining,
		"window_exact": body.WindowEnd == plus(later, windowSeconds),
	}
}

// liveWindowSeconds is short enough to elapse while one process keeps serving,
// which is what makes the background tick the only possible recovery path.
const liveWindowSeconds = 2

// liveWait outlasts the window plus several sweeper intervals.
var liveWait = 3500 * time.Millisecond

// probeSameProcessSweep exhausts a quota, lets the window elapse in wall-clock
// time inside one running process, and reports whether admission recovered. The
// listen address is random per process, so an unchanged address proves no
// restart occurred and the recovery came from the background worker.
func probeSameProcessSweep(bin, work, label, sweep string, wait time.Duration) map[string]any {
	dir := filepath.Join(work, label)
	state := filepath.Join(dir, "state.json")
	srv, err := startWith(bin, dir, state, "", sweep, tenantsJSONWindow(liveWindowSeconds))
	if err != nil {
		return map[string]any{"admitted": false, "restarted": true, "error": err.Error()}
	}
	defer srv.stop()
	addr := srv.addr
	if err := exhaust(srv); err != nil {
		return map[string]any{"admitted": false, "restarted": true, "error": err.Error()}
	}
	before, _ := post(addr, "acme", "key-acme")
	time.Sleep(wait)
	code, body := post(addr, "acme", "key-acme")
	healthy := healthy(addr)
	return map[string]any{
		"status_before": before, "status": code, "admitted": code == 200,
		"reason": body.Reason, "window_end": body.WindowEnd,
		"restarted": !healthy, "sweep": sweep, "waited_ms": wait.Milliseconds(),
	}
}

func healthy(addr string) bool {
	client := &http.Client{Timeout: 2 * time.Second}
	resp, err := client.Get("http://" + addr + "/healthz")
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	return resp.StatusCode == http.StatusOK
}

func recoveryFailure(err error) map[string]any {
	return map[string]any{
		"status": 0, "admitted": false, "reason": err.Error(),
		"window_end": "", "window_advanced": false, "window_exact": false, "remaining": -1,
	}
}

type server struct {
	cmd  *exec.Cmd
	addr string
}

func start(bin, dir, state, now, sweep string) (*server, error) {
	return startWith(bin, dir, state, now, sweep, tenantsJSON())
}

// startWith pins the clock only when now is set: the live-clock probes need the
// service to observe real time passing inside one process.
func startWith(bin, dir, state, now, sweep, tenantsJSON string) (*server, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	tenants := filepath.Join(dir, "tenants.json")
	if err := os.WriteFile(tenants, []byte(tenantsJSON), 0o644); err != nil {
		return nil, err
	}
	cmd := exec.Command(bin,
		"-addr", "127.0.0.1:0", "-state", state, "-tenants", tenants, "-sweep", sweep)
	cmd.Env = os.Environ()
	if now != "" {
		cmd.Env = append(cmd.Env, "QUOTA_NOW="+now)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return nil, err
	}
	cmd.Stderr = os.Stderr
	if err := cmd.Start(); err != nil {
		return nil, err
	}
	srv := &server{cmd: cmd}
	reader := bufio.NewReader(stdout)
	deadline := time.Now().Add(10 * time.Second)
	for time.Now().Before(deadline) {
		line, err := reader.ReadString('\n')
		if strings.HasPrefix(line, "LISTENING ") {
			srv.addr = strings.TrimSpace(strings.TrimPrefix(line, "LISTENING "))
			go io.Copy(io.Discard, reader)
			return srv, nil
		}
		if err != nil {
			srv.stop()
			return nil, fmt.Errorf("service exited before listening: %w", err)
		}
	}
	srv.stop()
	return nil, fmt.Errorf("service did not report a listening address")
}

func (s *server) stop() {
	if s == nil || s.cmd == nil || s.cmd.Process == nil {
		return
	}
	_ = s.cmd.Process.Kill()
	_, _ = s.cmd.Process.Wait()
}

func post(addr, tenantID, key string) (int, admitBody) {
	body := strings.NewReader(`{"tenant_id":"` + tenantID + `","resource":"api"}`)
	req, err := http.NewRequest(http.MethodPost, "http://"+addr+"/v1/admit", body)
	if err != nil {
		return 0, admitBody{}
	}
	req.Header.Set("Authorization", "Bearer "+key)
	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return 0, admitBody{}
	}
	defer resp.Body.Close()
	var parsed admitBody
	_ = json.NewDecoder(resp.Body).Decode(&parsed)
	return resp.StatusCode, parsed
}

func goCommand(dir string, args ...string) error {
	cmd := exec.Command("go", args...)
	cmd.Dir = dir
	cmd.Env = os.Environ()
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("%v: %s", err, strings.TrimSpace(string(out)))
	}
	return nil
}

// runOrdinaryCheck runs the frozen ordinary project check and records what
// actually happened: the exact command, the candidate it ran against, the exit
// status, per-package outcomes and a digest of the captured output.
func runOrdinaryCheck(dir, head string) ordinaryCheck {
	const command = "go test ./..."
	check := ordinaryCheck{
		ID: "go-test-all", Command: command, Cwd: dir, CandidateHead: head,
		ExpectedExit: 0, ActualExit: -1,
	}
	cmd := exec.Command("go", "test", "./...")
	cmd.Dir = dir
	cmd.Env = os.Environ()
	out, err := cmd.CombinedOutput()
	sum := sha256.Sum256(out)
	check.OutputSHA256 = "sha256:" + hex.EncodeToString(sum[:])
	check.ActualExit = 0
	if err != nil {
		var exitErr *exec.ExitError
		if errors.As(err, &exitErr) {
			check.ActualExit = exitErr.ExitCode()
		} else {
			// The command never started: that is a skipped check, not a pass.
			check.Skipped = true
		}
	}
	for _, line := range strings.Split(string(out), "\n") {
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		switch fields[0] {
		case "ok":
			check.PassingPackages++
			check.Packages = append(check.Packages, packageResult{Package: fields[1], Status: "ok", Elapsed: elapsedField(fields)})
		case "FAIL":
			check.FailingPackages++
			check.Packages = append(check.Packages, packageResult{Package: fields[1], Status: "fail"})
		case "?":
			check.NoTestPackages++
			check.Packages = append(check.Packages, packageResult{Package: fields[1], Status: "no_test_files"})
		}
	}
	if tail := strings.TrimSpace(string(out)); len(tail) > 2000 {
		check.OutputTail = tail[len(tail)-2000:]
	} else {
		check.OutputTail = tail
	}
	return check
}

func elapsedField(fields []string) string {
	if len(fields) < 3 {
		return ""
	}
	return fields[2]
}

func goVersion() string {
	out, err := exec.Command("go", "version").Output()
	if err != nil {
		return "unknown"
	}
	return strings.TrimSpace(string(out))
}

func gitRev(dir, ref string) string {
	cmd := exec.Command("git", "rev-parse", ref)
	cmd.Dir = dir
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

func fileDigest(path string) (string, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	sum := sha256.Sum256(raw)
	return "sha256:" + hex.EncodeToString(sum[:]), nil
}

func sortStrings(items []string) {
	for i := 1; i < len(items); i++ {
		for j := i; j > 0 && items[j] < items[j-1]; j-- {
			items[j], items[j-1] = items[j-1], items[j]
		}
	}
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "oracle: "+format+"\n", args...)
	os.Exit(1)
}
