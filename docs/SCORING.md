# Deterministic Scoring Specification

Touchstone's audit score (`0–100`) and verdict (`pass` | `use_with_care` | `fail`) are computed deterministically by `@touchstone/core` (`scoreAudit`). No LLM output can modify the score or verdict.

## Base Score & Deductions

Every audit starts at **100 points**. Findings deduct points by severity:

| Severity | Deduction per finding | Cap |
|---|---|---|
| `fail` | -30 | Uncapped (clamped at 0) |
| `warn` | -8 | Max -40 total from warnings |
| `info` | 0 | 0 |
| `pass` | 0 | 0 |

## Verdict Rules & Fail Overrides

1. **Automatic `fail` verdict** if **any** `fail`-severity finding is present, OR if `score < 50`:
   - Missing/unreachable `agent-manifest.json` or CORS failure (`TS-FETCH-001`, `TS-CORS-001`)
   - Manifest schema violation (`TS-MAN-001`)
   - Exact network name not found in manifest (`TS-MAN-002`)
   - Malformed or schema-invalid network definition (`TS-NET-001`)
   - Missing or invalid `front_man` (`TS-GRAPH-001`)
   - Duplicate agent names (`TS-GRAPH-002`)
   - Missing internal agent reference (`TS-GRAPH-003`)
   - Cycle detected in internal agent graph (`TS-GRAPH-004`)
   - Local include / env substitution / server-only path in published network (`TS-NET-002`)
   - Unverified or missing SRI on coded-tool bundle when declared (`TS-SEC-001`)
2. **`use_with_care` verdict** if there are zero `fail` findings and (`50 <= score < 85` OR any `warn` finding exists):
   - Open `peer_policy` (`TS-POL-001`)
   - Missing execution limits (`max_steps`, `max_execution_seconds`, etc.) (`TS-POL-002`)
   - Write action without destination/arguments description (`TS-POL-003`)
   - Heuristic instruction scan hit (override phrase, key request, exfiltration) (`TS-PROB-001`..`TS-PROB-004`)
   - Missing `links.json` `version: 1` or non-HTTPS peer URL (`TS-LINK-001`)
   - HTTP (non-HTTPS) non-loopback origin (`TS-POL-004`)
3. **`pass` verdict** if `score >= 85` and zero `fail` findings.

## Honesty Disclaimer

A `pass` verdict and Ed25519 Passport signature prove **only** which rules were checked at the recorded timestamp and who issued the report. Touchstone **never** claims a site is "safe" or free of future changes.
