export type RouteId =
  | 'landing'
  | 'console'
  | 'gauntlet'
  | 'passport'
  | 'kit'
  | 'docs'
  | 'settings'
  | 'legal'
  | 'account'
  | 'not_found';

export const SITE_ORIGIN = 'https://touchstone-chi-two.vercel.app';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  breadcrumb: string;
}

export const ROUTE_META: Record<RouteId, RouteMeta> = {
  landing: {
    path: '/',
    title: 'Touchstone — Open Agentic Web Auditor & Passport',
    description:
      'Audit open agentic websites against MVP Profile 0.2 in your browser. Inspect manifests, graph cycles, instruction threats, and issue Ed25519-signed Passport reports.',
    breadcrumb: 'Home'
  },
  console: {
    path: '/audit',
    title: 'Audit Console — Inspect Open Agentic Sites | Touchstone',
    description:
      'Run a consent-gated browser audit of any agentic site manifest, network graph, policy, and instructions with Concierge Q&A.',
    breadcrumb: 'Audit Console'
  },
  gauntlet: {
    path: '/gauntlet',
    title: 'Runtime Gauntlet — 9 Hostile & Valid Fixtures | Touchstone',
    description:
      'Test whether an open agentic runtime fails closed on cycles, invalid front agents, key-hunter prompts, and denied origins.',
    breadcrumb: 'Runtime Gauntlet'
  },
  passport: {
    path: '/passport',
    title: 'Signed Passport Certificate & Verifier | Touchstone',
    description:
      'View, print, and verify SHA-256 pinned, Ed25519-signed Touchstone Passport reports and embeddable badges.',
    breadcrumb: 'Passport'
  },
  kit: {
    path: '/open-kit',
    title: 'Open Kit — Schemas, Core Engine & MCP API | Touchstone',
    description:
      'Explore @touchstone/core, @touchstone/gauntlet, JSON Schemas, and the Touchstone MCP & REST backend.',
    breadcrumb: 'Open Kit'
  },
  docs: {
    path: '/docs',
    title: 'Docs & Threat Knowledge Base | Touchstone',
    description:
      'Search MVP Profile 0.2 rules, 18 heuristic threat signatures, benchmark profiles, and export your local intelligence database.',
    breadcrumb: 'Docs & Knowledge'
  },
  settings: {
    path: '/settings',
    title: 'BYOK Model Settings & Consent Log | Touchstone',
    description:
      'Configure optional Bring-Your-Own-Key inference profiles and review session origin consent decisions.',
    breadcrumb: 'Settings'
  },
  legal: {
    path: '/legal',
    title: 'Trust Center, Privacy, Terms & Data Deletion | Touchstone',
    description:
      'Privacy policy, terms of service, cookie policy, refund policy, business details, accessibility statement, and one-click data deletion.',
    breadcrumb: 'Trust & Legal'
  },
  account: {
    path: '/account',
    title: 'Account, Verification & Access Control | Touchstone',
    description:
      'Sign in, verify email, reset password, manage Row-Level Security ownership, or delete your Touchstone account.',
    breadcrumb: 'Account'
  },
  not_found: {
    path: '/404',
    title: '404 Page Not Found | Touchstone',
    description: 'The requested Touchstone page could not be found.',
    breadcrumb: '404 Not Found'
  }
};

export function parseLocationToRoute(pathname: string, hash: string): RouteId {
  const cleanHash = hash.replace(/^#\/?/, '');
  if (cleanHash) {
    if (cleanHash === 'console') return 'console';
    if (cleanHash === 'kit') return 'kit';
    if (['gauntlet', 'passport', 'docs', 'settings', 'legal'].includes(cleanHash)) {
      return cleanHash as RouteId;
    }
    if (['privacy', 'terms', 'cookies', 'deletion'].includes(cleanHash)) return 'legal';
  }

  const p = pathname.replace(/\/+$/, '') || '/';
  switch (p) {
    case '/':
      return 'landing';
    case '/audit':
    case '/console':
      return 'console';
    case '/gauntlet':
      return 'gauntlet';
    case '/passport':
      return 'passport';
    case '/open-kit':
    case '/kit':
      return 'kit';
    case '/docs':
      return 'docs';
    case '/settings':
      return 'settings';
    case '/legal':
    case '/privacy':
    case '/terms':
    case '/cookies':
    case '/deletion':
      return 'legal';
    case '/account':
    case '/login':
      return 'account';
    default:
      return 'not_found';
  }
}
