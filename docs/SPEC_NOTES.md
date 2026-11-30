# Specification Notes (MVP Profile 0.2)

Derived directly from `cognizant-ai-labs/agentic-web` (`docs/worldwide_agentic_web_mvp_spec.md` at commit `e4a8727d5c6807233b8976f28494bbdac7bc1c6e`) and `cognizant-ai-lab/nsdeploy` (`nsdeploy/runtime/*`).

## 1. Public Files (Spec §3.3)

### `agent-manifest.json`
Hosted at the site base (or subpath base), public `GET`, CORS enabled (`Access-Control-Allow-Origin: *` for public artifacts).
- **Required fields:**
  - `networks`: array of network entries, each with:
    - `name` (string): stable network name
    - `front_man` (string): name of the public entry-point agent
    - `hocon` (string): relative path or HTTP(S) URL to the resolved JSON network definition
  - `llm_router` (object, optional/recommended for top-site): `{ base_url, mock?, byok_router? }`
  - `peer_policy` (object, optional/recommended): `{ mode: "closed" | "open" | "allowlist", deny_origins?: string[], note?: string }`
  - `allowed_peers` (string[], optional): explicit peer origins/URLs when `peer_policy.mode === "closed"`
- **Optional metadata:** `brand`, `agent_mcp`, `theme`, `linking`, `deployment`, `actions`, `coded_tools`.

### Resolved Network Definition (Spec §2, §2.1, §3.3)
Convention: `<network>.network.json` (or path declared in manifest `hocon`).
- Must be resolved JSON (no local includes, no env substitutions, no server-only file paths).
- **Top-level fields:**
  - `metadata.description` (string): short description of the network
  - `tools` (array of agent/tool objects): internal agent definitions
  - Optional: `llm_config`, `max_steps`, `max_iterations`, `max_execution_seconds`, `max_attempts`, `commondefs` (resolved or declarative).
- **Per-agent fields:**
  - `name` (string, unique within network)
  - `function.description` (string) and `function.parameters` (JSON Schema)
  - `instructions` (string, required when agent uses an LLM)
  - `tools` (array of callable agent names, external peer URLs, or MCP server descriptors `{ url, tools }`)
  - `allow.to_downstream.sly_data` / `allow.to_upstream.sly_data` (string[], explicit private-context allow rules; deny by default).

### `links.json` (Spec §3.3)
- `"version": 1`
- `"networks"`: map of `<local_network_name>` → `{ <symbolic_peer_name>: "<peer_network_url>" }` (or top-level symbolic map when inferred; canonical spec example uses `networks.<local_network>.<alias>: "<url>"`).

## 2. Peer Loading Protocol (Spec §3.2)
1. **Reference:** HTTPS URL (loopback HTTP allowed in local dev) whose final path segment is the requested network name; preceding path is the site base.
2. **Manifest resolution:** Fetch `<base>/agent-manifest.json`, find exact `name` match in `networks`. Fail rather than substitute another network.
3. **Definition fetch:** Resolve `hocon` relative to `<base>`, fetch JSON, validate before any model call.
4. **Local execution:** Peer runs in caller's browser using caller's active router, model policy, and execution limits. Peer manifest `llm_router` cannot override caller's router or receive BYOK keys.
5. **Consent:** Before contacting any third-party origin (manifest fetch, MCP discovery, MCP call), obtain explicit user approval naming origin and purpose. Approvals are scoped to origin and session. Redirects to another origin require fresh consent.

## 3. Runtime Limits & Fail-Closed Behavior (Spec §3.1, §5)
- Parse and validate before any model call (malformed JSON, missing `front_man`, duplicate agent names, missing internal agent references).
- Finite limits on composition depth, agent invocations, remote calls, concurrency, and elapsed time.
- Cycle detection / prevention: `A -> B -> A` recursion must stop with a visible error (while allowing non-cyclic repeated invocations of a leaf agent).
- Site actions: validate arguments against JSON Schema; show destination and arguments before write/irreversible actions; runtime (not model) owns confirmation; timeout after write begins reports `unknown` outcome with no automatic retry.
- Private context (`sly_data`): denied by default across site boundaries; only explicitly named fields forwarded, bound to destination network identity.

## 4. Inference & BYOK (Spec §4)
- Default router optional; Touchstone ships a keyless deterministic engine + mock LLM path so everything works with no API key.
- BYOK profiles stored in origin-scoped `localStorage`, deletable.
- Key sent ONLY in `Authorization` header to user's selected router. Never in URLs, manifests, prompts, traces, analytics, reports, or peer requests.

## 5. Section 6 Interoperability Checks (Spec §6)
1. Publish two-agent network + manifest from ordinary HTTPS hosting.
2. Run in browser with default/mock router and with BYOK.
3. Call an internal agent and at least one MCP tool or registered local site action.
4. After user approval, load an exact named network from a second origin and run locally.
5. Show peer never receives user key and cannot change caller's router.
6. Show private context absent at peer unless explicitly allowed.
7. Stop invalid network, cycle, over-budget request, and denied origin with visible errors.
