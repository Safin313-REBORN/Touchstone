import { BENCHMARK_SITES_DATASET, THREAT_CORPUS } from './_core.mjs';
import { setCors } from './_lib.mjs';

export default function handler(req, res) {
  setCors(res);
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const { category } = req.query || {};
  const signatures = category
    ? THREAT_CORPUS.filter((s) => s.category === String(category))
    : THREAT_CORPUS;

  return res.status(200).json({
    version: '0.2',
    signaturesCount: signatures.length,
    benchmarksCount: BENCHMARK_SITES_DATASET.length,
    signatures,
    benchmarks: BENCHMARK_SITES_DATASET
  });
}
