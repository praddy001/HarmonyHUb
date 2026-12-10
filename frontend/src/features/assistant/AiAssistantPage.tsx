import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, MessageSquarePlus, Send, Sparkles, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { AIConversationItem } from '../../types';

export const AiAssistantPage: React.FC = () => {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [conversations, setConversations] = useState<AIConversationItem[]>([]);
  const [activeConv, setActiveConv] = useState<AIConversationItem | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    const res = await api.get('/ai/conversations');
    setConversations(res.data.conversations || []);
  }, []);

  useEffect(() => {
    Promise.all([api.get('/ai/status'), api.get('/ai/conversations')])
      .then(([statusRes, convRes]) => {
        setConfigured(Boolean(statusRes.data.configured));
        setConversations(convRes.data.conversations || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Unable to load AI Reflection Guide.')));
  }, []);

  const selectConversation = async (id: string) => {
    setError(null);
    const res = await api.get(`/ai/conversations/${id}`);
    setActiveConv(res.data.conversation);
  };

  const handleDeleteConversation = async (id: string) => {
    await api.delete(`/ai/conversations/${id}`);
    if (activeConv?.id === id) {
      setActiveConv(null);
    }
    await loadConversations();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await api.post('/ai/chat', {
        conversation_id: activeConv?.id || null,
        message: input.trim(),
      });
      const conv: AIConversationItem = res.data.conversation;
      const newMessages = [
        ...(activeConv?.messages || []),
        res.data.user_message,
        res.data.assistant_message,
      ];
      setActiveConv({ ...conv, messages: newMessages });
      setInput('');
      await loadConversations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not reach AI Reflection Assistant.'));
    } finally {
      setSending(false);
    }
  };

  const starterPrompts = [
    'Explain the difference between Self and Body with an engineering student example.',
    'How do I apply Trust (intention vs. competence) when a teammate misses a deadline?',
    'Help me analyze the stakeholders in a data-privacy dilemma without judging anyone.',
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">
          Guided Inquiry (Powered by Gemini via Backend)
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">AI Reflection Assistant</h1>
        <p className="mt-1 text-xs text-forest-600">
          Explore UHV concepts, practice ethical reasoning, and reflect thoughtfully. This assistant is educational—not counseling, therapy, or moral judgment.
        </p>
      </div>

      {configured === false && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Gemini API Credentials Not Configured</p>
            <p className="mt-0.5 text-xs">
              To activate live AI responses, set <code className="rounded bg-amber-100 px-1 py-0.5">GEMINI_API_KEY</code> in{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5">backend/.env</code> and restart the Flask server.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">{error}</div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <aside className="rounded-3xl border border-forest-100 bg-white p-4 shadow-card lg:col-span-4 space-y-3 h-fit">
          <button
            type="button"
            onClick={() => setActiveConv(null)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Reflection Session</span>
          </button>

          <div className="space-y-1.5 max-h-96 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="p-3 text-center text-xs text-forest-500">No saved conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition ${
                    activeConv?.id === c.id ? 'bg-forest-50 text-forest-900 font-semibold' : 'hover:bg-warmwhite text-forest-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectConversation(c.id)}
                    className="min-w-0 flex-1 truncate text-left"
                  >
                    {c.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteConversation(c.id)}
                    className="rounded p-1 text-forest-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Area */}
        <div className="flex min-h-[520px] flex-col justify-between rounded-3xl border border-forest-100 bg-white p-5 shadow-card lg:col-span-8">
          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {!activeConv?.messages || activeConv.messages.length === 0 ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tealcalm-50 text-tealcalm-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h2 className="mt-3 font-serif text-xl font-semibold text-forest-900">
                  Start a Reflective Dialogue
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-forest-600">
                  Ask about any UHV concept, relationship challenge, sustainability question, or IT ethical dilemma.
                </p>
                <div className="mt-5 flex flex-col gap-2 text-left max-w-lg mx-auto">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setInput(prompt)}
                      className="rounded-xl border border-forest-100 bg-warmwhite px-4 py-2.5 text-xs text-forest-700 transition hover:border-tealcalm-300 hover:bg-white"
                    >
                      "{prompt}"
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-forest-700 text-white'
                        : 'border border-forest-100 bg-warmwhite text-forest-800'
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="mt-4 flex gap-2 border-t border-forest-100 pt-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question or share a situation to reflect on..."
              disabled={sending}
              className="flex-1 rounded-xl border border-forest-200 bg-warmwhite px-4 py-2.5 text-sm focus:border-tealcalm-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-tealcalm-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-tealcalm-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{sending ? 'Thinking...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
