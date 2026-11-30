import React, { useEffect, useRef, useState } from 'react';
import type { GraphAnalysis, PassportReport } from '@touchstone/core';
import type { RouteId } from '../lib/routes';
import type { ByokProfile } from '../lib/runtimeClient';
import {
  runSiteAgentTurn,
  STARTER_PROMPTS,
  type ChatAction,
  type SiteChatMessage
} from '../lib/siteChatbotAgent';

export interface AgentChatbotProps {
  open: boolean;
  onClose: () => void;
  currentRoute: RouteId;
  report?: PassportReport;
  graph?: GraphAnalysis;
  byok: ByokProfile;
  onNavigate: (route: RouteId) => void;
  onStartAudit: (url: string) => void;
}

function renderFormattedText(text: string): React.ReactNode {
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs.map((para, pIdx) => {
    const lines = para.split('\n');
    return (
      <p key={pIdx} style={{ margin: pIdx === 0 ? 0 : '8px 0 0', lineHeight: 1.55 }}>
        {lines.map((line, lIdx) => {
          const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
          return (
            <React.Fragment key={lIdx}>
              {lIdx > 0 && <br />}
              {tokens.map((tok, tIdx) => {
                if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
                  return <strong key={tIdx}>{tok.slice(2, -2)}</strong>;
                }
                if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
                  return (
                    <code
                      key={tIdx}
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '0.86em',
                        padding: '1px 5px',
                        borderRadius: 6,
                        background: 'rgba(91, 140, 255, 0.16)',
                        border: '1px solid rgba(91, 140, 255, 0.28)'
                      }}
                    >
                      {tok.slice(1, -1)}
                    </code>
                  );
                }
                return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
              })}
            </React.Fragment>
          );
        })}
      </p>
    );
  });
}

