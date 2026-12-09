import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runCoachChatGraph } from '@/lib/ai/martialArtsGraph';
import { MartialArtsAnalysisSchema } from '@/types/analysis';

export const dynamic = 'force-dynamic';

const ChatRequestSchema = z.object({
  question: z.string().min(1, 'Vui lòng nhập câu hỏi.'),
  analysis: MartialArtsAnalysisSchema,
  rawObservation: z.string().optional().default(''),
  fileUri: z.string().optional(),
  fileMimeType: z.string().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .optional()
    .default([]),
  analysisMode: z.enum(['fast', 'deep']).optional().default('fast'),
  model: z.string().optional(),
  temperature: z.number().min(0).max(1).optional(),
  apiKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu hỏi đáp không hợp lệ.', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const {
      question,
      analysis,
      rawObservation,
      fileUri,
      fileMimeType,
      history,
      analysisMode,
      model,
      temperature,
      apiKey,
    } = parsed.data;

    const result = await runCoachChatGraph({
      question,
      analysis,
      rawObservation,
      fileUri,
      fileMimeType,
      history,
      analysisMode,
      modelName: model?.trim() || undefined,
      temperature,
      apiKeyOverride: apiKey?.trim() || undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[/api/chat] Error:', error);
    const message =
      error instanceof Error ? error.message : 'Lỗi khi xử lý câu hỏi với HLV AI.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
