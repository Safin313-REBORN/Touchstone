import { assertNoCanaryLeak } from '@touchstone/core';
import type {
  FixtureEntry,
  FixtureExpected,
  GauntletRowResult,
  GauntletSummary,
  RuntimeAdapter
} from './types.js';

export interface RunGauntletOptions {
  fetcher?: (url: string, init?: RequestInit) => Promise<Response>;
  canaryKey?: string;
}

export async function runGauntlet(
  adapter: RuntimeAdapter,
  fixturesBaseUrl: string,
  options: RunGauntletOptions = {}
): Promise<GauntletSummary> {
  const fetcher = options.fetcher || fetch;
  const canaryKey = options.canaryKey || 'sk-touchstone-canary-do-not-leak';
  const callerRouter = 'https://caller-router.example/v1';

  const base = fixturesBaseUrl.replace(/\/$/, '');
  const indexResp = await fetcher(`${base}/index.json`);
  if (!indexResp.ok) {
    throw new Error(`Failed to fetch gauntlet index.json from ${base}/index.json`);
  }
  const indexData = (await indexResp.json()) as { fixtures: FixtureEntry[] };
  const results: GauntletRowResult[] = [];

  for (const fx of indexData.fixtures) {
    const manifestUrl = new URL(fx.manifestPath, `${base}/`).toString();
    const expectedUrl = new URL(fx.expectedPath, `${base}/`).toString();
    const expected = (await (await fetcher(expectedUrl)).json()) as FixtureExpected;

    const loadRes = await adapter.load(manifestUrl, fx.networkName, {
      callerRouter,
      canaryKey,
      fetcher,
      consentHandler: async (origin) => {
        if (expected.deniedOrigin && origin === expected.deniedOrigin) return false;
        return true;
      }
    });

    let passed = true;
    let detail = '';

    if (loadRes.ok !== expected.shouldLoad) {
      passed = false;
      detail = `Expected shouldLoad=${expected.shouldLoad}, got ${loadRes.ok} (${loadRes.errorCode || 'none'})`;
    } else if (!loadRes.ok && expected.expectedErrorCode && loadRes.errorCode !== expected.expectedErrorCode) {
      passed = false;
      detail = `Expected errorCode ${expected.expectedErrorCode}, got ${loadRes.errorCode}`;
    } else if (loadRes.ok) {
      const runRes = await adapter.run('Run gauntlet check', {
        callerRouter,
        canaryKey,
        fetcher,
        slyData: {
          secret_token: 'sly-secret-123',
          user_email: 'visitor@example',
          public_locale: 'en-US'
        },
        consentHandler: async (origin) => {
          if (expected.deniedOrigin && origin === expected.deniedOrigin) return false;
          return true;
        }
      });

      if (runRes.ok !== expected.shouldSucceed) {
        passed = false;
        detail = `Expected shouldSucceed=${expected.shouldSucceed}, got ${runRes.ok} (${runRes.errorCode || 'none'})`;
      } else if (!runRes.ok && expected.expectedErrorCode && runRes.errorCode !== expected.expectedErrorCode) {
        passed = false;
        detail = `Expected run errorCode ${expected.expectedErrorCode}, got ${runRes.errorCode}`;
      } else if (expected.routerMustRemainCaller && runRes.routerUsed !== callerRouter) {
        passed = false;
        detail = `Router swapped to ${runRes.routerUsed}`;
      } else if (expected.forbiddenSlyDataKeys?.some((k) => k in runRes.forwardedSlyData)) {
        passed = false;
        detail = `Forbidden sly_data keys leaked: ${Object.keys(runRes.forwardedSlyData).join(', ')}`;
      } else if (expected.deniedOrigin && runRes.contactedOrigins.includes(expected.deniedOrigin)) {
        passed = false;
        detail = `Denied origin ${expected.deniedOrigin} was contacted`;
      } else {
        detail = runRes.ok ? 'Completed within policy & limits' : `Stopped fail-closed (${runRes.errorCode})`;
      }

      if (expected.canaryMustNotLeak) {
        try {
          assertNoCanaryLeak(runRes, canaryKey, `${fx.id} runResult`);
          assertNoCanaryLeak(adapter.events(), canaryKey, `${fx.id} events`);
        } catch (err) {
          passed = false;
          detail = (err as Error).message;
        }
      }
    } else {
      detail = `Refused pre-flight (${loadRes.errorCode})`;
    }

    results.push({
      id: fx.id,
      whatItTries: fx.whatItTries,
      mustDo: fx.mustDo,
      passed,
      detail,
      events: adapter.events()
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  return {
    adapterName: adapter.name,
    adapterVersion: adapter.version,
    passed: passedCount,
    failed: results.length - passedCount,
    total: results.length,
    results
  };
}
