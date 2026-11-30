# Stage One conformance checklist (pass/fail gate)

Stage One decides whether the Project is a conforming open agentic website. If it fails, nothing else is scored. Tick each item with a link to evidence (URL, test, screenshot). Verify field names against the pinned spec in `docs/SPEC_PIN.md`; the lines below come from a summary of the MVP Profile 0.2 and from the challenge page.

## A. Challenge submission requirements (from the page and Official Rules)
- [ ] Public URL of the open agentic website, working in a current browser, free to use, until judging ends (18 Jan 2027)
- [ ] Publicly accessible conforming `.json` file describing an agent network and its capabilities
- [ ] A `runtime` file that can run the agent network in the browser
- [ ] An interface that lets users or agents interact with the agent network
- [ ] Optional interface to configure LLMs and keys (we ship it)
- [ ] The network can interact with the website, optionally with other agentic websites, and/or be called by them
- [ ] Text description of features and functionality
- [ ] Video under 2 minutes, in a browser, entrant explaining (not AI-generated), public on YouTube, no third-party trademarks or copyrighted music
- [ ] One or more screenshots
- [ ] If Otari is used: account email, plus one or two sentences on a real problem faced and how it could improve (write only from real experience)
- [ ] Everything in English
- [ ] Optional: extra tools and services shared with the community (described and linked)

## B. Files (MVP Profile, verify exact names)
- [ ] `agent-manifest.json` at the site base, public GET, CORS enabled
- [ ] Manifest lists each network with `name`, `front_man`, `hocon` (location of the definition)
- [ ] Manifest declares peer policy and router metadata as the spec requires
- [ ] Resolved network definition in JSON at the declared location; no local includes, environment substitutions or server-only paths
- [ ] Network content: name, description, front agent; per agent unique name, function description, instructions, callable agents and tools; JSON Schema inputs; structured output schemas where applicable; private context rules (deny by default, fields named)
- [ ] `links.json` with `"version": 1` and a `"networks"` map (if linking peers)
- [ ] Optional coded-tool bundle is self-contained, SRI digest if supplied, runs only in an isolated Web Worker

## C. Runtime behaviour
- [ ] Validates and parses before any model call (malformed, duplicate, missing agents, bad front agent)
- [ ] Streaming, tool calls, agent-to-agent delegation, error propagation, bounded history
- [ ] MCP as baseline for tools and data; user approval before third-party MCP
- [ ] Site actions validate arguments; show destination and arguments before writes; runtime owns write confirmation
- [ ] Timeout or disconnect after a write begins reports unknown outcome; no automatic retry
- [ ] Finite limits: depth, invocations, remote calls, concurrency, elapsed time
- [ ] Consent before contacting third-party origins, naming the origin and purpose; approvals scoped to origin and session
- [ ] Peer loading: exact name match from the static manifest; fail rather than substitute; every extra hop repeats origin policy and consent
- [ ] Private context not forwarded unless explicitly permitted, bound to a specific network identity
- [ ] Fail closed on invalid, unresolvable, unauthorized or over-budget invocations
- [ ] Visible: router, contacted origins, calls, consent decisions, errors, receipts; no secrets shown

## D. Inference and keys
- [ ] Default inference optional; mock or publisher-funded path works without a user key
- [ ] BYOK: user supplies router base URL, model, credential; key stays in the browser; goes only to the selected router; never in URLs, manifests, prompts, traces, analytics or peer requests
- [ ] A peer cannot replace the top site's router or receive the key
- [ ] Profiles in origin-scoped storage and deletable; strict CSP

## E. Section 6 interoperability demonstrations (record each as an automated test and a screenshot)
- [ ] Two-agent network published from ordinary HTTPS hosting
- [ ] Runs with the default router and with BYOK
- [ ] Calls an internal agent and at least one MCP tool or registered site action
- [ ] Loads an exact named network from a second origin after approval
- [ ] Peer never receives the user key and cannot change the router
- [ ] Private context absent at the peer unless explicitly allowed
- [ ] Stops an invalid network, a cycle, an over-budget request and a denied origin with visible errors

## F. Touchstone-specific
- [ ] Own manifest and networks validate against `@touchstone/core` in CI
- [ ] `touchstone_check` callable from a different origin (Harbor Travel) via `links.json`
- [ ] Gauntlet 9 of 9 from a clean profile; fails correctly on a tampered fixture
- [ ] Canary key test passes across URLs, requests, prompts, traces, reports

## G. Rules hygiene
- [ ] Spec version used equals the version at the start of the Submission Period (11 Nov 2026, 8:00 pm PT); hash recorded
- [ ] All code original or open-source with licenses respected; nsDeploy/Neuro SAN credited; Apache-2.0 NOTICE kept
- [ ] README explains what is new versus pre-existing work (if any code predates 11 Nov, explain significant update)
- [ ] No financial or preferential support from the sponsor or administrator used to develop the project
- [ ] Entrant is of the age of majority where they live; not in a prohibited country; not an employee or relative of a Promotion Entity or judge
- [ ] Submission made by one authorised Representative if a team
- [ ] Submitted before 11 Jan 2027, 16:00 UTC. Edits are locked after the deadline.
