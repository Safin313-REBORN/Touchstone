# Touchstone — Open Agentic Web Auditor & Passport

Touchstone is an open-source **open agentic website** that audits other agentic websites against the [Open Agentic Web MVP Specification (Profile 0.2)](https://github.com/cognizant-ai-labs/agentic-web), tests runtimes against 9 hostile and valid static fixtures, and issues SHA-256 pinned, Ed25519-signed **Passport** reports entirely in the browser.

## Quick Start

```bash
pnpm install
pnpm --filter @touchstone/core build
pnpm --filter @touchstone/gauntlet build
pnpm --filter @touchstone/web build
pnpm test
node packages/gauntlet/bin/touchstone.js gauntlet
node scripts/validate-self.mjs
```

To serve all three static origins locally:

```bash
node scripts/serve-origins.mjs
# Origin 1 (Touchstone):        http://127.0.0.1:4173
# Origin 2 (Gauntlet Fixtures): http://127.0.0.1:4174
# Origin 3 (Harbor Travel):     http://127.0.0.1:4175
```

## Architecture & Three Static Origins

- **Origin 1 (`apps/touchstone`)**: Liquid Glass web UI + `agent-manifest.json` (`touchstone_desk`, `touchstone_check`), `links.json`, `passport/keys.json`, and the `nsdeploy` browser runtime at `/runtime/index.js`.
- **Origin 2 (`apps/fixtures`)**: 9 CORS-enabled static test fixtures (`good-two-agents` + 8 hostile fixtures) with `expected.json`.
- **Origin 3 (`apps/harbor-travel`)**: Independent demo site (warm light palette, non-glass) that links `touchstone_check` in `links.json` and checks peers before delegating.

See `docs/SPEC_PIN.md`, `docs/SPEC_NOTES.md`, `docs/ARCHITECTURE.md`, `docs/SCORING.md`, and `docs/GAUNTLET.md`.

## What Is New vs Pre-Existing

- **Pre-existing / Third-party**:
  - `apps/touchstone/public/runtime/*`: Browser execution runtime copied from [cognizant-ai-lab/nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy) (Apache-2.0, `LICENSE.txt` preserved). Built on Neuro SAN concepts.
  - `handoff/`: Original design boards (`design/*.dc.html`) and specification prompt package.
- **New (built for this submission)**:
  - `@touchstone/core` (`packages/core`): TypeScript manifest/network/links validators, graph cycle & depth analyzer, policy reviewer, heuristic instruction prober, deterministic scorer, Ed25519 Passport signer, and canary-key leak detector.
  - `@touchstone/gauntlet` (`packages/gauntlet`): `RuntimeAdapter` interface, `TouchstoneRuntimeAdapter`, 9-fixture runner, and `touchstone gauntlet` CLI.
  - `apps/touchstone`: Liquid Glass UI (`<LiquidBackground />`, floating pill navbar, Audit Console, Gauntlet runner, printable Passport, BYOK Settings & Consent Modal).
  - `apps/fixtures` & `apps/harbor-travel`: Independent CORS-enabled static origins 2 and 3.

## Honest Limits

- Touchstone checks public manifests, resolved network definitions, and heuristic instruction patterns at a single moment. It **never** claims a site is "safe".
- Heuristic instruction scans can produce false positives or miss novel phrasing.
- The Gauntlet tests runtime behavior observable through `RuntimeAdapter` and instrumented fetch/trace hooks.

## AI Tools Disclosure

Built with assistance from Google Antigravity (Gemini) for TypeScript/React implementation, test authoring, and documentation.
