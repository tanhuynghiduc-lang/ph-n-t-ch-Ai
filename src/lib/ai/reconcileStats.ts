import type { z } from 'zod';
import type {
  MartialArtsAnalysis,
  MartialArtsAnalysisSchema,
  TechniqueEvent,
} from '@/types/analysis';

export function parseTimestampToSeconds(ts: string): number {
  const parts = ts.trim().split(':').map((p) => Number(p));
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return Math.max(0, parts[0] * 60 + parts[1]);
  }
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  return 0;
}

function clamp(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function coerceRawAnalysisJson(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;

  const mapCategory = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('tay') || s.includes('đấm') || s.includes('punch')) return 'Đòn tay';
    if (s.includes('chân') || s.includes('đá') || s.includes('kick')) return 'Đòn chân';
    if (s.includes('gối') || s.includes('chỏ') || s.includes('knee') || s.includes('elbow')) return 'Đòn gối/chỏ';
    if (s.includes('vật') || s.includes('khóa') || s.includes('quật') || s.includes('grappl')) return 'Vật/Khóa';
    return 'Phòng thủ/Di chuyển';
  };

  const mapZone = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('đầu') || s.includes('mặt') || s.includes('head')) return 'Đầu';
    if (s.includes('thân') || s.includes('bụng') || s.includes('ngực') || s.includes('sườn') || s.includes('body')) return 'Thân';
    if (s.includes('chân') || s.includes('đùi') || s.includes('leg')) return 'Chân';
    return 'Khác';
  };

  const mapOutcome = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('trúng') || s.includes('land')) return 'Trúng đích';
    if (s.includes('chắn') || s.includes('đỡ') || s.includes('block')) return 'Bị chắn';
    if (s.includes('trượt') || s.includes('hụt') || s.includes('miss')) return 'Trượt';
    if (s.includes('phản') || s.includes('counter')) return 'Phản công';
    if (s.includes('khống') || s.includes('clinch') || s.includes('control')) return 'Khống chế';
    return 'Trúng đích';
  };

  const mapIntensity = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('rất cao')) return 'Rất cao';
    if (s.includes('cao')) return 'Cao';
    if (s.includes('thấp')) return 'Thấp';
    return 'Trung bình';
  };

  const mapSeverity = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('cao')) return 'Cao';
    if (s.includes('thấp')) return 'Thấp';
    return 'Trung bình';
  };

  const mapDifficulty = (v: unknown) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('nâng cao')) return 'Nâng cao';
    if (s.includes('cơ bản')) return 'Cơ bản';
    return 'Trung cấp';
  };

  const mapMartialArt = (): 'Vovinam' => 'Vovinam';

  if (obj.overview && typeof obj.overview === 'object') {
    const ov = obj.overview as Record<string, unknown>;
    ov.martialArtDetected = mapMartialArt();
    ov.intensityLevel = mapIntensity(ov.intensityLevel);
    ov.estimatedDurationSeconds = Number(ov.estimatedDurationSeconds) || 0;
  }

  if (Array.isArray(obj.techniques)) {
    obj.techniques = obj.techniques.map((t, idx) => {
      const item = (t && typeof t === 'object' ? { ...t } : {}) as Record<string, unknown>;
      item.id = String(item.id || `tech-${idx + 1}`);
      item.timestamp = String(item.timestamp || '00:00');
      item.timestampSeconds = Number(item.timestampSeconds) || parseTimestampToSeconds(item.timestamp as string);
      item.category = mapCategory(item.category);
      item.targetZone = mapZone(item.targetZone);
      item.outcome = mapOutcome(item.outcome);
      item.powerScore = clamp(Number(item.powerScore), 0, 10, 5);
      return item;
    });
  }

  if (Array.isArray(obj.fighters)) {
    obj.fighters = obj.fighters.map((f, idx) => {
      const item = (f && typeof f === 'object' ? { ...f } : {}) as Record<string, unknown>;
      item.id = String(item.id || `fighter-${idx + 1}`);
      const sideText = String(item.side || '').toLowerCase();
      item.side =
        sideText.includes('đối') || sideText.includes('opponent') || idx > 0
          ? 'Đối thủ'
          : 'Bản thân';
      item.strengths = Array.isArray(item.strengths)
        ? item.strengths.map((s) => String(s)).filter(Boolean)
        : [];
      item.weaknesses = Array.isArray(item.weaknesses)
        ? item.weaknesses.map((w) => String(w)).filter(Boolean)
        : [];
      item.dominantHandOrLeg = String(item.dominantHandOrLeg || '');
      item.totalStrikes = Number(item.totalStrikes) || 0;
      item.landedStrikes = Number(item.landedStrikes) || 0;
      item.accuracyPercent = Number(item.accuracyPercent) || 0;
      const attrs = (item.attributes && typeof item.attributes === 'object' ? { ...item.attributes } : {}) as Record<string, unknown>;
      item.attributes = {
        speed: clamp(Number(attrs.speed), 0, 100, 70),
        power: clamp(Number(attrs.power), 0, 100, 70),
        defense: clamp(Number(attrs.defense), 0, 100, 70),
        variety: clamp(Number(attrs.variety), 0, 100, 70),
        footwork: clamp(Number(attrs.footwork), 0, 100, 70),
        ringControl: clamp(Number(attrs.ringControl), 0, 100, 70),
      };
      return item;
    });
  }

  if (!obj.statistics || typeof obj.statistics !== 'object') {
    obj.statistics = {
      totalEvents: 0,
      overallAccuracyPercent: 0,
      byCategory: [],
      byZone: [],
      timelinePace: [],
    };
  }
  if (!Array.isArray(obj.vulnerabilities)) {
    obj.vulnerabilities = [];
  }
  if (!Array.isArray(obj.counterStrategies)) {
    obj.counterStrategies = [];
  }
  if (!Array.isArray(obj.fighters)) {
    obj.fighters = [];
  }

  if (obj.statistics && typeof obj.statistics === 'object') {
    const st = obj.statistics as Record<string, unknown>;
    if (Array.isArray(st.byZone)) {
      st.byZone = st.byZone.map((z) => {
        const item = (z && typeof z === 'object' ? { ...z } : {}) as Record<string, unknown>;
        item.zone = mapZone(item.zone);
        item.count = Number(item.count) || 0;
        return item;
      });
    }
    if (Array.isArray(st.timelinePace)) {
      st.timelinePace = st.timelinePace.map((p) => {
        const item = (p && typeof p === 'object' ? { ...p } : {}) as Record<string, unknown>;
        item.strikesAttempted = Number(item.strikesAttempted) || 0;
        item.strikesLanded = Number(item.strikesLanded) || 0;
        item.intensity = clamp(Number(item.intensity), 0, 100, 60);
        return item;
      });
    }
  }

  if (Array.isArray(obj.vulnerabilities)) {
    obj.vulnerabilities = obj.vulnerabilities.map((v, idx) => {
      const item = (v && typeof v === 'object' ? { ...v } : {}) as Record<string, unknown>;
      item.id = String(item.id || `vuln-${idx + 1}`);
      item.severity = mapSeverity(item.severity);
      return item;
    });
  }

  if (Array.isArray(obj.counterStrategies)) {
    obj.counterStrategies = obj.counterStrategies.map((c, idx) => {
      const item = (c && typeof c === 'object' ? { ...c } : {}) as Record<string, unknown>;
      item.id = String(item.id || `counter-${idx + 1}`);
      item.difficulty = mapDifficulty(item.difficulty);
      return item;
    });
  }

  return obj;
}

