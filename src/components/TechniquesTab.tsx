'use client';

import React, { useMemo, useState } from 'react';
import {
  Clock,
  Crosshair,
  Filter,
  Flame,
  Play,
  Search,
} from 'lucide-react';
import type { TechniqueEvent } from '@/types/analysis';

interface TechniquesTabProps {
  techniques: TechniqueEvent[];
  onSeekTo: (seconds: number, techniqueId?: string) => void;
  currentTime?: number;
  selectedTechniqueId?: string | null;
  hasVideo?: boolean;
}

const OUTCOME_STYLE: Record<string, string> = {
  'Trúng đích': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'Phản công': 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  'Khống chế': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  'Bị chắn': 'border-slate-500/40 bg-slate-500/15 text-slate-300',
  Trượt: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export function TechniquesTab({
  techniques,
  onSeekTo,
  currentTime = 0,
  selectedTechniqueId = null,
  hasVideo = false,
}: TechniquesTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [outcomeFilter, setOutcomeFilter] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(techniques.map((t) => t.category))),
    [techniques],
  );

  const filtered = useMemo(() => {
    return techniques.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (outcomeFilter !== 'all' && t.outcome !== outcomeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          t.techniqueName.toLowerCase().includes(q) ||
          t.fighter.toLowerCase().includes(q) ||
          t.technicalNote.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [techniques, categoryFilter, outcomeFilter, search]);

  // Identify the active segment synced with current video playback time
  const activePlayingId = useMemo(() => {
    if (!hasVideo || techniques.length === 0) return null;
    let active: string | null = null;
    for (const t of techniques) {
      if (currentTime >= t.timestampSeconds - 0.3) {
        active = t.id;
      }
    }
    return active;
  }, [hasVideo, techniques, currentTime]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-3.5 py-2 text-xs text-cyan-200">
        <span className="flex items-center gap-2">
          <Play className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          {hasVideo
            ? 'Nhấn vào bất kỳ đòn đánh nào bên dưới để video nhảy và phát ngay tới đoạn đó.'
            : 'Tải video lên ở khung bên trái để có thể nhấn vào từng đòn đánh và tua video trực tiếp.'}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-arena-border bg-arena-card/70 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên đòn đánh, võ sĩ, nhận xét..."
            className="w-full rounded-lg border border-arena-border bg-arena-bg py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-arena-cyan focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">Tất cả nhóm đòn</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">Tất cả kết quả</option>
            <option value="Trúng đích">Trúng đích</option>
            <option value="Phản công">Phản công</option>
            <option value="Khống chế">Khống chế</option>
            <option value="Bị chắn">Bị chắn</option>
            <option value="Trượt">Trượt</option>
          </select>
        </div>
      </div>

      {/* Timeline List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-arena-border bg-arena-card/40 p-8 text-center text-sm text-slate-400">
            Không tìm thấy đòn đánh phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          filtered.map((item) => {
            const isFighterA =
              item.fighter.toLowerCase().includes('a') ||
              item.fighter.toLowerCase().includes('đỏ');
            const isActive =
              selectedTechniqueId === item.id || activePlayingId === item.id;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onSeekTo(item.timestampSeconds, item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSeekTo(item.timestampSeconds, item.id);
                  }
                }}
                title={`Nhấn để phát video từ mốc ${item.timestamp}`}
                className={`group cursor-pointer rounded-xl border p-4 text-left transition ${
                  isActive
                    ? 'border-cyan-400 bg-cyan-950/25 shadow-lg shadow-cyan-500/10'
                    : 'border-arena-border bg-arena-card/80 hover:border-cyan-500/50 hover:bg-arena-card'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                          : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300 group-hover:bg-cyan-500/25'
                      }`}
                    >
                      {isActive ? (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {item.timestamp}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            isFighterA
                              ? 'bg-red-500/15 text-red-300'
                              : 'bg-sky-500/15 text-sky-300'
                          }`}
                        >
                          {item.fighter}
                        </span>
                        <h3 className="text-sm font-semibold text-white group-hover:text-cyan-200">
                          {item.techniqueName}
                        </h3>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="rounded bg-arena-bg px-2 py-0.5 text-slate-300">
                          {item.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-arena-bg px-2 py-0.5 text-slate-300">
                          <Crosshair className="h-3 w-3 text-slate-400" />
                          Mục tiêu: {item.targetZone}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-arena-bg px-2 py-0.5 text-amber-300">
                          <Flame className="h-3 w-3" />
                          Uy lực: {item.powerScore}/10
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="hidden items-center gap-1 rounded-md bg-cyan-500/10 px-2 py-1 text-[11px] font-medium text-cyan-300 group-hover:inline-flex">
                      <Play className="h-3 w-3 fill-current" />
                      Phát đoạn này
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        OUTCOME_STYLE[item.outcome] ||
                        'border-slate-600 bg-slate-800 text-slate-200'
                      }`}
                    >
                      {item.outcome}
                    </span>
                  </div>
                </div>

                <p className="mt-3 border-t border-arena-border/70 pt-2.5 text-xs leading-relaxed text-slate-300">
                  {item.technicalNote}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
