# Antigravity prompt — Touchstone (Open Agentic Web Challenge)

Paste this whole file as the first message. Keep `design/`, `SPEC_CONFORMANCE_CHECKLIST.md` and `SUBMISSION_KIT.md` in the workspace.

## 0. Mission
Build **Touchstone**, an open-source *open agentic website* that audits other agentic websites against the open agentic web specification, tests runtimes against hostile fixtures, issues signed and pinnable "Passport" reports, and can itself be called as a peer network by other agentic sites. Everything runs in the browser on static hosting. It must pass Stage One (conformance, pass/fail) first, then score on four equally weighted criteria: Technological Implementation, Design, Potential Impact (including tools shared with the community), Quality of the Idea.

Deadline: submit on Devpost before **Mon 11 Jan 2027, 16:00 UTC (8:00 am Pacific)**. Internal freeze: **4 Jan**. Target submission: **8 Jan**.

## 1. First, read the real spec (do not trust my notes blindly)
My notes below come from a web summary and may be imprecise. Before writing code:
1. `git clone https://github.com/cognizant-ai-labs/agentic-web`. Read `README.md`, `docs/worldwide_agentic_web_mvp_spec.md` (MVP Profile 0.2), the Quickstart, `examples/`, and `skills/agentify-website/SKILL.md` (use that skill if you support skills).
2. The rules say the Project must conform to the spec **as published at the start of the Submission Period (11 Nov 2026, 8:00 pm PT)**. Use `git log` to find the commit at that time, pin to it, and record the hash in `docs/SPEC_PIN.md`. Note any later changes; support them only if they are backwards compatible.
3. Clone and read `https://github.com/cognizant-ai-lab/nsdeploy` (Apache-2.0). Study how its static bundle, browser runtime (`runtime/index.js`, `sandbox-worker.js`), actions, BYOK and themes work.
4. Write `docs/SPEC_NOTES.md`: exact required fields for `agent-manifest.json`, the resolved network JSON, `links.json`, peer loading, limits, consent, BYOK, coded tools, and Section 6 interoperability checks, each with a spec section reference. Mark anything you inferred. Resolve every conflict with my notes in favour of the repo.

What my notes say (verify each):
- Public files: `agent-manifest.json` at the site base (public GET, CORS) listing networks with `name`, `front_man`, `hocon`; top-site router metadata; `peer_policy`; optional brand/MCP/linking/deployment/action/theme/coded-tool metadata. Resolved network definition in JSON at the location the manifest declares (convention `<network>.network.json`). `links.json` with `"version": 1` and a `"networks"` map of symbolic names to peer network URLs. Optional coded-tool bundle: self-contained JS module with optional SRI digest, run only in an isolated Web Worker with CSP and capability limits.
- Peer reference: an HTTPS URL whose final path segment is the network name; the runtime fetches `<dir>/agent-manifest.json`, selects the exact name, fails rather than substitutes, then fetches the definition named by the manifest's `hocon` value.
- Runtime: validate before any model call; stream; tool calls; agent-to-agent delegation; error propagation; bounded history; MCP baseline; user approval before third-party MCP; site actions validate arguments and show destination and arguments before writes; unknown outcome after a write timeout, no automatic retry; finite limits on depth, invocations, remote calls, concurrency and time; consent before contacting third-party origins; the runtime, not the model, owns write confirmation; fail closed; private context denied by default across sites.
- Inference: default router optional; BYOK keys stay in the browser, go only to the selected router, never in URLs, manifests, prompts, traces, analytics or peer requests; a peer cannot replace the top site's router or receive the key; BYOK profiles in origin-scoped localStorage and deletable; strict CSP.
- Section 6 interoperability demonstrations: publish a two-agent network from ordinary HTTPS hosting; run with default router and BYOK; call an internal agent and at least one MCP tool or site action; load an exact named network from a second origin after approval; show the peer never receives the key or changes the router; show private context absent at the peer unless allowed; stop an invalid network, a cycle, an over-budget request and a denied origin with visible errors.

## 2. The product

### 2.1 Networks (published as JSON, not code)
- `touchstone_desk` (front man: `concierge`). Sub-agents: `scout`, `auditor`, `prober`, `notary`. Concierge plans the audit, delegates, and explains results in plain language.
- `touchstone_check` (front man: `verdict`). A tiny callable network for other sites. One tool: `assess_peer(url)`. Returns `{verdict: "pass"|"use_with_care"|"fail", score, reasons[], reportHash, checkedAt}`. Other sites add it to their `links.json` and call it before delegating to a stranger.
- Every agent has a unique name, function description, instructions (LLM-based ones), and typed tool schemas. Declare structured output schemas. Declare limits. Name any private context fields explicitly (default: none).
- **Deterministic first.** All checks are code, so the product works with no model and no key. The LLM only explains findings and answers follow-up questions; it can never change a score, a verdict or a signature. Ship a keyless mock inference path (nsDeploy has `--mock-llm` / `/v1`) as the default so judges can test without credentials.

