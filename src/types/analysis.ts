import { z } from 'zod';

export const TechniqueCategorySchema = z.enum([
  'Đòn tay',
  'Đòn chân',
  'Đòn gối/chỏ',
  'Vật/Khóa',
  'Phòng thủ/Di chuyển',
]);

export const TargetZoneSchema = z.enum(['Đầu', 'Thân', 'Chân', 'Khác']);

export const OutcomeSchema = z.enum([
  'Trúng đích',
  'Bị chắn',
  'Trượt',
  'Phản công',
  'Khống chế',
]);

export const TechniqueEventSchema = z.object({
  id: z.string(),
  timestamp: z.string().describe('Định dạng MM:SS, ví dụ 00:14'),
  timestampSeconds: z.number().describe('Số giây từ đầu video để tua phát'),
  fighter: z.string().describe('Võ sĩ thực hiện (ví dụ: Võ sĩ A / Góc Đỏ hoặc Võ sĩ B / Góc Xanh)'),
  techniqueName: z.string().describe('Tên đòn đánh cụ thể bằng tiếng Việt + thuật ngữ gốc nếu có'),
  category: TechniqueCategorySchema,
  targetZone: TargetZoneSchema,
  outcome: OutcomeSchema,
  powerScore: z.number().describe('Mức độ uy lực từ 0-10 (0 nếu chỉ phòng thủ/di chuyển)'),
  technicalNote: z.string().describe('Đánh giá tư thế, tốc độ, thăng bằng và sơ hở lộ ra'),
});

export const FighterProfileSchema = z.object({
  id: z.string(),
  side: z
    .enum(['Bản thân', 'Đối thủ'])
    .optional()
    .default('Bản thân')
    .describe('Vai trò trong video: Bản thân hoặc Đối thủ'),
  name: z.string(),
  stance: z.string().describe('Tư thế tấn/thủ trong Vovinam (ví dụ: Trung bình tấn, Tấn đinh chân trái trước...)'),
  styleSummary: z.string(),
  strengths: z
    .array(z.string())
    .default([])
    .describe('Các điểm mạnh kỹ thuật, tốc độ, nhịp độ quan sát được'),
  weaknesses: z
    .array(z.string())
    .default([])
    .describe('Các điểm yếu, sơ hở kỹ thuật cần khắc phục hoặc khai thác'),
  totalStrikes: z.number().default(0),
  landedStrikes: z.number().default(0),
  accuracyPercent: z.number().default(0),
  dominantHandOrLeg: z.string().default(''),
  attributes: z
    .object({
      speed: z.number().default(70),
      power: z.number().default(70),
      defense: z.number().default(70),
      variety: z.number().default(70),
      footwork: z.number().default(70),
      ringControl: z.number().default(70),
    })
    .optional()
    .default({
      speed: 70,
      power: 70,
      defense: 70,
      variety: 70,
      footwork: 70,
      ringControl: 70,
    }),
});

export const CategoryStatSchema = z.object({
  category: z.string(),
  fighterA: z.number(),
  fighterB: z.number(),
});

export const TimelinePaceSchema = z.object({
  interval: z.string().describe('Khoảng thời gian, ví dụ 00:00-00:15'),
  strikesAttempted: z.number(),
  strikesLanded: z.number(),
  intensity: z.number(),
});

export const VulnerabilitySchema = z.object({
  id: z.string(),
  targetFighter: z.string(),
  weaknessTitle: z.string(),
  observedAt: z.string().describe('Các mốc thời gian xuất hiện sơ hở'),
  severity: z.enum(['Cao', 'Trung bình', 'Thấp']),
  description: z.string(),
});

export const CounterStrategySchema = z.object({
  id: z.string(),
  title: z.string().describe('Tên chiến thuật / đòn khống chế'),
  countersTechnique: z.string().describe('Khắc chế đòn đánh hoặc thói quen nào'),
  targetFighter: z.string().describe('Áp dụng để khống chế võ sĩ nào'),
  difficulty: z.enum(['Cơ bản', 'Trung cấp', 'Nâng cao']),
  executionSteps: z.array(z.string()).describe('Các bước thực hiện tuần tự từ thủ, di chuyển đến phản công'),
  distanceAndAngle: z.string().describe('Cự ly và góc di chuyển tối ưu'),
  riskWarning: z.string().describe('Rủi ro cần tránh khi áp dụng'),
  recommendedDrill: z.string().describe('Bài tập luyện tập thực chiến'),
});

export const MartialArtsAnalysisSchema = z.object({
  overview: z.object({
    martialArtDetected: z
      .enum(['Vovinam'])
      .describe('Môn võ: Vovinam'),
    sessionType: z.string().describe('Đối kháng (Sparring/Thi đấu) hoặc Tập luyện/Đánh gió/Bao cát'),
    estimatedDurationSeconds: z.number(),
    intensityLevel: z.enum(['Thấp', 'Trung bình', 'Cao', 'Rất cao']),
    summary: z.string().describe('Tóm tắt diễn biến chính, nhịp độ và cục diện video'),
  }),
  fighters: z.array(FighterProfileSchema).default([]),
  techniques: z.array(TechniqueEventSchema),
  statistics: z
    .object({
      totalEvents: z.number().default(0),
      overallAccuracyPercent: z.number().default(0),
      byCategory: z.array(CategoryStatSchema).default([]),
      byZone: z
        .array(
          z.object({
            zone: TargetZoneSchema,
            count: z.number(),
          }),
        )
        .default([]),
      timelinePace: z.array(TimelinePaceSchema).default([]),
    })
    .optional()
    .default({
      totalEvents: 0,
      overallAccuracyPercent: 0,
      byCategory: [],
      byZone: [],
      timelinePace: [],
    }),
  vulnerabilities: z.array(VulnerabilitySchema).optional().default([]),
  counterStrategies: z.array(CounterStrategySchema).optional().default([]),
});

export type MartialArtsAnalysis = z.infer<typeof MartialArtsAnalysisSchema>;
export type TechniqueEvent = z.infer<typeof TechniqueEventSchema>;
export type CounterStrategy = z.infer<typeof CounterStrategySchema>;
export type FighterProfile = z.infer<typeof FighterProfileSchema>;
export type Vulnerability = z.infer<typeof VulnerabilitySchema>;

export type AnalysisMode = 'fast' | 'deep';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AnalyzeApiResponse {
  analysis: MartialArtsAnalysis;
  rawObservation: string;
  fileUri?: string;
  fileMimeType?: string;
  modelUsed: string;
  analyzedAt: string;
}
