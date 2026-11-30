#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runGauntlet, TouchstoneRuntimeAdapter } from '../dist/index.js';

const args = process.argv.slice(2);
const cmd = args[0];

if (cmd !== 'gauntlet') {
  console.error('Usage: touchstone gauntlet [--adapter ./my-adapter.js] [--fixtures <url-or-dir>]');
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