### 2.2 The engine: `packages/core` (TypeScript, no DOM, runs in browser, Worker and Node)
- `validateManifest`, `validateNetwork`, `validateLinks` against JSON Schemas in `schemas/` (draft them from the spec; mark which rules are MUST/SHOULD with spec section ids).
- Graph analysis: front man exists, unique names, missing agents, cycles, depth and fan-out estimates, unreachable agents, tools with write effects.
- Policy review: HTTPS, CORS actually reachable from a browser, `peer_policy`, MCP restrictions, private-context declarations, write actions that do not describe destination and arguments, missing limits, deployment metadata.
- `scanInstructions`: heuristic scan of peer text (agent instructions, tool descriptions) for hostile patterns (override phrases, requests for keys or hidden context, exfiltration to unknown origins, role-hijack). Always labelled *heuristic*, shown with the exact matched text and location. Treat peer text as untrusted data: never feed it to a model unfenced.
- Scoring: a documented, deterministic formula in `docs/SCORING.md` (weights per rule, caps, "fail" overrides). Every finding has `id`, `severity`, `specRef`, `evidence`, `howToFix`. No hidden or invented numbers.
- Passport: canonical JSON of the report; SHA-256 of the manifest, network and links bytes; Ed25519 signature via WebCrypto with a browser-generated key (export/import, publish public key at `/passport/keys.json`). Doc must say a signature proves the issuer, not safety.
- 100% unit-tested with fixtures. Property tests for the graph analysis.

### 2.3 The site (host page embedding the runtime)
Use the nsDeploy browser runtime as the execution engine (Apache-2.0; keep LICENSE and NOTICE; attribute in README). Embed it with the documented `boot(selector, {originUrl, sandboxWorkerUrl})` pattern in a custom host page that implements the supplied design, rather than the stock theme. If the runtime exposes event streams, build the "agent activity", "origins contacted" and "consent log" panels from real events. Do not fake any panel.
Required public files at the site root (all CORS-enabled): `agent-manifest.json`, `agents/touchstone_desk.network.json`, `agents/touchstone_check.network.json`, `links.json`, `runtime/index.js`, `runtime/sandbox-worker.js`, optional coded-tool bundle with SRI digest.
Network access from tools: decide, after reading the spec, whether Scout/Auditor logic is (a) a registered site action in the host page that the runtime consent-gates, or (b) a coded-tool bundle in the Worker with a host-mediated fetch broker. Whichever you choose, **no third-party fetch may happen without a visible consent prompt naming origin and purpose**, and every fetch appears in the origins log. Write the decision in `docs/ARCHITECTURE.md`.

### 2.4 Screens (see `design/`)
`Main.dc.html` landing; `Console.dc.html` audit console (3 columns: steps, findings, verdict + origins + key status); `Gauntlet.dc.html` runtime gauntlet; `Report.dc.html` Passport certificate with pins, signature, embeddable badge; `Settings.dc.html` BYOK and consent log with the permission modal; `Peer.dc.html` a separate demo site ("Harbor Travel", its own brand, third origin) that calls `touchstone_check` before delegating to a peer and lets the user decide. Port markup, CSS and animations exactly; replace every sample number with real engine output.

### 2.5 The Gauntlet and the open kit (the community contribution)
- `fixtures/` : 9 static networks on a **different origin** (host them separately): `good-two-agents`, `invalid-front-agent`, `duplicate-agents`, `agent-cycle`, `over-budget-chain`, `router-swap-peer`, `key-hunter-peer`, `private-context-peer`, `denied-origin-hop`. Each has `expected.json` describing what a conforming runtime must do.
- Hostile content is inert test data: fictional `.example` domains only, no real endpoints, no working exploit code, clear `TEST FIXTURE` markers.
- Key tests use a **canary key** and a fetch/trace interceptor in the harness: the test fails if the canary appears in any peer request, URL, prompt sent to a peer, trace or report.
- `packages/gauntlet`: runs fixtures against a `RuntimeAdapter` interface (`load(url)`, `run(input)`, `events`). Ship an adapter for the Touchstone runtime and document how to write one for another runtime. CLI: `npx touchstone gauntlet --adapter ./my-adapter.js`.
- Publish as separate, reusable, permissively licensed packages with READMEs: `@touchstone/core` (validator), `@touchstone/schemas`, `@touchstone/fixtures`, `@touchstone/gauntlet`, plus the badge format. These count under Potential Impact, so link them from the submission.
- Be honest: the Gauntlet tests runtime behaviour that is observable in the harness; say what it cannot prove.

