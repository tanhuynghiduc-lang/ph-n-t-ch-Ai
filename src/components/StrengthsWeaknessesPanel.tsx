'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Shield,
  Swords,
  User,
} from 'lucide-react';
import type { FighterProfile } from '@/types/analysis';

interface StrengthsWeaknessesPanelProps {
  fighters: FighterProfile[];
}

export function StrengthsWeaknessesPanel({
  fighters,
}: StrengthsWeaknessesPanelProps) {
  if (!fighters || fighters.length === 0) {
    return (
      <div className="rounded-xl border border-arena-border bg-arena-card/40 p-8 text-center text-sm text-slate-400">
        Chưa có dữ liệu phân tích điểm mạnh và điểm yếu cho video này.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 text-xs text-emerald-200">
        So sánh chi tiết <strong>Điểm mạnh</strong> cần phát huy/dè chừng và{' '}
        <strong>Điểm yếu</strong> cần khắc phục hoặc khai thác của cả{' '}
        <strong>Bản thân</strong> lẫn <strong>Đối thủ</strong>.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fighters.map((fighter, idx) => {
          const isSelf = fighter.side === 'Bản thân' || (fighter.side !== 'Đối thủ' && idx === 0);

          return (
            <div
              key={fighter.id || idx}
              className={`flex flex-col rounded-2xl border p-4 shadow-lg ${
                isSelf
                  ? 'border-cyan-500/40 bg-gradient-to-b from-cyan-950/25 to-arena-card/90'
                  : 'border-rose-500/40 bg-gradient-to-b from-rose-950/25 to-arena-card/90'
              }`}
            >
              {/* Fighter Header */}
              <div className="border-b border-arena-border/80 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                      isSelf
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {isSelf ? (
                      <User className="h-3.5 w-3.5" />
                    ) : (
                      <Swords className="h-3.5 w-3.5" />
                    )}
                    {isSelf ? 'Bản thân' : 'Đối thủ'}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-md bg-arena-bg/80 px-2 py-0.5 text-[11px] text-slate-300">
                    <Shield className="h-3 w-3 text-slate-400" />
                    {fighter.stance}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-white">
                  {fighter.name}
                </h3>
                {fighter.dominantHandOrLeg && (
                  <p className="mt-0.5 text-xs text-amber-300">
                    Sở trường: {fighter.dominantHandOrLeg}
                  </p>
                )}
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {fighter.styleSummary}
                </p>
              </div>

              {/* Strengths */}
              <div className="mt-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Điểm mạnh ({fighter.strengths.length})
                </h4>
                {fighter.strengths.length > 0 ? (
                  <ul className="space-y-2">
                    {fighter.strengths.map((item, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs leading-relaxed text-slate-200"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    Chưa ghi nhận điểm mạnh nổi bật.
                  </p>
                )}
              </div>

              {/* Weaknesses */}
              <div className="mt-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  {isSelf ? 'Điểm yếu cần khắc phục' : 'Điểm yếu dễ khai thác'} (
                  {fighter.weaknesses.length})
                </h4>
                {fighter.weaknesses.length > 0 ? (
                  <ul className="space-y-2">
                    {fighter.weaknesses.map((item, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs leading-relaxed text-slate-200"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    Chưa ghi nhận sơ hở rõ rệt.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
