# Touchstone — Product Requirements Document (PRD)

## 1. Purpose
Touchstone is an open-source **open agentic website** conforming to Open Agentic Web MVP Profile 0.2 (`cognizant-ai-labs/agentic-web`, pinned at `e4a8727d5c6807233b8976f28494bbdac7bc1c6e`). It enables visitors and peer agent networks to audit any published agentic website, test runtimes against hostile fixtures, and issue SHA-256 pinned, Ed25519-signed Passport reports.

## 2. Target Users
1. **Visitors / End Users**: Inspect any agentic site before delegating personal context or BYOK credentials.
2. **Agentic Site Publishers**: Self-audit manifests, graphs, and policies; embed Passport badges.
3. **Runtime Authors**: Run the 9-fixture Gauntlet (`npx touchstone gauntlet`) in CI to verify fail-closed behavior.
4. **Peer Agent Networks (e.g., Harbor Travel)**: Call `touchstone_check` (`assess_peer`) via `links.json` or `/api/mcp` before forwarding user requests.

## 3. Core Functional & Security Requirements
- **Deterministic First**: All validation, graph cycle/depth analysis, policy review, 18-signature heuristic instruction scanning, and scoring (`0–100`) run deterministically without requiring an API key.
- **Consent Before Third-Party Contact**: Explicit modal naming origin, URL, and purpose; plain `GET` with no cookies or BYOK keys.
- **BYOK Isolation**: Keys stay in origin-scoped `localStorage`, go only to the user's selected router, and are never sent to audited sites, peers, traces, or Passports.
- **Three Static Origins**: Touchstone (`https://touchstone-chi-two.vercel.app`), Gauntlet Fixtures (`https://touchstone-fixtures.vercel.app`), and Harbor Travel (`https://touchstone-harbor-travel.vercel.app`).
- **Backend & MCP Facade**: Rate-limited serverless endpoints (`/api/health`, `/api/knowledge`, `/api/corpus`, `/api/audit`, `/api/verify-passport`, `/api/auth`, `/api/telemetry`, `/api/mcp`) with strict SSRF protection.
- **Trust & Compliance**: Privacy, Terms, Cookies, Refunds, Age Consent (13+/16+), Data Deletion, Dark/Light theme, Site Search, WCAG AA contrast, and 0 console errors.
