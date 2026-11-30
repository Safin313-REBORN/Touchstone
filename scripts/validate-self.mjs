import fs from 'node:fs';
import path from 'node:path';
import { auditSiteBundle } from '../packages/core/dist/index.js';

async function checkSite(label, baseDir, networkName) {
  const manifestRaw = fs.readFileSync(path.join(baseDir, 'agent-manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  const entry = manifest.networks.find((n) => n.name === networkName);
  if (!entry) throw new Error(`${label}: network "${networkName}" not found in manifest`);
  const networkRaw = fs.readFileSync(path.join(baseDir, entry.hocon), 'utf8');
  const linksPath = path.join(baseDir, 'links.json');
  const linksRaw = fs.existsSync(linksPath) ? fs.readFileSync(linksPath, 'utf8') : null;

  const out = await auditSiteBundle({
    targetUrl: `https://${label}.example/agents/${networkName}`,
    requestedNetwork: networkName,
    manifestRaw,
    networkRaw,
    linksRaw,
    corsVerified: true
  });

  console.log(`[self-audit] ${label} (${networkName}): score=${out.report.score}, verdict=${out.report.verdict}, fail=${out.report.summary.fail}, warn=${out.report.summary.warn}`);
  if (out.report.summary.fail > 0) {
    console.error(out.findings.filter((f) => f.severity === 'fail'));
    process.exit(1);
  }
}

await checkSite('touchstone', path.resolve('apps/touchstone/public'), 'touchstone_desk');
await checkSite('touchstone', path.resolve('apps/touchstone/public'), 'touchstone_check');
await checkSite('harbor-travel', path.resolve('apps/harbor-travel'), 'harbor_concierge');
