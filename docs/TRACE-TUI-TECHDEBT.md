# Trace / flow TUI — tech debt and improvement plan

This document captures follow-up work after fixing trace context placeholders (`-----/max`), stale installs, and duplicate trace headers. The fixes shipped with bootstrap rendering and a single `onUpdate` stream from `runFlow`; several areas remain brittle or duplicated.

## Goals

| Priority | Goal | Success signal |
|----------|------|----------------|
| P0 | No duplicate flow/trace widgets in pi | One `● trace` line per tool call; in-place updates only |
| P0 | Accurate context on first paint | `Nk/max` from fork + activation, never placeholder dashes |
| P1 | One code path for live tool UI | Trace, flow, batch share the same progress + render contract |
| P2 | CI catches regressions without `sync:pi` | Tests fail if dist or pi install would show legacy UI |
| P2 | Dev loop &lt; 30s | `npm run verify:pi` or watch replaces manual rebuild + restart |

---

## Root causes we patched (do not reintroduce)

1. **Stale `~/.pi/agent/npm/node_modules/pi-agent-flow`** — local `npm run build` did not update what `pi` loads. Mitigation: `scripts/sync-local-pi.sh` + `verify:pi`.
2. **Early trace `onUpdate` before `runFlow`** — host treated each partial as a new dashboard (first line `[n/a]`, second with TPS/cmd). Mitigation: bootstrap ghost only; `runFlow` owns partials.
3. **`formatContextLabel(0, max)` → `-----/max`** — removed; use `0/max` and `resolveDisplayContextTokens`.
4. **Missing `totalTokens` in slim snapshot** — `parseSharedContext` now derives from message usage.

---

## Tech debt items

### 1. Host partial-render contract (P0)

**Problem:** In-place updates depend on `args.state.__rootContainer` and stable `__widgetId`. Our unit tests call `renderFlowResult` directly; pi-coding-agent may pass `state` inconsistently across partial vs final renders.

**Plan:**

- Add a thin **host adapter test** (or contract doc) listing required behavior: same `state` object for `renderCall` → all `onUpdate` → final `renderResult`; one container per `toolCallId`.
- If pi does not guarantee this, open upstream fix or pass `state` through every `onUpdate` payload from the extension.
- Optional: spike in pi-coding-agent repo — grep `renderResult` / `onUpdate` for tool widgets.

**Effort:** 1–2 days (depends on upstream access).

---

### 2. `FlowRenderBootstrap` side channel (P1)

**Problem:** `setFlowRenderBootstrap(toolCallId, …)` is a global map used only so `renderResult` can paint before `runFlow` emits. Flow and trace both set/clear it in `try/finally`.

**Plan:**

- Fold bootstrap fields into **executor progress state** or a single `FlowLiveState` keyed by `toolCallId` (model, maxCtx, sharedContext, contextTokens).
- `renderFlowResult` reads live state first, then `details`, then bootstrap (deprecate map).
- Export `getFlowLiveState` for tests instead of reaching into bootstrap.

**Effort:** ~1 day refactor + test updates.

---

### 3. Duplicated context seed math (P1)

**Problem:** `estimateForkContextSeed`, `resolveDisplayContextTokens`, prompt-length/4 in `runner.ts`, and `parseSharedContext` overlap.

**Plan:**

- Single module: `src/tui/context-display.ts` with:
  - `computeInitialContextTokens(sharedContext, intent, prompt?)`
  - `mergeStreamingContext(usage, ctxEst, sharedContext)`
- Runner and trace only call these; tests target one file.

**Effort:** ~0.5 day.

---

### 4. Two live-update pipelines (P1)

**Problem:** `flow` uses `executeFlows` → executor `emitProgress`; `trace` calls `runFlow` directly with wrapped `onUpdate`. Behavior drift (TPS, context, `_toolCallId`) already caused bugs.

**Plan:**

- Route trace through a **minimal executor wrapper** that sets bootstrap and delegates to `runFlow`, or extract `runFlowLive(opts)` shared by executor and trace.
- Ensure `_toolCallId` is attached in one place (runner `emitUpdate` or wrapper), not only in trace’s `onUpdate` wrapper.

