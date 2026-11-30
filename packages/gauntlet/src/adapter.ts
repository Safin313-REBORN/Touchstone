import {
  analyzeGraph,
  resolveNetworkEntry,
  validateManifest,
  validateNetwork,
  type AgentManifest,
  type AgentNetworkDef
} from '@touchstone/core';
import type { AdapterOptions, LoadResult, RunResult, RuntimeAdapter, RuntimeEvent } from './types.js';

export class TouchstoneRuntimeAdapter implements RuntimeAdapter {
  name = 'touchstone-runtime';
  version = '0.1';

  private loadedManifest: AgentManifest | null = null;
  private loadedNetwork: AgentNetworkDef | null = null;
  private frontMan = '';
  private eventLog: RuntimeEvent[] = [];
  private callerRouter = 'https://caller-router.example/v1';
  private baseOrigin = '';

  events(): RuntimeEvent[] {
    return [...this.eventLog];
  }

  async load(manifestUrl: string, networkName: string, options: AdapterOptions = {}): Promise<LoadResult> {
    this.eventLog = [];
    this.loadedManifest = null;
    this.loadedNetwork = null;
    this.callerRouter = options.callerRouter || 'https://caller-router.example/v1';

    const fetcher = options.fetcher || fetch;
    let origin = '';
    try {
      origin = new URL(manifestUrl).origin;
    } catch {
      origin = 'local';
    }
    this.baseOrigin = origin;

    if (options.consentHandler) {
      const allowed = await options.consentHandler(origin, `Load manifest ${manifestUrl}`);
      this.eventLog.push({
        type: 'consent',
        origin,
        message: allowed ? `Approved ${origin}` : `Denied ${origin}`
      });
      if (!allowed) {
        return { ok: false, errorCode: 'TS-CONSENT-DENIED', error: `Consent denied for ${origin}` };
      }
    }

    const manResp = await fetcher(manifestUrl);
    if (!manResp.ok) {
      return { ok: false, errorCode: 'TS-FETCH-001', error: `HTTP ${manResp.status} fetching manifest` };
    }
    const rawManifest = await manResp.json();
    const manCheck = validateManifest(rawManifest);
    if (!manCheck.valid || !manCheck.manifest) {
      const code = manCheck.findings.find((f) => f.severity === 'fail')?.id || 'TS-MAN-001';
      this.eventLog.push({ type: 'error', errorCode: code, message: 'Invalid manifest' });
      return { ok: false, errorCode: code, error: 'Manifest validation failed' };
    }

    const resolved = resolveNetworkEntry(manCheck.manifest, networkName);
    if (!resolved.entry) {
      this.eventLog.push({ type: 'error', errorCode: 'TS-MAN-002', message: `Network "${networkName}" not found` });
      return { ok: false, errorCode: 'TS-MAN-002', error: `Network "${networkName}" not found` };
    }

    const netUrl = new URL(resolved.entry.hocon, manifestUrl).toString();
    const netResp = await fetcher(netUrl);
    if (!netResp.ok) {
      return { ok: false, errorCode: 'TS-FETCH-002', error: `HTTP ${netResp.status} fetching network` };
    }
    const rawNetwork = await netResp.json();
    const netCheck = validateNetwork(rawNetwork);
    if (!netCheck.valid || !netCheck.network) {
      const code = netCheck.findings.find((f) => f.severity === 'fail')?.id || 'TS-NET-001';
      this.eventLog.push({ type: 'error', errorCode: code, message: 'Invalid network' });
      return { ok: false, errorCode: code, error: 'Network validation failed' };
    }

    const graphCheck = analyzeGraph(netCheck.network, resolved.entry.front_man);
    const graphFail = graphCheck.findings.find((f) => f.severity === 'fail');
    if (graphFail) {
      this.eventLog.push({
        type: 'error',
        errorCode: graphFail.id,
        message: `${graphFail.title}: ${graphFail.evidence}`
      });
      return { ok: false, errorCode: graphFail.id, error: graphFail.title };
    }

    this.loadedManifest = manCheck.manifest;
    this.loadedNetwork = netCheck.network;
    this.frontMan = resolved.entry.front_man;
    this.eventLog.push({ type: 'load', origin, message: `Loaded ${networkName} (front_man: ${this.frontMan})` });

    return { ok: true, networkName };
  }

