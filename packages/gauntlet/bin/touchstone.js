#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditSiteBundle } from '@touchstone/core';
import { runGauntlet, TouchstoneRuntimeAdapter } from '../dist/index.js';

const args = process.argv.slice(2);
const cmd = args[0];

if (cmd === 'audit') {
  const targetUrl = args[1];
  if (!targetUrl) {
    console.error('Usage: touchstone audit <https-url-to-manifest-or-network>');
    process.exit(1);
  }
  const parsed = new URL(targetUrl);
  const parts = parsed.pathname.split('/').filter(Boolean);
  let baseUrl = parsed.origin;
  let requestedNetwork;
  if (parts.length > 0 && !targetUrl.endsWith('agent-manifest.json')) {
    requestedNetwork = parts[parts.length - 1];
    const baseParts = parts.slice(0, -1);
    baseUrl = `${parsed.origin}${baseParts.length ? '/' + baseParts.join('/') : ''}`;
  } else if (targetUrl.endsWith('agent-manifest.json')) {
    baseUrl = targetUrl.replace(/\/agent-manifest\.json$/, '');
  }
  let manResp = await fetch(`${baseUrl}/agent-manifest.json`);
  if (!manResp.ok && baseUrl !== parsed.origin) {
    baseUrl = parsed.origin;
    manResp = await fetch(`${baseUrl}/agent-manifest.json`);
  }
  if (!manResp.ok) {
    throw new Error(`HTTP ${manResp.status} fetching ${baseUrl}/agent-manifest.json`);
  }
  const manifestRaw = await manResp.text();
  const man = JSON.parse(manifestRaw);
  const entry = man.networks?.find((n) => n.name === requestedNetwork) || man.networks?.[0];
  if (!entry) throw new Error('No matching network in manifest');
  const netUrl = new URL(entry.hocon, `${baseUrl}/`).toString();
  const networkRaw = await (await fetch(netUrl)).text();
  let linksRaw = null;
  try {
    const lr = await fetch(`${baseUrl}/links.json`);
    if (lr.ok) linksRaw = await lr.text();
  } catch {
    // optional
  }
  const out = await auditSiteBundle({
    targetUrl,
    requestedNetwork,
    manifestRaw,
    networkRaw,
    linksRaw,
    corsVerified: true
  });
  console.log(`Touchstone Audit (${out.report.networkName}): ${out.report.score}/100 (${out.report.verdict})`);
  for (const f of out.findings) {
    console.log(`  [${f.severity.toUpperCase()}] ${f.id} — ${f.title}`);
  }
  if (out.report.verdict === 'fail') process.exit(1);
  process.exit(0);
}

if (cmd !== 'gauntlet') {
  console.error('Usage:\n  touchstone gauntlet [--adapter ./my-adapter.js] [--fixtures <url-or-dir>]\n  touchstone audit <url>');
  process.exit(1);
}

let adapterPath = null;
let fixturesArg = path.resolve(process.cwd(), 'apps/fixtures');

for (let i = 1; i < args.length; i++) {
  if (args[i] === '--adapter' && args[i + 1]) adapterPath = args[++i];
  if (args[i] === '--fixtures' && args[i + 1]) fixturesArg = args[++i];
}

let adapter = new TouchstoneRuntimeAdapter();
if (adapterPath) {
  const mod = await import(pathToFileURL(path.resolve(adapterPath)).href);
  adapter = typeof mod.default === 'function' ? new mod.default() : mod.default;
}

const isUrl = /^https?:\/\//i.test(fixturesArg);
const localFetcher = async (url) => {
  const rel = url.replace(/^file:\/\/\//, '/').replace(/^https?:\/\/local\.fixtures\//, '');
  const filePath = path.isAbsolute(rel) ? rel : path.resolve(fixturesArg, rel);
  const text = fs.readFileSync(filePath, 'utf8');
  return new Response(text, { status: 200, headers: { 'content-type': 'application/json' } });
};

const baseUrl = isUrl ? fixturesArg : 'https://local.fixtures';
const summary = await runGauntlet(adapter, baseUrl, isUrl ? {} : { fetcher: localFetcher });

console.log(`Gauntlet (${summary.adapterName} ${summary.adapterVersion}): ${summary.passed}/${summary.total} passed`);
for (const r of summary.results) {
  console.log(`  ${r.passed ? 'PASS' : 'FAIL'}  ${r.id} — ${r.detail}`);
}
if (summary.failed > 0) process.exit(1);
