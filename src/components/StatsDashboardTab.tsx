'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Award, Target, Zap } from 'lucide-react';
import type { MartialArtsAnalysis } from '@/types/analysis';

interface StatsDashboardTabProps {
  analysis: MartialArtsAnalysis;
}

const ZONE_COLORS = ['#ef4444', '#f59e0b', '#06b6d4', '#8b5cf6'];

export function StatsDashboardTab({ analysis }: StatsDashboardTabProps) {
  const fighterA = analysis.fighters[0];
  const fighterB = analysis.fighters[1];

  const radarData = fighterA
    ? [
        {
          metric: 'Tốc độ',
          A: fighterA.attributes.speed,
          B: fighterB?.attributes.speed ?? 0,
        },
        {
          metric: 'Sức mạnh',
          A: fighterA.attributes.power,
          B: fighterB?.attributes.power ?? 0,
        },
        {
          metric: 'Phòng thủ',
          A: fighterA.attributes.defense,
          B: fighterB?.attributes.defense ?? 0,
        },
        {
          metric: 'Đa dạng',
          A: fighterA.attributes.variety,
          B: fighterB?.attributes.variety ?? 0,
        },
        {
          metric: 'Di chuyển',
          A: fighterA.attributes.footwork,
          B: fighterB?.attributes.footwork ?? 0,
        },
        {
          metric: 'Kiểm soát',
          A: fighterA.attributes.ringControl,
          B: fighterB?.attributes.ringControl ?? 0,
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tổng tình huống</span>
            <Activity className="h-4 w-4 text-arena-cyan" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {analysis.statistics.totalEvents}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Cường độ: {analysis.overview.intensityLevel}
          </p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Độ chính xác chung</span>
            <Target className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {analysis.statistics.overallAccuracyPercent}%
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Tỉ lệ đòn hiệu quả
          </p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sơ hở phát hiện</span>
            <Zap className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-400">
            {analysis.vulnerabilities.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Điểm yếu khai thác được
          </p>
        </div>

        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Phương án khống chế</span>
            <Award className="h-4 w-4 text-arena-crimson" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-400">
            {analysis.counterStrategies.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Chiến thuật đối kháng
          </p>
        </div>
      </div>

      {/* Fighter Profile Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {analysis.fighters.map((f, idx) => (
          <div
            key={f.id}
            className={`rounded-xl border p-4 ${
              idx === 0
                ? 'border-red-500/30 bg-red-950/15'
                : 'border-sky-500/30 bg-sky-950/15'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">{f.name}</h3>
              <span className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-xs text-slate-200">
                {f.stance}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {f.styleSummary}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-black/30 p-2.5 text-center">
              <div>
                <p className="text-[11px] text-slate-400">Tung ra</p>
                <p className="text-base font-semibold text-white">
                  {f.totalStrikes}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Trúng đích</p>
                <p className="text-base font-semibold text-emerald-400">
                  {f.landedStrikes}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Chính xác</p>
                <p className="text-base font-semibold text-amber-400">
                  {f.accuracyPercent}%
                </p>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-400">
              <span className="font-medium text-slate-200">Sở trường:</span>{' '}
              {f.dominantHandOrLeg}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Bar Chart: Strikes by Category */}
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <h4 className="mb-3 text-sm font-semibold text-white">
            Phân Bố Nhóm Đòn Đánh
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.statistics.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#23293a" />
                <XAxis
                  dataKey="category"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10131c',
                    border: '1px solid #23293a',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="fighterA"
                  name={fighterA?.name || 'Võ sĩ A'}
                  fill="#ef4444"
                  radius={[4, 4, 0, 0]}
                />
                {fighterB && (
                  <Bar
                    dataKey="fighterB"
                    name={fighterB.name}
                    fill="#06b6d4"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart: Fighter Attributes */}
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <h4 className="mb-3 text-sm font-semibold text-white">
            Biểu Đồ Năng Lực Chiến Đấu (0-100)
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#2b3347" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                />
                <Radar
                  name={fighterA?.name || 'Võ sĩ A'}
                  dataKey="A"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.35}
                />
                {fighterB && (
                  <Radar
                    name={fighterB.name}
                    dataKey="B"
                    stroke="#06b6d4"
                    fill="#06b6d4"
                    fillOpacity={0.3}
                  />
                )}
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10131c',
                    border: '1px solid #23293a',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Target Zones */}
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <h4 className="mb-3 text-sm font-semibold text-white">
            Vùng Mục Tiêu Tấn Công
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analysis.statistics.byZone}
                  dataKey="count"
                  nameKey="zone"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={4}
                >
                  {analysis.statistics.byZone.map((entry, idx) => (
                    <Cell
                      key={entry.zone}
                      fill={ZONE_COLORS[idx % ZONE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10131c',
                    border: '1px solid #23293a',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Area Chart: Timeline Tempo */}
        <div className="rounded-xl border border-arena-border bg-arena-card/80 p-4">
          <h4 className="mb-3 text-sm font-semibold text-white">
            Nhịp Độ & Hiệu Quả Theo Thời Gian
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analysis.statistics.timelinePace}>
                <CartesianGrid strokeDasharray="3 3" stroke="#23293a" />
                <XAxis
                  dataKey="interval"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10131c',
                    border: '1px solid #23293a',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="strikesAttempted"
                  name="Đòn tung ra"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.25}
                />
                <Area
                  type="monotone"
                  dataKey="strikesLanded"
                  name="Đòn trúng đích"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