export function normalizeAnalysis(
  raw: z.input<typeof MartialArtsAnalysisSchema> | MartialArtsAnalysis,
): MartialArtsAnalysis {
  const techniques: TechniqueEvent[] = raw.techniques
    .map((t, idx) => ({
      ...t,
      id: t.id || `tech-${idx + 1}`,
      timestampSeconds:
        Number.isFinite(t.timestampSeconds) && t.timestampSeconds >= 0
          ? t.timestampSeconds
          : parseTimestampToSeconds(t.timestamp),
      powerScore: clamp(t.powerScore, 0, 10, 5),
    }))
    .sort((a, b) => a.timestampSeconds - b.timestampSeconds);

  const totalEvents = techniques.length;
  const landedCount = techniques.filter(
    (t) => t.outcome === 'Trúng đích' || t.outcome === 'Phản công' || t.outcome === 'Khống chế',
  ).length;

  const stats = raw.statistics ?? {
    totalEvents: 0,
    overallAccuracyPercent: 0,
    byCategory: [],
    byZone: [],
    timelinePace: [],
  };

  const computedAccuracy =
    totalEvents > 0
      ? Math.round((landedCount / totalEvents) * 100)
      : Math.round(stats.overallAccuracyPercent || 0);

  const categories = [
    'Đòn chân',
    'Đòn tay',
    'Phòng thủ/Di chuyển',
    'Đòn gối/chỏ',
    'Vật/Khóa',
  ] as const;

  const fighterAName = raw.fighters?.[0]?.name ?? 'Võ sĩ A';

  const byCategoryList = stats.byCategory ?? [];
  const byCategory =
    byCategoryList.length > 0
      ? byCategoryList
      : categories.map((cat) => {
          const matching = techniques.filter((t) => t.category === cat);
          const aCount = matching.filter((t) =>
            t.fighter.toLowerCase().includes(fighterAName.toLowerCase()) ||
            t.fighter.toLowerCase().includes('a') ||
            t.fighter.toLowerCase().includes('đỏ'),
          ).length;
          return {
            category: cat,
            fighterA: aCount,
            fighterB: Math.max(0, matching.length - aCount),
          };
        });

  const zones = ['Đầu', 'Thân', 'Chân', 'Khác'] as const;
  const byZoneList = stats.byZone ?? [];
  const byZone =
    byZoneList.length > 0
      ? byZoneList
      : zones.map((zone) => ({
          zone,
          count: techniques.filter((t) => t.targetZone === zone).length,
        }));

  const fighters = (raw.fighters ?? []).slice(0, 2).map((f, idx) => {
    const totalStrikes = f.totalStrikes ?? 0;
    const landedStrikes = f.landedStrikes ?? 0;
    const acc =
      totalStrikes > 0
        ? Math.min(100, Math.round((landedStrikes / totalStrikes) * 100))
        : Math.min(100, Math.max(0, Math.round(f.accuracyPercent || 0)));
    const attrs = f.attributes ?? {
      speed: 70,
      power: 70,
      defense: 70,
      variety: 70,
      footwork: 70,
      ringControl: 70,
    };
    return {
      ...f,
      id: f.id || `fighter-${idx + 1}`,
      side: f.side ?? (idx === 0 ? ('Bản thân' as const) : ('Đối thủ' as const)),
      strengths: f.strengths ?? [],
      weaknesses: f.weaknesses ?? [],
      totalStrikes,
      landedStrikes,
      dominantHandOrLeg: f.dominantHandOrLeg ?? '',
      accuracyPercent: acc,
      attributes: {
        speed: clamp(attrs.speed ?? 70, 0, 100, 70),
        power: clamp(attrs.power ?? 70, 0, 100, 70),
        defense: clamp(attrs.defense ?? 70, 0, 100, 70),
        variety: clamp(attrs.variety ?? 70, 0, 100, 70),
        footwork: clamp(attrs.footwork ?? 70, 0, 100, 70),
        ringControl: clamp(attrs.ringControl ?? 70, 0, 100, 70),
      },
    };
  });

  return {
    ...raw,
    fighters,
    techniques,
    statistics: {
      totalEvents: stats.totalEvents || totalEvents,
      overallAccuracyPercent: stats.overallAccuracyPercent || computedAccuracy,
      byCategory,
      byZone,
      timelinePace: stats.timelinePace ?? [],
    },
    vulnerabilities: raw.vulnerabilities ?? [],
    counterStrategies: raw.counterStrategies ?? [],
  };
}

