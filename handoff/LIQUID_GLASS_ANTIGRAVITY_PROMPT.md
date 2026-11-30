# Antigravity prompt — Touchstone, whole project with liquid-glass UI

Figma reference: https://www.figma.com/design/ruS1tXysJDx7OEM5e8pgk1 (frames "Liquid Glass / State A" and "State B"; prototype loops them with Smart Animate). Use it for layout, colors and the navbar. Where the Figma file and this prompt differ, this prompt wins.

## Role
You are a senior product engineer and motion designer. Build the complete Touchstone project: an open agentic website that audits other agentic sites (Open Agentic Web Challenge, MVP Profile 0.2). First read the real spec repo (cognizant-ai-labs/agentic-web, docs/worldwide_agentic_web_mvp_spec.md) and nsDeploy (cognizant-ai-lab/nsdeploy). If the spec differs from `ANTIGRAVITY_PROMPT.md` in this package, the spec wins. Record the spec commit hash in docs/SPEC_PIN.md.

## Part 1 — Product and backend
Follow `ANTIGRAVITY_PROMPT.md` and `SPEC_CONFORMANCE_CHECKLIST.md` exactly: `agent-manifest.json`, networks `touchstone_desk` and `touchstone_check`, links.json, runtime file, deterministic TypeScript core (validators, graph analysis, documented scoring, SHA-256 pins, Ed25519 Passport), Gauntlet with 9 fixtures on a separate origin, Harbor Travel demo peer on a third origin, BYOK settings, consent before third-party origins, fail-closed limits. Everything must work with no API key.

## Part 2 — Liquid glass design system
Tokens: bg #0B0D10, brass #C9A24B, mint #3CCB9A, sky #5B8CFF, rose #FF7A6B, text #FFFFFF at 100/78/60 %. Fonts: Inter (UI), Fraunces for one display accent only. Radii 20 / 28 / 34. 8-pt spacing.

Animated background (component `<LiquidBackground/>`):
- Four blurred blobs (brass, mint, sky, rose), 380–620 px, `filter: blur(140px)`, opacity .85, on a #0B0D10 base, plus a radial vignette and 3 % noise grain.
- Motion: each blob drifts between the State A and State B positions in Figma over 18–26 s, `ease-in-out`, `alternate infinite`, different durations per blob. Animate `transform: translate3d()` only. Also offer a `<canvas>` or WebGL metaball variant behind a flag, default off.
- Respect `prefers-reduced-motion` (static State A) and pause when the tab is hidden. Cap at 60 fps; fall back to static on low-power devices.

Glass surface (`.glass`):
- `background: linear-gradient(135deg, rgba(255,255,255,.22), rgba(255,255,255,.05))`
- `backdrop-filter: blur(28px) saturate(160%)` with `-webkit-` prefix
- 1.5 px gradient border (white .75 → .08 → .45) via mask or pseudo-element
- inset 0 1px 2px rgba(255,255,255,.35) and outer 0 18px 40px -8px rgba(0,0,0,.25)
- Optional refraction: an SVG `feTurbulence` + `feDisplacementMap` filter on a pseudo-layer of the navbar and cards; Chromium only, with a plain blur fallback elsewhere.
- Fallback when `backdrop-filter` is unsupported: solid rgba(20,24,30,.8). Check text contrast on glass at WCAG AA over all blob positions; add a darker scrim where needed.

Navbar (sticky, floating pill, centered, top 28 px):
- Logo hex + wordmark, links Audit · Gauntlet · Passport · Open kit · Docs, and a white "Check a site" button.
- Active link is a glass chip; sliding highlight follows hover/focus (transform animation). On scroll the bar condenses (smaller padding, stronger blur).
- Mobile (<820 px): hamburger opens a full-width glass sheet; focus trap, Esc closes, 44 px targets.
- Keyboard accessible, visible focus rings, `aria-current`, skip link.

Screens to build with this system: Landing, Console (audit run with agent trace), Gauntlet results, Passport (printable light certificate, same glass tokens only for chrome), Settings (BYOK, consent modal), Harbor Travel (separate branding, warm light palette, not glass). Match the layout of the Figma frames and the existing `design/` boards.

Motion language: 200–280 ms UI transitions, spring on press, staggered 60 ms reveals on scroll (`IntersectionObserver`), glass cards lift 6 px and brighten the border on hover. No parallax that causes motion sickness; no autoplay audio.

## Part 3 — Quality bar
- Lighthouse performance ≥ 90 on mid-range mobile; animate transform/opacity only; no layout shift.
- Responsive 360 → 1920 px; test Chrome, Firefox, Safari.
- Unit tests for the core, Playwright E2E for the Gauntlet and consent flow, canary-key leak test.
- CSP strict; no third-party trackers; fonts self-hosted.
- README states what is new vs pre-existing, credits nsDeploy / Neuro SAN, and discloses any AI-generated assets.
- Do not use third-party trademarks, logos or copyrighted music in the site or the demo video.

## Deliverables
Source repo, three deployable static origins, tests passing in CI, docs/SPEC_PIN.md, screenshots at 1440 px, and a short log of what you verified yourself versus what you assumed.