**Effort:** 1 day.

---

### 5. Ghost dashboard vs partial `details` (P2)

**Problem:** `renderFlowResult` has a “zero state” ghost branch (`!details || results.length === 0`) plus full `renderSingleFlowResult` when `details` exist. Two visual code paths for the same tool call.

**Plan:**

- Always emit minimal `details` from `runFlow`’s first `emitUpdate` (already does) and **remove ghost branch** once bootstrap/live state covers pre-spawn gap.
- Or: ghost only when `execute` has not started `runFlow` (explicit `phase: "boot"` in live state).

**Effort:** ~0.5 day after (2) and (4).

---

### 6. Scramble manager: parallel `updateTps` / `updateCtx` (P2)

**Problem:** Context and TPS headers use separate update paths; first-call glitches were patched ad hoc.

**Plan:**

- One `updateHeaderMetrics(toolCallId, { ctx, tps })` per tick from `runScrambleTimer`.
- Document animation skip rules in `scramble/manager.ts` header comment.

**Effort:** ~0.5 day.

---

### 7. Dev install / CI guardrails (P2)

**Problem:** `sync-local-pi.sh` is manual; easy to test against stale dist.

**Plan:**

- CI job: `npm run build && rg '-----/' dist` must fail (already in sync script).
- Document in README: **local pi extension dev** = `npm run verify:pi` after changes.
- Optional: `postbuild` hook that warns if `PI_AGENT_FLOW_DEV=1` and sync not run (opt-in).

**Effort:** hours.

---

### 8. Test pyramid gap (P1)

**Problem:** `test:trace-ui` is a subset; full suite is 1300+ tests; no automated pi session smoke.

**Plan:**

- Keep `tests/trace-first-invoke.test.ts` + `render-context-pipeline.test.ts` in CI on every PR.
- Add **render state machine test**: two consecutive `renderFlowResult` calls with same `args.state` → same `__rootContainer`, one header line in `extractHeader`.
- Longer term: `docs/autonomous-pi-testing.md` — one scripted `pi` invocation in CI (if feasible in headless env).

**Effort:** 0.5–1 day for state machine test; pi smoke TBD.

---

### 9. `setLiveText("collapsed", …)` (P3)

**Problem:** Trace sets both `toolCallId` and `"collapsed"` live text; unclear if pi shows two surfaces.

**Plan:**

- Audit pi usage of collapsed live text; remove duplicate key if unused for trace.

**Effort:** hours.

---

## Suggested implementation order

```mermaid
flowchart LR
  A[8: CI + state machine test] --> B[3: context-display module]
  B --> C[4: unify live-update pipeline]
  C --> D[2: replace bootstrap map]
  D --> E[5: remove ghost branch]
  F[1: host contract] --> E
```

1. **Quick wins (this sprint):** (8) state machine test, (7) CI `-----/` guard, README dev note.
2. **Next:** (3) context-display, (4) trace/executor unification.
3. **Then:** (2) live state, (5) ghost removal, (1) host contract with pi team.
4. **Backlog:** (6) scramble unify, (9) collapsed live text.

---

## Tracking

| ID | Item | Owner | Status |
|----|------|-------|--------|
| TD-1 | Host partial `state` contract | — | Open |
| TD-2 | Replace bootstrap map | — | Open |
| TD-3 | `context-display.ts` | — | Open |
| TD-4 | Trace via shared live runner | — | Open |
| TD-5 | Collapse ghost/partial render paths | — | Open |
| TD-6 | Scramble header unify | — | Open |
| TD-7 | CI dist guard + README | — | Partial (`verify:pi`, sync script) |
| TD-8 | Render state machine test | — | Open |
| TD-9 | Audit collapsed live text | — | Open |

---

## References

- `src/tools/trace.ts` — trace execute; no pre-dispatch `onUpdate`
- `src/tui/flow-render-bootstrap.ts` — ghost paint metadata
- `src/flow/runner.ts` — `emitUpdate` before child spawn
- `scripts/sync-local-pi.sh` — local pi install sync
- `npm run verify:pi` — build + trace UI tests + sync
