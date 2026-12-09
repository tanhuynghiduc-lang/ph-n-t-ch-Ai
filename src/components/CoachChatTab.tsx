'use client';

import React, { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import type {
  AnalysisMode,
  ChatMessage,
  MartialArtsAnalysis,
} from '@/types/analysis';

interface CoachChatTabProps {
  analysis: MartialArtsAnalysis;
  rawObservation: string;
  fileUri?: string;
  fileMimeType?: string;
  analysisMode: AnalysisMode;
}

const SUGGESTED_QUESTIONS = [
  'Làm sao khống chế đòn nguy hiểm nhất trong video này?',
  'Phân tích chi tiết sai lầm phòng thủ lớn nhất và bài tập sửa?',
  'Nếu gặp đối thủ cao hơn dùng lối đánh như video thì nên áp sát thế nào?',
  'Xây dựng giáo án tập 15 phút khắc phục điểm yếu vừa phát hiện.',
];

export function CoachChatTab({
  analysis,
  rawObservation,
  fileUri,
  fileMimeType,
  analysisMode,
}: CoachChatTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Chào bạn! Tôi là Trợ lý Huấn luyện viên Võ thuật AI (LangGraph + Gemini). Hãy hỏi tôi bất kỳ điều gì về các đòn đánh, mốc thời gian hoặc cách khống chế đối thủ trong video vừa phân tích.',
      timestamp: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  async function sendQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed || isLoading) return;

    setError('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          analysis,
          rawObservation,
          fileUri,
          fileMimeType,
          analysisMode,
          history: nextMessages
            .filter((m) => m.id !== 'welcome')
            .slice(0, -1)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể nhận phản hồi từ HLV AI.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          timestamp: new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi kết nối khi hỏi đáp AI.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col rounded-2xl border border-arena-border bg-arena-card/70">
      <div className="flex items-center justify-between border-b border-arena-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-arena-cyan" />
          <h3 className="text-sm font-semibold text-white">
            Hỏi Đáp Chiến Thuật Với HLV AI (LangGraph Coach)
          </h3>
        </div>
        <span className="rounded-md bg-arena-bg px-2 py-0.5 text-[11px] text-slate-400">
          {analysisMode === 'deep' ? 'Phân tích sâu' : 'Phân tích nhanh'} •{' '}
          {fileUri ? 'Đã gắn ngữ cảnh Video Gemini' : 'Ngữ cảnh JSON phân tích'}
        </span>
      </div>

      {/* Quick Suggestions */}
      <div className="flex flex-wrap gap-2 border-b border-arena-border/60 bg-arena-bg/40 px-4 py-2.5">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isLoading}
            onClick={() => sendQuestion(q)}
            className="rounded-lg border border-arena-border bg-arena-card px-2.5 py-1 text-left text-xs text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-200 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 ${
              m.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {m.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div
              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-arena-crimson text-white'
                  : 'border border-arena-border bg-arena-surface text-slate-200'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.content}</div>
              <div className="mt-1 text-[10px] opacity-60">{m.timestamp}</div>
            </div>

            {m.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-500/20 text-red-300">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
            HLV AI đang phân tích câu hỏi...
          </div>
        )}
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-arena-border p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi về đòn đánh, cách phá thế hoặc bài tập đối kháng..."
          className="flex-1 rounded-xl border border-arena-border bg-arena-bg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Gửi
        </button>
      </form>
    </div>
  );
}
