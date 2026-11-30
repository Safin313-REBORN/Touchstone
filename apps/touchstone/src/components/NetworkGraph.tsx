import React from 'react';
import type { GraphAnalysis } from '@touchstone/core';

interface NetworkGraphProps {
  graph?: GraphAnalysis;
  networkName: string;
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({ graph, networkName }) => {
  if (!graph) return null;

  const nodes = new Set<string>();
  if (graph.frontMan) nodes.add(graph.frontMan);
  for (const c of graph.cycles) {
    for (const n of c) nodes.add(n);
  }
  for (const m of graph.missingAgents) {
    nodes.add(m.caller);
    nodes.add(m.target);
  }
  for (const u of graph.unreachableAgents) {
    nodes.add(u);
  }

  const nodeList = Array.from(nodes).slice(0, 10);
  const cycleNodes = new Set(graph.cycles.flat());
  const missingSet = new Set(graph.missingAgents.map((m) => m.target));

  return (
    <section
      style={{
        padding: '14px 16px',
        borderRadius: 16,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.14)',
        marginBottom: 16
      }}
      aria-label={`Network topology for ${networkName}`}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <span className="eyebrow" style={{ margin: 0 }}>Topology · depth {graph.maxDepth} · fan-out {graph.maxFanOut}</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {graph.cycles.length > 0 && <span className="tag bad">{graph.cycles.length} cycle</span>}
          {graph.externalPeers.length > 0 && <span className="tag info">{graph.externalPeers.length} peer(s)</span>}
          {graph.mcpServers.length > 0 && <span className="tag info">{graph.mcpServers.length} MCP</span>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {nodeList.map((name, idx) => {
          const isFront = name === graph.frontMan;
          const inCycle = cycleNodes.has(name);
          const isMissing = missingSet.has(name);
          const border = inCycle || isMissing
            ? 'var(--rose)'
            : isFront
              ? 'var(--brass)'
              : 'rgba(255,255,255,0.28)';
          return (
            <React.Fragment key={name}>
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 12,
                  border: `1.5px solid ${border}`,
                  background: isFront ? 'rgba(201,162,75,0.14)' : 'rgba(11,13,16,0.65)',
                  fontSize: 12
                }}
              >
                <span className="mono">{name}</span>
                {isFront && <span style={{ marginLeft: 6, color: 'var(--brass)', fontSize: 10 }}>FRONT</span>}
                {inCycle && <span style={{ marginLeft: 6, color: 'var(--rose)', fontSize: 10 }}>CYCLE</span>}
                {isMissing && <span style={{ marginLeft: 6, color: 'var(--rose)', fontSize: 10 }}>MISSING</span>}
              </div>
              {idx < nodeList.length - 1 && (
                <span aria-hidden="true" style={{ color: 'var(--text-60)', fontSize: 14 }}>→</span>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <figcaption style={{ marginTop: 10, fontSize: 12, color: 'var(--text-60)' }}>
        Figure: Internal agent delegation graph for {networkName} (front agent highlighted in brass; cycles/missing in rose).
      </figcaption>
    </section>
  );
};
