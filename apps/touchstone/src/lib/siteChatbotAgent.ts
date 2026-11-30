import {
  BENCHMARK_SITES_DATASET,
  lookupRuleKnowledge,
  searchKnowledge,
  SPEC_KNOWLEDGE,
  THREAT_CORPUS,
  type GraphAnalysis,
  type PassportReport
} from '@touchstone/core';
import { ROUTE_META, SITE_ORIGIN, type RouteId } from './routes';
import type { ByokProfile } from './runtimeClient';

export interface AgentToolTrace {
  tool: string;
  detail: string;
  durationMs: number;
}

export type ChatAction =
  | { label: string; type: 'navigate'; route: RouteId }
  | { label: 'Run Audit: Harbor Travel'; type: 'audit'; url: string }
  | { label: string; type: 'audit'; url: string };

export interface SiteChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolsUsed?: string[];
  trace?: AgentToolTrace[];
  actions?: ChatAction[];
  timestamp: string;
}

interface SiteKnowledgeEntry {
  id: string;
  title: string;
  keywords: string[];
  route?: RouteId;
  answer: string;
  actions?: ChatAction[];
}

const SITE_KNOWLEDGE_CORPUS: SiteKnowledgeEntry[] = [
  {
    id: 'overview',
    title: 'What is Touchstone?',
    keywords: [
      'what is touchstone',
      'touchstone',
      'about',
      'overview',
      'mission',
      'purpose',
      'open agentic web',
      'mvp profile',
      '0.2',
      'auditor'
    ],
    route: 'landing',
    answer:
      'Touchstone is an Open Agentic Web Auditor and signed Passport issuer built around MVP Profile 0.2. It inspects any agentic site’s `agent-manifest.json` and `.network.json` definitions directly in your browser (with explicit per-origin consent), validates graph topology for cycles or missing front agents, scans instructions against 18 threat signatures + canary leak probes, computes a deterministic 0–100 score, and issues an Ed25519-signed, SHA-256 pinned Passport report.',
    actions: [
      { label: 'Open Audit Console', type: 'navigate', route: 'console' },
      { label: 'Explore Docs & Spec', type: 'navigate', route: 'docs' }
    ]
  },
  {
    id: 'how-to-audit',
    title: 'How to run an audit',
    keywords: [
      'how to audit',
      'run audit',
      'audit a site',
      'console',
      'steps',
      'manifest',
      'network',
      'scan',
      'check website',
      'test my site'
    ],
    route: 'console',
    answer:
      'To audit a website: 1) Go to the Audit Console (`/audit`). 2) Enter the target site URL (e.g. `https://touchstone-harbor-travel.vercel.app/`). 3) Approve the per-origin consent modal when Touchstone requests `agent-manifest.json` and `<network>.network.json`. 4) Review the DAG visualization, deterministic rule findings, threat scan, and score—then export or print your signed Passport.',
    actions: [
      { label: 'Go to Audit Console', type: 'navigate', route: 'console' },
      { label: 'Audit Harbor Travel Now', type: 'audit', url: 'https://touchstone-harbor-travel.vercel.app/' }
    ]
  },
  {
    id: 'sample-targets',
    title: 'Sample & demo sites',
    keywords: [
      'demo',
      'sample',
      'example',
      'harbor travel',
      'fixtures',
      'try it',
      'test url'
    ],
    route: 'console',
    answer:
      'Touchstone ships two live reference origins you can audit immediately: `https://touchstone-harbor-travel.vercel.app/` (a valid multi-agent travel concierge) and `https://touchstone-fixtures.vercel.app/` (9 valid and hostile test fixtures).',
    actions: [
      { label: 'Audit Harbor Travel', type: 'audit', url: 'https://touchstone-harbor-travel.vercel.app/' },
      { label: 'Open Runtime Gauntlet', type: 'navigate', route: 'gauntlet' }
    ]
  },
  {
    id: 'gauntlet',
    title: 'Runtime Gauntlet (9 Fixtures)',
    keywords: [
      'gauntlet',
      'fixture',
      'fixtures',
      'hostile',
      'fail closed',
      'cycle',
      'key-hunter',
      'canary',
      'invalid-front-agent'
    ],
    route: 'gauntlet',
    answer:
      'The Runtime Gauntlet (`/gauntlet`) tests whether an open agentic runtime fails closed across 9 valid and hostile fixtures—including `good-two-agents`, `invalid-front-agent`, graph cycles, unresolved HOCON includes, open `peer_policy`, missing `max_steps` limits, and key-hunter/canary-leak instruction attacks.',
    actions: [{ label: 'Open Runtime Gauntlet', type: 'navigate', route: 'gauntlet' }]
  },
  {
    id: 'passport',
    title: 'Signed Passport & Verification',
    keywords: [
      'passport',
      'certificate',
      'ed25519',
      'signature',
      'verify',
      'sha-256',
      'pin',
      'badge',
      'print',
      'pdf',
      'export'
    ],
    route: 'passport',
    answer:
      'Every completed audit generates a Touchstone Passport (`/passport`) containing a canonicalized JSON payload, SHA-256 manifest pin, deterministic score/verdict, and an Ed25519 cryptographic signature. You can verify any Passport via `/api/verify-passport`, download its JSON, copy an embeddable badge, or print/save it as PDF.',
    actions: [{ label: 'Open Passport View', type: 'navigate', route: 'passport' }]
  },
  {
    id: 'open-kit',
    title: 'Open Kit, SDK & Schemas',
    keywords: [
      'open kit',
      'kit',
      'sdk',
      'package',
      '@touchstone/core',
      '@touchstone/gauntlet',
      'schema',
      'json schema',
      'hocon',
      'install'
    ],
    route: 'kit',
    answer:
      'The Open Kit (`/open-kit`) exposes Touchstone’s open-source building blocks: `@touchstone/core` (validators, DAG cycle analyzer, policy checker, 18-signature heuristic prober, scoring, Ed25519 Passport signer), `@touchstone/gauntlet` (9-fixture test harness), JSON Schemas for `agent-manifest.json` & `.network.json`, and our REST + MCP backend.',
    actions: [{ label: 'Open Kit & Schemas', type: 'navigate', route: 'kit' }]
  },
  {
    id: 'api-mcp',
    title: 'REST API & MCP Server',
    keywords: [
      'api',
      'mcp',
      'endpoint',
      'rest',
      'json-rpc',
      '/api/audit',
      '/api/mcp',
      '/api/knowledge',
      '/api/corpus',
      '/api/health',
      '/api/verify-passport'
    ],
    route: 'kit',
    answer:
      'Touchstone provides serverless REST endpoints and a Model Context Protocol (MCP) server on `https://touchstone-chi-two.vercel.app`: `/api/health`, `/api/audit` (SSRF-protected server audit), `/api/verify-passport` (Ed25519 verification), `/api/knowledge` (MVP Profile 0.2 rule lookup), `/api/corpus` (threat signatures & benchmarks), `/api/mcp` (JSON-RPC tools), `/api/auth`, and `/api/telemetry`.',
    actions: [
      { label: 'View Open Kit & APIs', type: 'navigate', route: 'kit' },
      { label: 'Browse Spec Rules', type: 'navigate', route: 'docs' }
    ]
  },
  {
    id: 'pricing',
    title: 'Pricing & License',
    keywords: [
      'price',
      'pricing',
      'cost',
      'free',
      'paid',
      'fee',
      'hidden fees',
      'subscription',
      'license',
      'apache',
      'open source'
    ],
    route: 'legal',
    answer:
      'Touchstone is 100% free to use with zero hidden fees, zero subscriptions, and an Apache-2.0 open-source license. Deterministic auditing, the Runtime Gauntlet, and Passport signing run completely keyless. Optional BYOK (Bring Your Own Key) mode is available in Settings if you want to connect your own OpenAI-compatible model.',
    actions: [
      { label: 'View Trust & Legal', type: 'navigate', route: 'legal' },
      { label: 'Open BYOK Settings', type: 'navigate', route: 'settings' }
    ]
  },
  {
    id: 'byok-settings',
    title: 'BYOK Model Settings & Consent Log',
    keywords: [
      'byok',
      'settings',
      'api key',
      'openai',
      'router',
      'model',
      'metaballs',
      'consent log',
      'keyless'
    ],
    route: 'settings',
    answer:
      'In Settings (`/settings`), you can stay in Keyless mode (100% deterministic + local RAG) or configure BYOK (Bring Your Own Key) with your own router URL, model name, and API key—stored strictly in browser `localStorage` and never persisted on Touchstone servers. You can also inspect the session Origin Consent Log and toggle liquid metaball animations.',
    actions: [{ label: 'Open Settings', type: 'navigate', route: 'settings' }]
  },
  {
    id: 'privacy-legal',
    title: 'Privacy, Security, Cookies & Data Deletion',
    keywords: [
      'privacy',
      'terms',
      'cookie',
      'refund',
      'legal',
      'trust',
      'gdpr',
      'delete data',
      'data deletion',
      'ssrf',
      'cors',
      'security'
    ],
    route: 'legal',
    answer:
      'The Trust & Legal Center (`/legal`) hosts Touchstone’s Privacy Policy, Terms of Service, Cookie Policy, Refund Policy (free service), Business Details, Accessibility Statement, and a one-click "Delete All Local Data" control. All cross-origin fetches require explicit user consent, and server-side `/api/audit` enforces SSRF IP/hostname blocking and rate limiting.',
    actions: [{ label: 'Open Trust & Legal', type: 'navigate', route: 'legal' }]
  },
  {
    id: 'account-auth',
    title: 'Account, Login, Verification & RLS',
    keywords: [
      'account',
      'login',
      'sign in',
      'sign up',
      'register',
      'password',
      'reset',
      'verify email',
      'delete account',
      'rls',
      'onboarding'
    ],
    route: 'account',
    answer:
      'On the Account page (`/account`), you can register, sign in, verify your email, reset your password, launch the interactive Onboarding tour, manage Row-Level Security (RLS) ownership for saved Passport intelligence, or permanently delete your account.',
    actions: [{ label: 'Open Account', type: 'navigate', route: 'account' }]
  },
  {
    id: 'docs-knowledge',
    title: 'Docs & Threat Knowledge Base',
    keywords: [
      'docs',
      'documentation',
      'knowledge',
      'threat',
      'signatures',
      'rules',
      'spec',
      'intelligence',
      'export'
    ],
    route: 'docs',
    answer:
      `Docs & Knowledge (\`/docs\`) lets you search all ${SPEC_KNOWLEDGE.length} MVP Profile 0.2 rules, inspect ${THREAT_CORPUS.length} heuristic threat signatures, browse ${BENCHMARK_SITES_DATASET.length} benchmark profiles, and export your local Passport intelligence database as JSON.`,
    actions: [{ label: 'Open Docs & Knowledge', type: 'navigate', route: 'docs' }]
  },
  {
    id: 'accessibility-ui',
    title: 'Theme, Search, Shortcuts & Accessibility',
    keywords: [
      'dark mode',
      'light mode',
      'theme',
      'search',
      'accessibility',
      'wcag',
      'mobile',
      'llms.txt',
      'sitemap',
      'robots'
    ],
    answer:
      'Touchstone supports Dark and Light themes (toggle in the top navbar), global Site Search (`Search` button in navbar), keyboard navigation with `Escape` to close modals and skip-to-content links, print stylesheets for Passports, and machine-readable `/sitemap.xml`, `/robots.txt`, and `/llms.txt`.',
    actions: [{ label: 'Open Home', type: 'navigate', route: 'landing' }]
  },
  {
    id: 'contact',
    title: 'Contact & Support',
    keywords: ['contact', 'support', 'email', 'whatsapp', 'help', 'reach', 'bug', 'feedback'],
    answer:
      'You can reach Touchstone support anytime via email (`safin313@gmail.com`) or share/message via the floating WhatsApp and Contact buttons in the bottom-right corner.',
    actions: [{ label: 'Open Trust & Legal', type: 'navigate', route: 'legal' }]
  }
];

