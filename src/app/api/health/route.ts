import { NextResponse } from 'next/server';
import {
  getDeepGeminiModel,
  getFastGeminiModel,
} from '@/lib/ai/martialArtsGraph';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    hasEnvKey: Boolean(process.env.GEMINI_API_KEY),
    fastModel: getFastGeminiModel(),
    deepModel: getDeepGeminiModel(),
  });
}
