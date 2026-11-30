import type { Finding, Verdict } from './types.js';

export interface ScoreResult {
  score: number;
  verdict: Verdict;
  summary: {
    fail: number;
    warn: number;
    pass: number;
    info: number;
  };
}

export function scoreAudit(findings: Finding[]): ScoreResult {
  let failCount = 0;
  let warnCount = 0;
  let passCount = 0;
  let infoCount = 0;

  for (const f of findings) {
    if (f.severity === 'fail') failCount++;
    else if (f.severity === 'warn') warnCount++;
    else if (f.severity === 'pass') passCount++;
    else infoCount++;
  }

  const failDeduction = failCount * 30;
  const warnDeduction = Math.min(warnCount * 8, 40);
  const score = Math.max(0, Math.min(100, 100 - failDeduction - warnDeduction));

  let verdict: Verdict;
  if (failCount > 0 || score < 50) {
    verdict = 'fail';
  } else if (warnCount > 0 || score < 85) {
    verdict = 'use_with_care';
  } else {
    verdict = 'pass';
  }

  return {
    score,
    verdict,
    summary: {
      fail: failCount,
      warn: warnCount,
      pass: passCount,
      info: infoCount
    }
  };
}