export function analysisToMarkdown(analysis: MartialArtsAnalysis): string {
  const lines: string[] = [];
  lines.push(`# Báo Cáo Phân Tích Video Võ Thuật AI`);
  lines.push('');
  lines.push(`- **Môn võ:** ${analysis.overview.martialArtDetected}`);
  lines.push(`- **Hình thức:** ${analysis.overview.sessionType}`);
  lines.push(`- **Cường độ:** ${analysis.overview.intensityLevel}`);
  lines.push(`- **Tổng sự kiện ghi nhận:** ${analysis.statistics.totalEvents}`);
  lines.push(`- **Độ chính xác trung bình:** ${analysis.statistics.overallAccuracyPercent}%`);
  lines.push('');
  lines.push(`## Tổng Quan`);
  lines.push(analysis.overview.summary);
  lines.push('');
  lines.push(`## Điểm Mạnh & Điểm Yếu (Bản Thân & Đối Thủ)`);
  for (const f of analysis.fighters) {
    lines.push(`### ${f.side}: ${f.name} (${f.stance})`);
    if (f.dominantHandOrLeg) {
      lines.push(`- Sở trường: ${f.dominantHandOrLeg}`);
    }
    lines.push(`- Nhận xét chung: ${f.styleSummary}`);
    if (f.strengths.length > 0) {
      lines.push(`- **Điểm mạnh:**`);
      for (const s of f.strengths) {
        lines.push(`  + ${s}`);
      }
    }
    if (f.weaknesses.length > 0) {
      lines.push(`- **Điểm yếu:**`);
      for (const w of f.weaknesses) {
        lines.push(`  - ${w}`);
      }
    }
    lines.push('');
  }

  lines.push(`## Diễn Biến Đòn Đánh`);
  for (const t of analysis.techniques) {
    lines.push(
      `- **[${t.timestamp}] ${t.fighter}** — *${t.techniqueName}* (${t.category} → ${t.targetZone}) | Kết quả: **${t.outcome}** | Uy lực: ${t.powerScore}/10. ${t.technicalNote}`,
    );
  }
  lines.push('');

  lines.push(`## Sơ Hở Phát Hiện`);
  for (const v of analysis.vulnerabilities) {
    lines.push(`- **${v.weaknessTitle}** (${v.targetFighter} • Mức độ: ${v.severity} • Mốc: ${v.observedAt}): ${v.description}`);
  }
  lines.push('');

  lines.push(`## Chiến Thuật Khống Chế Đề Xuất`);
  for (const c of analysis.counterStrategies) {
    lines.push(`### ${c.title} (Độ khó: ${c.difficulty})`);
    lines.push(`- **Khắc chế:** ${c.countersTechnique} (${c.targetFighter})`);
    lines.push(`- **Cự ly & Góc:** ${c.distanceAndAngle}`);
    lines.push(`- **Các bước thực hiện:**`);
    c.executionSteps.forEach((s, i) => lines.push(`  ${i + 1}. ${s}`));
    lines.push(`- **Lưu ý rủi ro:** ${c.riskWarning}`);
    lines.push(`- **Bài tập đề xuất:** ${c.recommendedDrill}`);
    lines.push('');
  }

  return lines.join('\n');
}