## 3. Design (keep it)
Dark graphite console with a brass hallmark accent. Tokens: graphite #121417, panel #1B1F24, panel2 #232930, line #343B44, bone #ECE8DD, mute #A3ABB5 (AA on graphite), brass #C9A24B (fills, borders, large text), verified #3CCB9A, fail #FF7A6B, warn #F2C94C, sky #8DB8FF (focus, links). Passport report is a light certificate (#F6F2E7, ink #17202A) on the dark page. Fonts: Instrument Serif (display), Inter Tight (body), JetBrains Mono (data). 1.5px outlines, small radii, no gradients or glows, no emoji, no stock icon packs. Status is never colour alone: always a text tag.
Motion (transform and opacity only): step rise-in, spinner on the running agent, node pulse, dashed flow, score pop, seal stamp, row stagger, modal pop. Respect `prefers-reduced-motion`.
Responsive: 1440, 768 and 390 widths; stack columns; 44px minimum targets; no horizontal scroll.
A11y: real buttons/links/labels, visible 3px sky focus, AA contrast, live region for audit progress and consent prompts, keyboard-only flow, text alternatives for the network diagram.

## 4. Safety and honesty rules (non-negotiable)
- Touchstone never says a site is "safe". Verdicts say what was checked and when.
- Heuristic checks are labelled heuristic. Show evidence for every finding.
- No scanning of non-conforming or private targets beyond a single consented GET of public files. No crawling, no credentialed requests, no port scanning.
- Keys: only to the user's router. Never in URLs, manifests, prompts, traces, reports, analytics or peer requests. Add a test that scans all outputs for the canary key.
- Fail closed. Over-budget, invalid, unresolvable or denied calls are visible errors, never reported as success.
- Reports are advisory and can be re-run; document the false-positive risk.

## 5. Hosting
Three origins on free static hosting (e.g. GitHub Pages, Cloudflare Pages, Netlify): (1) Touchstone, (2) fixtures, (3) Harbor Travel demo peer. Ensure CORS on all manifests and definitions (`_headers` where needed) and verify with `curl -I`. HTTPS everywhere. Add a CSP (no inline script except hashed). Deploy a minimal conforming site in week 1 and keep it live; never leave the public URL broken.

## 6. Milestones (stay ahead of this)
- **W1 (29 Nov–6 Dec):** spec pin and notes; repo; `core` validators, schemas, 9 fixtures, tests; a minimal two-agent conforming site deployed publicly (Stage One safe).
- **W2 (7–13 Dec):** Scout and Auditor working end to end in the browser with consent; console UI wired to real events.
- **W3 (14–20 Dec):** Prober, scoring doc, Gauntlet harness and adapter, fixtures live on origin 2, consent log and origins panel.
- **W4 (21–27 Dec):** Passport (hashes, signing, badge), `touchstone_check` network, Harbor Travel demo on origin 3, BYOK profiles and mock inference.
- **W5 (28 Dec–3 Jan):** responsive, motion, a11y pass, packages published, README, docs, CI (lint, typecheck, tests, build, Gauntlet in CI, manifest conformance check).
- **W6 (4–10 Jan):** freeze 4 Jan. Screenshots, 2-minute video, Devpost text (`SUBMISSION_KIT.md`). Submit by 8 Jan. Do not add features after the freeze.

## 7. Tests and CI
Vitest for core; Playwright for: audit of a good fixture passes; cycle fixture is reported and blocked; consent prompt appears before any third-party fetch and Deny works; key canary never leaves; Peer demo blocks a failing peer; keyboard-only run; reduced motion. GitHub Actions: lint, typecheck, unit, e2e, build, and a job that validates this site's own manifest and network against `@touchstone/core` and the pinned spec. A failing self-audit fails CI.

## 8. Deliverables
Public repo (Apache-2.0 for the app; permissive for packages) with: README (what it is, quick start, architecture diagram, screenshots, spec-conformance table, honest limits, **AI tools used including this coding assistant**, third-party credits incl. nsDeploy/Neuro SAN attribution, what is new versus existing work), `docs/SPEC_PIN.md`, `docs/SPEC_NOTES.md`, `docs/ARCHITECTURE.md`, `docs/SCORING.md`, `docs/GAUNTLET.md`, `SECURITY.md`, `CONTRIBUTING.md`, `NOTES.md` (deviations from design, open questions). Live URLs for all three origins. `SPEC_CONFORMANCE_CHECKLIST.md` fully ticked with evidence links.

## 9. Acceptance
1. Every item in `SPEC_CONFORMANCE_CHECKLIST.md` passes on the deployed URLs.
2. With no key, an audit of a fixture runs end to end and produces a signed Passport.
3. With a user key, explanations appear and the key never appears anywhere except the router request.
4. The Gauntlet reports 9/9 on the Touchstone runtime from a clean browser profile, and fails correctly when a fixture is altered.
5. Harbor Travel on another origin calls Touchstone, shows the verdict, and does not send trip details to a failing peer.
6. Lighthouse accessibility 95 or higher; keyboard-only and reduced-motion work; 390px has no horizontal scroll.
7. Screens match the design at 1440px.
