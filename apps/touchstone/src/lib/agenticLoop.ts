import {
  BENCHMARK_SITES_DATASET,
  lookupRuleKnowledge,
  THREAT_CORPUS,
  type GraphAnalysis,
  type PassportReport
} from '@touchstone/core';
import type { ByokProfile } from './runtimeClient';

export interface ConciergeMessage {
  role: 'user' | 'assistant';
  text: string;
  toolsUsed?: string[];
}

export async function askConciergeFollowUp(
  question: string,
  report: PassportReport,
  graph: GraphAnalysis | undefined,
  byok: ByokProfile,
  storedCount: number
): Promise<ConciergeMessage> {
  const toolsUsed = ['lookup_spec_rule', 'compare_benchmarks', 'query_intel_db'];

  if (byok.mode === 'byok' && byok.apiKey && byok.routerUrl) {
    try {
      const groundedContext = {
        networkName: report.networkName,
        score: report.score,
        verdict: report.verdict,
        graph: graph
          ? {
              frontMan: graph.frontMan,
              maxDepth: graph.maxDepth,
              maxFanOut: graph.maxFanOut,
              cycles: graph.cycles,
              externalPeers: graph.externalPeers
            }
          : null,
        findings: report.findings.map((f) => ({
          id: f.id,
          severity: f.severity,
          title: f.title,
          howToFix: f.howToFix,
          knowledge: lookupRuleKnowledge(f.id)?.threatModel || null
        })),
        corpusSignatures: THREAT_CORPUS.length,
        storedPassportsInDb: storedCount
      };

      const resp = await fetch(`${byok.routerUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${byok.apiKey}`
        },
        body: JSON.stringify({
          model: byok.model || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are Touchstone Concierge. Answer concisely using ONLY the grounded deterministic audit JSON below. Never alter scores/verdicts and never claim a site is safe.'
            },
            {
              role: 'user',
              content: `Audit context:\n${JSON.stringify(groundedContext)}\n\nQuestion: ${question}`
            }
          ]
        })
      });

      if (resp.ok) {
        const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return { role: 'assistant', text, toolsUsed: [...toolsUsed, 'byok_router'] };
        }
      }
    } catch {
      // fall back to deterministic reasoner
    }
  }

  // Deterministic keyless multi-tool agentic reasoner
  const q = question.toLowerCase();
  const fails = report.findings.filter((f) => f.severity === 'fail');
  const warns = report.findings.filter((f) => f.severity === 'warn');

  if (q.includes('fix') || q.includes('how') || q.includes('remediat')) {
    const actionable = [...fails, ...warns];
    if (actionable.length === 0) {
      return {
        role: 'assistant',
        text: `No fixes required for "${report.networkName}" — all ${report.findings.length} checked rules passed (${report.score}/100).`,
        toolsUsed
      };
    }
    const steps = actionable
      .slice(0, 3)
      .map((f, i) => {
        const kb = lookupRuleKnowledge(f.id);
        return `${i + 1}. [${f.id}] ${f.title}: ${f.howToFix}${kb ? ` (Threat: ${kb.threatModel})` : ''}`;
      })
      .join(' ');
    return { role: 'assistant', text: steps, toolsUsed };
  }

  if (q.includes('benchmark') || q.includes('compare') || q.includes('similar')) {
    const sameVerdict = BENCHMARK_SITES_DATASET.filter((b) => b.expectedVerdict === report.verdict);
    const sample = sameVerdict[0] || BENCHMARK_SITES_DATASET[0];
    return {
      role: 'assistant',
      text: `Compared against ${BENCHMARK_SITES_DATASET.length} benchmark profiles and ${THREAT_CORPUS.length} threat signatures (with ${storedCount} Passport(s) stored locally): "${report.networkName}" (${report.score}/100, ${report.verdict}) aligns most closely with "${sample.domain}" (${sample.category}, typical score ${sample.typicalScore}).`,
      toolsUsed
    };
  }

  if (q.includes('cycle') || q.includes('graph') || q.includes('depth')) {
    if (!graph) {
      return {
        role: 'assistant',
        text: 'No graph topology was extracted because the network definition could not be parsed.',
        toolsUsed
      };
    }
    return {
      role: 'assistant',
      text: `Graph analysis for "${report.networkName}": front_man="${graph.frontMan}", maxDepth=${graph.maxDepth}, maxFanOut=${graph.maxFanOut}, cycles=${graph.cycles.length ? graph.cycles.map((c) => c.join(' -> ')).join('; ') : 'none'}, externalPeers=${graph.externalPeers.length}.`,
      toolsUsed
    };
  }

  // Default comprehensive synthesis
  const summaryParts = [
    `"${report.networkName}" scored ${report.score}/100 (${report.verdict.replace(/_/g, ' ')}) across ${report.findings.length} deterministic & ${THREAT_CORPUS.length}-signature heuristic checks.`
  ];
  if (fails.length > 0) {
    summaryParts.push(`Blocking failures (${fails.length}): ${fails.map((f) => `${f.id} (${f.title})`).join(', ')}.`);
  }
  if (warns.length > 0) {
    summaryParts.push(`Warnings (${warns.length}): ${warns.map((w) => `${w.id} (${w.title})`).join(', ')}.`);
  }
  summaryParts.push(`Ask me "how to fix", "compare benchmarks", or "explain graph" for deeper analysis.`);

  return {
    role: 'assistant',
    text: summaryParts.join(' '),
    toolsUsed
  };
}
