import React, { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { ModeBadge, ModuleHeader } from '../components/ModuleLayout';

const STARTERS = [
  'What is the minimum curing period for an M25 RCC slab?',
  'Mandatory PPE and guardrail height for 3rd-floor scaffolding?',
  'How do I prevent honeycombing in column concrete pours?',
];

export default function ConstructionChatbot() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'ConstructAI Technical Assistant online. Ask about IS codes, concrete mix ratios, curing, scaffolding, or site QA/QC.',
      suggestions: STARTERS,
      references: [],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [lastMeta, setLastMeta] = useState(null);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? query).trim();
    if (!clean || loading) return;

    const userTurn = { role: 'user', text: clean };
    const nextHistory = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, userTurn]);
    if (textToSend === undefined) setQuery('');
    setLoading(true);

    try {
      const res = await api.post('/api/chatbot', {
        query: clean,
        history: nextHistory.slice(-6),
      });
      setLastMeta(res.data);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.reply,
          suggestions: res.data.action_suggestions || [],
          references: res.data.references || [],
          ai_mode: res.data.ai_mode,
          model_used: res.data.model_used,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: extractErrorMessage(err),
          suggestions: [],
          references: [],
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ch-section-compact">
      <div className="ch-container">
        <ModuleHeader
          tag="FEATURE 06 // CONVERSATIONAL ASSISTANT"
          title="Construction Chatbot"
          subtitle="Domain-tuned technical assistant for rapid field queries, IS/OSHA code lookups, and procedural advice."
          data={lastMeta}
          filenameBase="constructai-chat-transcript"
          markdownBuilder={() =>
            messages.map((m) => `### ${m.role.toUpperCase()}\n${m.text}`).join('\n\n')
          }
        />

        <div className="ch-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              minHeight: 360,
              maxHeight: 520,
              overflowY: 'auto',
              paddingRight: 4,
            }}
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '82%',
                    backgroundColor: isUser ? 'var(--ch-primary)' : 'var(--ch-surface-elevated)',
                    color: isUser ? 'var(--ch-on-primary)' : 'var(--ch-ink)',
                    border: isUser ? 'none' : '1px solid var(--ch-hairline-strong)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '14px 18px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      opacity: 0.75,
                    }}
                  >
                    <span>{isUser ? 'Site Engineer' : 'ConstructAI'}</span>
                    {!isUser && msg.ai_mode && <ModeBadge aiMode={msg.ai_mode} modelUsed={msg.model_used} />}
                  </div>

                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{msg.text}</div>

                  {!isUser && msg.references?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {msg.references.map((ref, rIdx) => (
                        <span key={rIdx} className="ch-badge-pill ch-mono" style={{ fontSize: 11 }}>
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}

                  {!isUser && msg.suggestions?.length > 0 && (
                    <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                      {msg.suggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          className="ch-btn ch-btn-secondary ch-btn-sm"
                          onClick={() => sendMessage(sug)}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {loading && (
              <div style={{ color: 'var(--ch-primary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                Querying ConstructAI reasoning engine...
              </div>
            )}
          </div>

          <form
            className="no-print"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              display: 'flex',
              gap: 10,
              paddingTop: 14,
              borderTop: '1px solid var(--ch-hairline)',
            }}
          >
            <input
              className="ch-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a technical construction question..."
            />
            <button type="submit" className="ch-btn ch-btn-primary" disabled={loading || !query.trim()}>
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
