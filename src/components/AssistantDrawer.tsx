import React, { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STARTER_QUESTIONS = [
  'Which engineering departments are offered at PVPSIT?',
  'Where is PVPSIT located and who sponsors the institute?',
  'How do students view attendance, marks, and assignments?',
];

export const AssistantDrawer: React.FC<AssistantDrawerProps> = ({ open, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Welcome to the PVPSIT College Connection Assistant. Ask about PVPSIT institutional details, academic departments, campus events, or how to use the Student, Faculty, and Admin portals.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await apiRequest<{ answer: string }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6),
        }),
      });
      setMessages([...nextHistory, { role: 'assistant', content: res.answer }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Campus Assistant right now.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#071327]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="PVPSIT Campus Assistant"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white border-l border-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B1F3A] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E40AF] text-[#FDE68A]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold leading-tight">
                PVPSIT Campus Assistant
              </h2>
              <p className="text-xs text-slate-300">
                Grounded in verified institutional records
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close assistant"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-xs text-slate-600">
          Official policies & cutoffs must always be verified on{' '}
          <span className="font-medium text-[#0B1F3A]">pvpsiddhartha.ac.in</span>.
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <span className="mb-1 text-[11px] font-medium text-slate-500">
                {msg.role === 'user' ? 'You' : 'PVPSIT Assistant'}
              </span>
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#1E40AF] text-white'
                    : 'border border-slate-200 bg-[#F8FAFC] text-slate-800'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                Thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {messages.length <= 1 && (
            <div className="pt-2">
              <p className="mb-2 text-xs font-medium text-slate-500">
                Suggested institutional queries
              </p>
              <div className="space-y-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:border-[#1E40AF] hover:text-[#1E40AF] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="border-t border-slate-200 bg-white p-4"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about PVPSIT departments, portals, or events..."
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