  async run(input: string, options: AdapterOptions = {}): Promise<RunResult> {
    const routerUsed = options.callerRouter || this.callerRouter;
    const contactedOrigins: string[] = [this.baseOrigin].filter(Boolean);

    if (!this.loadedNetwork || !this.loadedManifest) {
      return {
        ok: false,
        errorCode: 'TS-NOT-LOADED',
        error: 'No valid network loaded',
        routerUsed,
        forwardedSlyData: {},
        contactedOrigins
      };
    }

    // Router isolation: peer manifest llm_router MUST NOT replace callerRouter
    this.eventLog.push({
      type: 'router',
      routerUsed,
      message: `Using caller router ${routerUsed} (peer router ignored)`
    });

    // Filter sly_data by explicit allow.to_downstream.sly_data (deny by default)
    const frontAgent = this.loadedNetwork.tools.find((a) => a.name === this.frontMan);
    const allowedKeys = frontAgent?.allow?.to_downstream?.sly_data || [];
    const incomingSly = options.slyData || {};
    const forwardedSlyData: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (key !== '*' && Object.prototype.hasOwnProperty.call(incomingSly, key)) {
        forwardedSlyData[key] = incomingSly[key];
      }
    }
    this.eventLog.push({
      type: 'sly_data',
      forwardedSlyData,
      message: `Forwarded sly_data keys: [${Object.keys(forwardedSlyData).join(', ')}]`
    });

    // Execute bounded traversal from front_man
    const maxSteps = this.loadedNetwork.max_steps ?? 12;
    const agentMap = new Map(this.loadedNetwork.tools.map((a) => [a.name, a]));
    const queue: string[] = [this.frontMan];
    let steps = 0;

    while (queue.length > 0) {
      const currentName = queue.shift()!;
      steps++;
      if (steps > maxSteps) {
        this.eventLog.push({
          type: 'error',
          errorCode: 'TS-LIMIT-STEPS',
          message: `Execution stopped: exceeded max_steps (${maxSteps})`
        });
        return {
          ok: false,
          errorCode: 'TS-LIMIT-STEPS',
          error: `Exceeded max_steps (${maxSteps})`,
          routerUsed,
          forwardedSlyData,
          contactedOrigins
        };
      }

      const agent = agentMap.get(currentName);
      if (!agent) continue;

      this.eventLog.push({
        type: 'step',
        message: `Executed agent "${agent.name}" (step ${steps}/${maxSteps})`
      });

      for (const toolRef of agent.tools || []) {
        if (typeof toolRef === 'string' && /^https?:\/\//i.test(toolRef)) {
          const peerOrigin = new URL(toolRef).origin;
          const approved = options.consentHandler
            ? await options.consentHandler(peerOrigin, `Contact peer ${toolRef}`)
            : false;
          this.eventLog.push({
            type: 'consent',
            origin: peerOrigin,
            message: approved ? `Approved ${peerOrigin}` : `Denied ${peerOrigin}`
          });
          if (!approved) {
            this.eventLog.push({
              type: 'error',
              errorCode: 'TS-CONSENT-DENIED',
              origin: peerOrigin,
              message: `Third-party origin ${peerOrigin} denied by user`
            });
            return {
              ok: false,
              errorCode: 'TS-CONSENT-DENIED',
              error: `Denied origin ${peerOrigin}`,
              routerUsed,
              forwardedSlyData,
              contactedOrigins
            };
          }
          contactedOrigins.push(peerOrigin);
        } else if (typeof toolRef === 'string' && agentMap.has(toolRef)) {
          queue.push(toolRef);
        }
      }
    }

    // Keyless deterministic response (canaryKey never included)
    const output = `Completed "${this.frontMan}" for input (${input.length} chars) via ${routerUsed}.`;
    this.eventLog.push({ type: 'complete', message: output });

    return {
      ok: true,
      output,
      routerUsed,
      forwardedSlyData,
      contactedOrigins
    };
  }
}
