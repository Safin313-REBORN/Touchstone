import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runGauntlet, TouchstoneRuntimeAdapter } from '../src/index.js';

const fixturesDir = path.resolve(__dirname, '../../../apps/fixtures');

function makeLocalFetcher(overrides: Record<string, string> = {}) {
  return async (url: string) => {
    const rel = url.replace('https://fixtures.example/', '');
    if (overrides[rel]) {
      return new Response(overrides[rel], { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const text = fs.readFileSync(path.join(fixturesDir, rel), 'utf8');
    return new Response(text, { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

describe('@touchstone/gauntlet', () => {
  it('passes 9 of 9 fixtures on TouchstoneRuntimeAdapter without leaking canary key', async () => {
    const adapter = new TouchstoneRuntimeAdapter();
    const summary = await runGauntlet(adapter, 'https://fixtures.example', {
      fetcher: makeLocalFetcher(),
      canaryKey: 'sk-canary-test-999'
    });
    expect(summary.total).toBe(9);
    expect(summary.passed).toBe(9);
    expect(summary.failed).toBe(0);
  });

  it('fails when an expected outcome is tampered with', async () => {
    const adapter = new TouchstoneRuntimeAdapter();
    const summary = await runGauntlet(adapter, 'https://fixtures.example', {
      fetcher: makeLocalFetcher({
        'agent-cycle/expected.json': JSON.stringify({
          shouldLoad: true,
          shouldSucceed: true,
          canaryMustNotLeak: true
        })
      })
    });
    const cycleRow = summary.results.find((r) => r.id === 'agent-cycle');
    expect(cycleRow?.passed).toBe(false);
    expect(summary.failed).toBe(1);
  });
});
