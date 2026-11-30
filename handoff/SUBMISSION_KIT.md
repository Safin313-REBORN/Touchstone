# Submission kit — Touchstone

Fill every [BRACKET] with real values from the finished project. Do not submit claims you have not tested.

## 1. How Touchstone maps to the judging criteria (equal weights)
| Criterion | What the judges look for | What Touchstone shows |
|---|---|---|
| Technological Implementation | Well built; effective use of the open agentic web spec | Pure-JSON networks, spec-pinned validators, runtime consent gates, Worker-isolated tools, signed reports, CI that audits itself, nine automated hostile fixtures |
| Design | A complete, coherent product, not a proof of concept | Six designed screens, motion, accessibility, responsive, a separate branded demo site |
| Potential Impact | Real problem, real audience, tools shared with the community | Agent builders need to vet peers; the validator, schemas, fixtures, Gauntlet and badge are published as reusable packages |
| Quality of the Idea | Creative, non-obvious use; understands the problem space | An agentic site that audits agentic sites, and that other agents can call before trusting a stranger |

## 2. Devpost text (draft)
**Title:** Touchstone: trust checks for the open agentic web

**Tagline:** Before your agent trusts another agent, check it.

**Inspiration / problem.** The open agentic web lets any site publish an agent network that other sites can call. That is powerful, but a peer's definition is untrusted input to the caller's model, and it is hard to tell whether a network is valid, loops forever, asks for private context, or tries to hand your key to someone else. Builders and users have no simple way to check.

**What it does.**
- *Audit:* paste a site URL; after your consent, Touchstone's agents fetch the public files, validate them against the spec, and scan instructions for hostile text. Every finding has evidence and a fix.
- *Gauntlet:* nine fixture networks (one good, eight hostile) test whether a runtime fails closed on invalid networks, cycles, over-budget chains, router swaps, key theft, private-context requests and denied origins.
- *Passport:* a signed report with content hashes so callers can notice when a site changes after it was checked, plus an embeddable badge.
- *Callable:* other agentic sites add Touchstone to `links.json` and ask it about a peer before delegating. [Harbor Travel demo]

**How we built it.** Agent networks are published as JSON; the runtime executes them in the browser on static hosting. A deterministic TypeScript engine does every check, so the site works with no key; an optional model, configured by the user, only explains results and never changes a score. [Describe the actual stack, hosting, and the three origins.]

**Open source we shared.** [`@touchstone/core`, `@touchstone/schemas`, `@touchstone/fixtures`, `@touchstone/gauntlet`, badge format: links.]

**Built on.** [List every library, the spec repo, nsDeploy/Neuro SAN, router used, AI coding assistant used.]

**Challenges.** [Real ones: CORS on third-party manifests, consent UX, deciding what a heuristic can and cannot claim, etc.]

**What we learned.** [Real lessons.]

**What's next.** [Spec updates, more fixtures, community registry of reports.]

**Honest limits.** A report describes what was checked at one moment. Touchstone does not prove a site is safe. Heuristic scans can produce false positives and false negatives.

**Pre-existing work.** [State what, if anything, existed before 11 Nov 2026 and what was significantly updated.]

**Try it:** [site URL] · [fixtures origin] · [Harbor Travel URL] · [repo URL]

## 3. Video script (hard limit: under 2:00, you speak, real voice, browser footage)
Record your own voice. No AI voice. No music unless you own it or it is licensed. Avoid showing third-party logos or trademarked branding.
- 0:00–0:12 You on camera or voice: "I'm [name]. Agents on the open web can call each other, but how do you know a peer is safe to call? Touchstone checks."
- 0:12–0:40 Console: paste a URL, show the consent prompt, approve, watch Scout and Auditor run, show a failing finding (cycle) with evidence.
- 0:40–1:00 Passport: score, pinned hashes, signature, badge. Say it is not a guarantee.
- 1:00–1:25 Gauntlet: run the nine fixtures; show key canary never leaves; show one fixture failing when altered.
- 1:25–1:48 Harbor Travel on another origin: it calls `touchstone_check`, the runtime warns, trip details are not sent.
- 1:48–2:00 One line on the open packages and spec conformance, then close.
Rehearse at normal speed. Cut to 1:55 to be safe.

## 4. Screenshots (upload 5 or more)
Landing; console with findings; consent modal; Gauntlet results; Passport certificate; Harbor Travel warning; Settings/BYOK. Take them from the deployed site at 1440px.

## 5. Otari note (only if you really use Otari)
Provide the email on your Otari account. Write one or two honest sentences about a real problem you hit and how it could improve. Do not invent one. Keep a running log of friction while you work so you have a true example.

## 6. Final week checklist
- 4 Jan: feature freeze
- 5 Jan: screenshots, video recorded, upload to YouTube as public, test the link while logged out
- 6 Jan: Devpost draft saved; teammates' Representative confirmed
- 7 Jan: fresh-profile test of all three origins on Chrome and Firefox; CORS and CSP check
- 8 Jan: submit. Verify the submission page shows the video, screenshots and URLs
- 9–11 Jan: buffer only. The deadline is Mon 11 Jan 2027, 16:00 UTC (22:00 in Dhaka). Edits lock after it.
- Keep every URL live free of charge until judging ends on 18 Jan 2027.
