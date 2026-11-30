# Touchstone — Open Agentic Web Auditor & Passport

Touchstone is an open-source **open agentic website** that audits other agentic websites against the [Open Agentic Web MVP Specification (Profile 0.2)](https://github.com/cognizant-ai-labs/agentic-web), tests runtimes against 9 hostile and valid static fixtures, and issues SHA-256 pinned, Ed25519-signed **Passport** reports.

## Live Deployments (Three Static Origins + Backend)

- **Origin 1 — Touchstone App, API & MCP**: https://touchstone-chi-two.vercel.app/
- **Origin 2 — Gauntlet Fixtures (9 static networks)**: https://touchstone-fixtures.vercel.app/
- **Origin 3 — Harbor Travel (demo peer calling `touchstone_check`)**: https://touchstone-harbor-travel.vercel.app/

## Quick Start

```bash
pnpm install
pnpm --filter @touchstone/core build
pnpm --filter @touchstone/gauntlet build
pnpm --filter @touchstone/web build
pnpm test
node packages/gauntlet/bin/touchstone.js gauntlet
node packages/gauntlet/bin/touchstone.js audit https://touchstone-chi-two.vercel.app/agents/touchstone_desk
node scripts/validate-self.mjs
```

Serve all three static origins locally:

```bash
node scripts/serve-origins.mjs
# Origin 1 (Touchstone):        http://127.0.0.1:4173
# Origin 2 (Gauntlet Fixtures): http://127.0.0.1:4174
# Origin 3 (Harbor Travel):     http://127.0.0.1:4175
```

## Architecture & Endpoints

- **`@touchstone/core` (`packages/core`)**: Manifest/network/links validators, graph cycle & depth analyzer, policy reviewer, 18-signature heuristic threat corpus, benchmark dataset, deterministic scorer, Ed25519 Passport signer, and canary-key leak detector.
- **`@touchstone/gauntlet` (`packages/gauntlet`)**: `RuntimeAdapter` interface, `TouchstoneRuntimeAdapter`, 9-fixture runner, and `touchstone` CLI (`gauntlet` & `audit`).
- **Frontend (`apps/touchstone/src`)**: Liquid Glass UI (Dark/Light mode, `/audit`, `/gauntlet`, `/passport`, `/open-kit`, `/docs`, `/settings`, `/account`, `/legal`, custom 404, global search `Ctrl+K`, Onboarding tour, IndexedDB RLS store with Backup/Restore).
- **Backend API & MCP (`apps/touchstone/api`)**: Rate-limited `/api/health`, `/api/knowledge`, `/api/corpus`, `/api/audit` (SSRF-guarded), `/api/verify-passport`, `/api/auth` (`scrypt` + `HttpOnly` HMAC cookies + email verification + password reset + delete account), `/api/telemetry`, and `/api/mcp` (JSON-RPC 2.0).

## What Is New vs Pre-Existing

- **Pre-existing / Third-party**:
  - `apps/touchstone/public/runtime/*`: Browser execution runtime from [cognizant-ai-lab/nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy) (Apache-2.0, `LICENSE.txt` preserved). Built on Neuro SAN concepts.
  - `handoff/`: Original design boards (`design/*.dc.html`) and specification prompt package.
- **New**: Everything in `packages/core`, `packages/gauntlet`, `apps/touchstone`, `apps/fixtures`, `apps/harbor-travel`, `schemas/`, `docs/`, and `scripts/`.

## Honest Limits

- Touchstone checks public manifests, resolved network definitions, and heuristic instruction patterns at a single moment. It **never** claims a site is "safe".
- Heuristic instruction scans can produce false positives or miss novel phrasing.
- The Gauntlet tests runtime behavior observable through `RuntimeAdapter` and instrumented fetch/trace hooks.

## AI Tools Disclosure

Built with assistance from Google Antigravity (Gemini) for TypeScript/React implementation, test authoring, and documentation.