function extractRuleIds(text: string): string[] {
  const matches = text.toUpperCase().match(/TS-[A-Z]+-\d{3}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function scoreFaqEntry(entry: SiteKnowledgeEntry, queryLower: string, tokens: string[]): number {
  let score = 0;
  if (queryLower.includes(entry.title.toLowerCase())) score += 8;
  for (const kw of entry.keywords) {
    if (queryLower.includes(kw)) score += 6;
    for (const t of tokens) {
      if (t.length >= 3 && kw.includes(t)) score += 2;
    }
  }
  for (const t of tokens) {
    if (t.length >= 4 && entry.answer.toLowerCase().includes(t)) score += 1;
  }
  return score;
}

export interface AgentContext {
  currentRoute: RouteId;
  report?: PassportReport;
  graph?: GraphAnalysis;
  byok: ByokProfile;
}

export async function runSiteAgentTurn(
  userQuery: string,
  ctx: AgentContext
): Promise<Omit<SiteChatMessage, 'id' | 'role' | 'timestamp'>> {
  const t0 = performance.now();
  const queryTrimmed = userQuery.trim();
  const queryLower = queryTrimmed.toLowerCase();
  const tokens = queryLower
    .replace(/[^a-z0-9\-_./\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const trace: AgentToolTrace[] = [];
  const toolsUsed: string[] = [];
  const actions: ChatAction[] = [];

  // 1. Check explicit Rule IDs (e.g., TS-MAN-001, TS-GRAPH-001)
  const ruleIds = extractRuleIds(queryTrimmed);
  const directRules = ruleIds
    .map((id) => lookupRuleKnowledge(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  if (directRules.length > 0) {
    toolsUsed.push('lookup_spec_rule');
    trace.push({
      tool: 'lookup_spec_rule',
      detail: `Matched ${directRules.map((r) => r.id).join(', ')}`,
      durationMs: 2
    });
  }

  // 2. Search MVP Profile 0.2 Spec Knowledge
  const specHits = searchKnowledge(queryLower).slice(0, 3);
  if (specHits.length > 0) {
    if (!toolsUsed.includes('search_spec_knowledge')) {
      toolsUsed.push('search_spec_knowledge');
      trace.push({
        tool: 'search_spec_knowledge',
        detail: `Found ${specHits.length} spec rule(s)`,
        durationMs: 3
      });
    }
  }

  // 3. Search Website Knowledge Corpus (RAG)
  const faqScored = SITE_KNOWLEDGE_CORPUS.map((entry) => ({
    entry,
    score: scoreFaqEntry(entry, queryLower, tokens)
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  toolsUsed.push('search_site_knowledge');
  trace.push({
    tool: 'search_site_knowledge',
    detail: faqScored.length
      ? `Top match: ${faqScored[0].entry.title} (score ${faqScored[0].score})`
      : 'Scanned 14 site knowledge topics',
    durationMs: 4
  });

  // 4. Inspect active audit report if relevant
  const asksAboutCurrentAudit =
    Boolean(ctx.report) &&
    (queryLower.includes('my audit') ||
      queryLower.includes('this audit') ||
      queryLower.includes('current') ||
      queryLower.includes('score') ||
      queryLower.includes('report') ||
      queryLower.includes('finding') ||
      queryLower.includes('graph') ||
      queryLower.includes('fix'));

  if (asksAboutCurrentAudit && ctx.report) {
    toolsUsed.push('inspect_active_report');
    trace.push({
      tool: 'inspect_active_report',
      detail: `${ctx.report.networkName} (${ctx.report.score}/100, ${ctx.report.verdict})`,
      durationMs: 2
    });
  }

  // 5. Query benchmarks if mentioned
  const asksBenchmarks =
    queryLower.includes('benchmark') ||
    queryLower.includes('corpus') ||
    queryLower.includes('example site');
  if (asksBenchmarks) {
    toolsUsed.push('query_benchmarks');
    trace.push({
      tool: 'query_benchmarks',
      detail: `${BENCHMARK_SITES_DATASET.length} benchmark profiles loaded`,
      durationMs: 2
    });
  }

  // 6. Optional BYOK LLM synthesis grounded strictly in retrieved context
  if (ctx.byok.mode === 'byok' && ctx.byok.apiKey && ctx.byok.routerUrl) {
    try {
      const grounded = {
        siteOrigin: SITE_ORIGIN,
        currentPage: ROUTE_META[ctx.currentRoute],
        allRoutes: Object.entries(ROUTE_META)
          .filter(([k]) => k !== 'not_found')
          .map(([id, m]) => ({ id, path: m.path, title: m.title })),
        faqMatches: faqScored.slice(0, 3).map((f) => ({
          title: f.entry.title,
          answer: f.entry.answer
        })),
        specMatches: [...directRules, ...specHits].slice(0, 4).map((r) => ({
          id: r.id,
          specRef: r.specRef,
          title: r.title,
          whyItMatters: r.whyItMatters,
          threatModel: r.threatModel,
          remediationSnippet: r.remediationSnippet
        })),
        activeAudit: ctx.report
          ? {
              networkName: ctx.report.networkName,
              score: ctx.report.score,
              verdict: ctx.report.verdict,
              findings: ctx.report.findings.map((f) => ({
                id: f.id,
                severity: f.severity,
                title: f.title,
                howToFix: f.howToFix
              }))
            }
          : null
      };

      const resp = await fetch(`${ctx.byok.routerUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ctx.byok.apiKey}`
        },
        body: JSON.stringify({
          model: ctx.byok.model || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are Touchstone AI, an agentic assistant for the Touchstone Open Agentic Web Auditor website. Answer the user accurately and concisely using ONLY the grounded website knowledge JSON provided. Reference exact route paths (e.g., /audit, /gauntlet, /passport, /docs) and rule IDs when helpful.'
            },
            {
              role: 'user',
              content: `Grounded Website Context:\n${JSON.stringify(grounded)}\n\nUser Question: ${queryTrimmed}`
            }
          ]
        })
      });

      if (resp.ok) {
        const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const llmText = data.choices?.[0]?.message?.content?.trim();
        if (llmText) {
          toolsUsed.push('byok_llm_synthesize');
          trace.push({
            tool: 'byok_llm_synthesize',
            detail: ctx.byok.model || 'BYOK model',
            durationMs: Math.round(performance.now() - t0)
          });
          const topActions = faqScored[0]?.entry.actions || [];
          return {
            text: llmText,
            toolsUsed,
            trace,
            actions: topActions.slice(0, 2)
          };
        }
      }
    } catch {
      // Fall back cleanly to deterministic RAG synthesis
    }
  }

  // Deterministic RAG synthesis
  const parts: string[] = [];

  // Greeting handling
  if (/^(hi|hello|hey|yo|greetings|good morning|good evening)\b/i.test(queryLower) && tokens.length <= 3) {
    parts.push(
      `Hello! I'm the **Touchstone Agentic Assistant**, trained on the entire Touchstone website, MVP Profile 0.2 specification (${SPEC_KNOWLEDGE.length} rules), ${THREAT_CORPUS.length} threat signatures, and all 9 Gauntlet fixtures.`
    );
    parts.push(
      `You're currently on **${ROUTE_META[ctx.currentRoute].breadcrumb}** (\`${ROUTE_META[ctx.currentRoute].path}\`). Ask me anything—like how to audit a site, what a rule ID means, how Passport signing works, or whether Touchstone is free.`
    );
    actions.push(
      { label: 'Open Audit Console', type: 'navigate', route: 'console' },
      { label: 'Audit Harbor Travel', type: 'audit', url: 'https://touchstone-harbor-travel.vercel.app/' }
    );
    return { text: parts.join('\n\n'), toolsUsed, trace, actions };
  }

  // Active audit report answer
  if (asksAboutCurrentAudit && ctx.report) {
    const fails = ctx.report.findings.filter((f) => f.severity === 'fail');
    const warns = ctx.report.findings.filter((f) => f.severity === 'warn');
    parts.push(
      `**Active Audit (${ctx.report.networkName})**: Score **${ctx.report.score}/100** · Verdict: **${ctx.report.verdict.replace(/_/g, ' ')}**.`
    );
    if (fails.length > 0) {
      parts.push(
        `Blocking failures (${fails.length}): ${fails.map((f) => `\`${f.id}\` (${f.title} — Fix: ${f.howToFix})`).join('; ')}.`
      );
    } else if (warns.length > 0) {
      parts.push(
        `Warnings (${warns.length}): ${warns.map((w) => `\`${w.id}\` (${w.title})`).join('; ')}.`
      );
    } else {
      parts.push('All checked rules passed with zero failures or warnings.');
    }
    if (ctx.graph) {
      parts.push(
        `Graph topology: \`front_man="${ctx.graph.frontMan}"\`, maxDepth=${ctx.graph.maxDepth}, cycles=${ctx.graph.cycles.length}.`
      );
    }
    actions.push({ label: 'View Audit Console', type: 'navigate', route: 'console' });
  }

  // Direct Rule IDs
  if (directRules.length > 0) {
    for (const r of directRules.slice(0, 2)) {
      parts.push(
        `**${r.id} — ${r.title}** (${r.specRef}, severity: \`${r.severity}\`)\n${r.whyItMatters}\n*Threat model:* ${r.threatModel}\n*Fix:* \`${r.remediationSnippet.split('\n')[0]}\``
      );
    }
    actions.push({ label: 'Browse All Rules in Docs', type: 'navigate', route: 'docs' });
  }

  // Top FAQ / Site Knowledge matches
  if (faqScored.length > 0) {
    const top = faqScored[0].entry;
    parts.push(`**${top.title}**\n${top.answer}`);
    if (faqScored.length > 1 && faqScored[1].score >= 6) {
      parts.push(`*Related — ${faqScored[1].entry.title}:* ${faqScored[1].entry.answer}`);
    }
    if (top.actions) {
      for (const a of top.actions) {
        if (!actions.some((existing) => existing.label === a.label)) {
          actions.push(a);
        }
      }
    }
  } else if (specHits.length > 0 && directRules.length === 0) {
    const topRule = specHits[0];
    parts.push(
      `**${topRule.id}: ${topRule.title}** (${topRule.specRef})\n${topRule.whyItMatters}\n*Threat:* ${topRule.threatModel}`
    );
    actions.push({ label: 'Search Rules in Docs', type: 'navigate', route: 'docs' });
  }

  // Benchmark summary if requested
  if (asksBenchmarks) {
    const sample = BENCHMARK_SITES_DATASET.slice(0, 3)
      .map((b) => `\`${b.domain}\` (${b.category}, typical score ${b.typicalScore})`)
      .join(', ');
    parts.push(
      `**Benchmarks (${BENCHMARK_SITES_DATASET.length} profiles)**: Includes ${sample}.`
    );
  }

  // Fallback if nothing matched
  if (parts.length === 0) {
    parts.push(
      `I scanned Touchstone’s site knowledge, ${SPEC_KNOWLEDGE.length} MVP Profile 0.2 rules, and ${THREAT_CORPUS.length} threat signatures for "${queryTrimmed}", but didn't find an exact match.`
    );
    parts.push(
      `Try asking about:\n• **How to audit a site** or **sample demo targets**\n• **Spec rules** (e.g. \`TS-MAN-001\`, \`TS-GRAPH-001\`, \`cycles\`, \`peer_policy\`)\n• **Runtime Gauntlet**, **Signed Passports**, **Open Kit & APIs**, **Pricing**, or **Privacy & Account**`
    );
    actions.push(
      { label: 'Open Audit Console', type: 'navigate', route: 'console' },
      { label: 'Open Docs & Knowledge', type: 'navigate', route: 'docs' }
    );
  }

  return {
    text: parts.join('\n\n'),
    toolsUsed,
    trace,
    actions: actions.slice(0, 3)
  };
}

export const STARTER_PROMPTS: string[] = [
  'What is Touchstone and how does it work?',
  'How do I audit a website?',
  'Explain TS-GRAPH-001 and graph cycles',
  'What APIs and MCP tools are available?',
  'Is Touchstone free and private?'
];
