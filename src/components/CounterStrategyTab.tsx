'use client';

import React from 'react';
import {
  AlertTriangle,
  Compass,
  Dumbbell,
  ShieldAlert,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import type { CounterStrategy, Vulnerability } from '@/types/analysis';

interface CounterStrategyTabProps {
  vulnerabilities: Vulnerability[];
  counterStrategies: CounterStrategy[];
}

const SEVERITY_BADGE: Record<string, string> = {
  Cao: 'border-red-500/40 bg-red-500/15 text-red-300',
  'Trung bình': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Thấp: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
};

const DIFFICULTY_BADGE: Record<string, string> = {
  'Cơ bản': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'Trung cấp': 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  'Nâng cao': 'border-purple-500/40 bg-purple-500/15 text-purple-300',
};

export function CounterStrategyTab({
  vulnerabilities,
  counterStrategies,
}: CounterStrategyTabProps) {
  return (
    <div className="space-y-6">
      {/* Vulnerabilities Section */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Sơ Hở Kỹ Thuật Phát Hiện Trong Video
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {vulnerabilities.map((v) => (
            <div
              key={v.id}
              className="rounded-xl border border-amber-500/25 bg-arena-card/85 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-amber-300">
                    {v.targetFighter} • Mốc {v.observedAt}
                  </span>
                  <h4 className="mt-0.5 text-sm font-semibold text-white">
                    {v.weaknessTitle}
                  </h4>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    SEVERITY_BADGE[v.severity] || SEVERITY_BADGE['Trung bình']
                  }`}
                >
                  Mức {v.severity}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {v.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Counter-Strategies Section */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Swords className="h-5 w-5 text-arena-crimson" />
          <h3 className="text-base font-semibold text-white">
            Chiến Thuật Khống Chế & Phản Công Thực Chiến
          </h3>
        </div>

        <div className="space-y-4">
          {counterStrategies.map((c, idx) => (
            <div
              key={c.id}
              className="rounded-2xl border border-arena-border bg-gradient-to-br from-arena-card to-arena-surface p-5 shadow-lg"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-arena-crimson/20 text-xs font-bold text-arena-crimson">
                      {idx + 1}
                    </span>
                    <h4 className="text-base font-bold text-white">
                      {c.title}
                    </h4>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    <span className="text-slate-200 font-medium">Khắc chế:</span>{' '}
                    {c.countersTechnique} •{' '}
                    <span className="text-cyan-300">{c.targetFighter}</span>
                  </p>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                    DIFFICULTY_BADGE[c.difficulty] || DIFFICULTY_BADGE['Trung cấp']
                  }`}
                >
                  {c.difficulty}
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-arena-border/70 bg-black/25 p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Các bước thực hiện khống chế
                </p>
                <ol className="space-y-2">
                  {c.executionSteps.map((step, sIdx) => (
                    <li
                      key={sIdx}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                        {sIdx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-arena-border/60 bg-arena-bg/70 p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                    <Compass className="h-3.5 w-3.5" />
                    Cự ly & Góc di chuyển
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {c.distanceAndAngle}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Lưu ý rủi ro
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {c.riskWarning}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Dumbbell className="h-3.5 w-3.5" />
                    Bài tập luyện (Drill)
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {c.recommendedDrill}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
