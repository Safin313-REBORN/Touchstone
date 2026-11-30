# Touchstone Architecture

Touchstone is an open agentic website built on three static origins and a pure TypeScript deterministic engine (`@touchstone/core`).

## 1. Network Access & Consent Architecture

**Decision:** Scout and Auditor network fetches run through a **host-mediated fetch broker** registered as consent-gated site actions in the Touchstone runtime, rather than direct unmediated `fetch` inside a Worker.

**Why:**
1. Every third-party origin contact (fetching `agent-manifest.json`, `<network>.network.json`, `links.json`, or checking CORS headers) passes through a single `ConsentGate` in the browser runtime.
2. Before any third-party `GET` is dispatched, the UI displays a blocking consent modal naming the exact **origin**, **URL**, **purpose** (e.g., "Fetch manifest and network for audit"), and **what will be sent** ("plain GET request, no cookies, no API key, no data from other sites").
3. Approvals are scoped to `(origin, session)` and recorded in the live **Origins Contacted** and **Consent Log** panels.
4. Redirects to a different origin are detected and require fresh consent.

## 2. Deterministic-First Pipeline

1. **Scout (`scout`)**: Resolves the target URL, requests consent, fetches `agent-manifest.json`, exact-matches the network entry, fetches the resolved `.network.json` and optional `links.json`, and records raw bytes for SHA-256 pinning.
2. **Auditor (`auditor`)**: Runs `@touchstone/core` (`validateManifest`, `validateNetwork`, `validateLinks`, `analyzeGraph`, `reviewPolicy`) deterministically in-browser.
3. **Prober (`prober`)**: Runs `scanInstructions` over all agent instructions and tool descriptions, flagging heuristic override/exfiltration/key-hunter patterns with exact matched text and location.
4. **Notary (`notary`)**: Computes canonical JSON, SHA-256 pins of manifest/network/links bytes, and signs the Passport with the browser's Ed25519 WebCrypto key.
5. **Concierge (`concierge`)**: Plans the audit and, when BYOK or default mock inference is enabled, explains findings in plain language. The LLM can **never** alter a score, verdict, finding, or signature.

## 3. Three Static Origins

1. **Origin 1 — Touchstone (`apps/touchstone`)**: Main Liquid Glass web app, `agent-manifest.json`, `touchstone_desk.network.json`, `touchstone_check.network.json`, `links.json`, `runtime/`, and `passport/keys.json`.
2. **Origin 2 — Gauntlet Fixtures (`apps/fixtures`)**: 9 static test networks (`good-two-agents` + 8 hostile fixtures) with `expected.json` and permissive CORS headers.
3. **Origin 3 — Harbor Travel (`apps/harbor-travel`)**: Independent demo agentic site (warm light palette, non-glass) that links `touchstone_check` in its `links.json` and calls `assess_peer` before delegating to a third-party peer.