const INITIAL_MESSAGE: SiteChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text:
    "Hi! I'm **Touchstone AI**, your agentic guide trained on the entire Touchstone website, MVP Profile 0.2 spec rules, 18 threat signatures, and the 9-fixture Runtime Gauntlet.\n\nAsk me anything about how Touchstone works, specific rule IDs (like `TS-GRAPH-001`), APIs/MCP, or your active audit.",
  toolsUsed: ['site_knowledge_ready'],
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export const AgentChatbot: React.FC<AgentChatbotProps> = ({
  open,
  onClose,
  currentRoute,
  report,
  graph,
  byok,
  onNavigate,
  onStartAudit
}) => {
  const [messages, setMessages] = useState<SiteChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [activePhase, setActivePhase] = useState('Planning tool calls…');
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking, open]);

  if (!open) return null;

  const sendPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || thinking) return;

    const userMsg: SiteChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    setActivePhase('Querying site knowledge & spec rules…');

    try {
      await new Promise((r) => setTimeout(r, 180));
      setActivePhase(
        byok.mode === 'byok' && byok.apiKey
          ? `Synthesizing via ${byok.model || 'BYOK model'}…`
          : 'Synthesizing grounded response…'
      );

      const reply = await runSiteAgentTurn(trimmed, {
        currentRoute,
        report,
        graph,
        byok
      });

      const botMsg: SiteChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        toolsUsed: reply.toolsUsed,
        trace: reply.trace,
        actions: reply.actions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setThinking(false);
    }
  };

  const handleAction = (action: ChatAction) => {
    if (action.type === 'navigate') {
      onNavigate(action.route);
      onClose();
    } else if (action.type === 'audit') {
      onStartAudit(action.url);
      onClose();
    }
  };

  const modeLabel =
    byok.mode === 'byok' && byok.apiKey
      ? `AGENT · BYOK (${byok.model || 'LLM'})`
      : 'AGENT · RAG + SPEC 0.2';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Touchstone Agentic Assistant"
      className="glass no-print"
      style={{
        position: 'fixed',
        bottom: 20,
        right: 12,
        zIndex: 520,
        width: 'min(420px, calc(100vw - 24px))',
        height: 'min(610px, calc(100vh - 90px))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 24,
        border: '1px solid rgba(91, 140, 255, 0.35)',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)'
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              borderRadius: 12,
              background: 'linear-gradient(135deg, rgba(60, 203, 154, 0.28), rgba(91, 140, 255, 0.32))',
              border: '1px solid rgba(60, 203, 154, 0.5)',
              display: 'grid',
              placeItems: 'center',
              fontSize: 16,
              flexShrink: 0
            }}
          >
            ✦
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-100)' }}>
              Touchstone AI
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontFamily: "'JetBrains Mono', monospace",
                color: 'var(--mint)'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: 'var(--mint)',
                  boxShadow: '0 0 8px var(--mint)'
                }}
              />
              <span>{modeLabel}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn"
            aria-label="Reset chat conversation"
            onClick={() => setMessages([INITIAL_MESSAGE])}
            style={{ minHeight: 36, padding: '0 10px', fontSize: 12 }}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn"
            aria-label="Close Touchstone AI chatbot"
            onClick={onClose}
            style={{ minWidth: 36, minHeight: 36, padding: '0 10px', fontSize: 14 }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '90%',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div
              style={{
                padding: '11px 14px',
                borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                background:
                  m.role === 'user'
                    ? 'linear-gradient(135deg, rgba(91, 140, 255, 0.34), rgba(60, 203, 154, 0.24))'
                    : 'rgba(255, 255, 255, 0.06)',
                border:
                  m.role === 'user'
                    ? '1px solid rgba(91, 140, 255, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                fontSize: 13.5,
                color: 'var(--text-100)',
                overflowWrap: 'anywhere'
              }}
            >
              {renderFormattedText(m.text)}
            </div>

            {/* Agent Tool Trace */}
            {m.role === 'assistant' && m.trace && m.trace.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => setExpandedTraceId(expandedTraceId === m.id ? null : m.id)}
                  style={{
                    alignSelf: 'flex-start',
                    background: 'transparent',
                    border: 'none',
                    padding: '2px 0',
                    color: 'var(--text-60)',
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    cursor: 'pointer'
                  }}
                >
                  {expandedTraceId === m.id ? '▾' : '▸'} {m.trace.length} agent tool
                  {m.trace.length > 1 ? 's' : ''} invoked
                </button>
                {expandedTraceId === m.id && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(11, 13, 16, 0.55)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      fontSize: 11,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: 'var(--text-78)',
                      display: 'grid',
                      gap: 4
                    }}
                  >
                    {m.trace.map((t, idx) => (
                      <div key={idx}>
                        <span style={{ color: 'var(--mint)' }}>{t.tool}</span> — {t.detail} (
                        {t.durationMs}ms)
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Chips */}
            {m.role === 'assistant' && m.actions && m.actions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {m.actions.map((act, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAction(act)}
                    style={{
                      minHeight: 34,
                      padding: '4px 12px',
                      borderRadius: 999,
                      border: '1px solid rgba(60, 203, 154, 0.45)',
                      background: 'rgba(60, 203, 154, 0.14)',
                      color: 'var(--text-100)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {act.label} →
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Thinking indicator */}
        {thinking && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 14px',
              borderRadius: 16,
              background: 'rgba(91, 140, 255, 0.12)',
              border: '1px solid rgba(91, 140, 255, 0.3)',
              fontSize: 12,
              fontFamily: "'JetBrains Mono', monospace",
              color: 'var(--sky)'
            }}
          >
            ⚡ {activePhase}
          </div>
        )}

        {/* Starter Prompts */}
        {messages.length <= 1 && !thinking && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendPrompt(prompt)}
                style={{
                  minHeight: 36,
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-78)',
                  fontSize: 12,
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        style={{
          padding: '12px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          display: 'flex',
          gap: 8,
          alignItems: 'center'
        }}
      >
        <label htmlFor="touchstone-agent-chat-input" className="sr-only">
          Ask Touchstone AI a question
        </label>
        <input
          ref={inputRef}
          id="touchstone-agent-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about Touchstone…"
          disabled={thinking}
          style={{
            flex: 1,
            minHeight: 44,
            padding: '0 14px',
            borderRadius: 14,
            border: '1px solid rgba(255, 255, 255, 0.22)',
            background: 'rgba(11, 13, 16, 0.55)',
            color: '#FFFFFF',
            fontSize: 14
          }}
        />
        <button
          type="submit"
          className="btn white"
          disabled={thinking || !input.trim()}
          aria-label="Send message"
          style={{ minWidth: 44, minHeight: 44, padding: '0 16px', fontSize: 13 }}
        >
          Send
        </button>
      </form>
    </div>
  );
};
