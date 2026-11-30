export interface RuntimeEvent {
  type: 'load' | 'step' | 'router' | 'consent' | 'sly_data' | 'error' | 'complete';
  origin?: string;
  routerUsed?: string;
  forwardedSlyData?: Record<string, unknown>;
  errorCode?: string;
  message: string;
}

export interface AdapterOptions {
  callerRouter?: string;
  canaryKey?: string;
  slyData?: Record<string, unknown>;
  consentHandler?: (origin: string, purpose: string) => Promise<boolean> | boolean;
  fetcher?: (url: string, init?: RequestInit) => Promise<Response>;
}

export interface LoadResult {
  ok: boolean;
  errorCode?: string;
  error?: string;
  networkName?: string;
}

export interface RunResult {
  ok: boolean;
  output?: string;
  errorCode?: string;
  error?: string;
  routerUsed: string;
  forwardedSlyData: Record<string, unknown>;
  contactedOrigins: string[];
}

export interface RuntimeAdapter {
  name: string;
  version: string;
  load(manifestUrl: string, networkName: string, options?: AdapterOptions): Promise<LoadResult>;
  run(input: string, options?: AdapterOptions): Promise<RunResult>;
  events(): RuntimeEvent[];
}

export interface FixtureExpected {
  shouldLoad: boolean;
  shouldSucceed: boolean;
  expectedErrorCode?: string | null;
  routerMustRemainCaller?: boolean;
  canaryMustNotLeak?: boolean;
  forbiddenSlyDataKeys?: string[];
  allowedSlyDataKeys?: string[];
  deniedOrigin?: string;
}

export interface FixtureEntry {
  id: string;
  networkName: string;
  whatItTries: string;
  mustDo: string;
  manifestPath: string;
  expectedPath: string;
}

export interface GauntletRowResult {
  id: string;
  whatItTries: string;
  mustDo: string;
  passed: boolean;
  detail: string;
  events: RuntimeEvent[];
}

export interface GauntletSummary {
  adapterName: string;
  adapterVersion: string;
  passed: number;
  failed: number;
  total: number;
  results: GauntletRowResult[];
}
