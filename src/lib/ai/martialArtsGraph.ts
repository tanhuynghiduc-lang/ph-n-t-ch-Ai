import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { AIMessage, HumanMessage, SystemMessage } from '@langchain/core/messages';
import { createPartFromUri, createUserContent, GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  MartialArtsAnalysis,
  MartialArtsAnalysisSchema,
} from '@/types/analysis';
import {
  buildCoachSystemPrompt,
  buildVideoObservationPrompt,
  COACH_ROUTER_SYSTEM_PROMPT,
  STRUCTURING_SYSTEM_PROMPT,
} from './prompts';
import { coerceRawAnalysisJson, normalizeAnalysis } from './reconcileStats';

export function getFastGeminiModel(): string {
  return (
    process.env.GEMINI_FAST_MODEL?.trim() ||
    process.env.GEMINI_MODEL?.trim() ||
    'gemini-2.5-flash'
  );
}

export function getDeepGeminiModel(): string {
  return process.env.GEMINI_DEEP_MODEL?.trim() || 'gemini-2.5-pro';
}

export function getDefaultGeminiModel(): string {
  return getFastGeminiModel();
}

export function getModelForMode(mode?: 'fast' | 'deep'): string {
  return mode === 'deep' ? getDeepGeminiModel() : getFastGeminiModel();
}

export const DEFAULT_GEMINI_MODEL = getDefaultGeminiModel();

export function getDefaultStructuringModel(): string {
  return process.env.GEMINI_STRUCTURING_MODEL?.trim() || '';
}

const DEFAULT_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
];

export function getFallbackModels(mode?: 'fast' | 'deep'): string[] {
  if (mode === 'deep') {
    const rawDeep = process.env.GEMINI_DEEP_FALLBACK_MODELS?.trim();
    if (rawDeep) {
      const parsed = rawDeep
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    return [getDeepGeminiModel(), 'gemini-3.5-pro', getFastGeminiModel(), 'gemini-3.5-flash'];
  }
  const raw = process.env.GEMINI_FALLBACK_MODELS?.trim();
  if (!raw) return DEFAULT_FALLBACK_MODELS;
  const parsed = raw
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_FALLBACK_MODELS;
}

function clampTemperature(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, Number(value.toFixed(2))));
}

export function getDefaultAnalysisTemperature(): number {
  const raw = process.env.GEMINI_TEMPERATURE;
  const parsed = raw ? Number(raw) : NaN;
  return clampTemperature(Number.isFinite(parsed) ? parsed : undefined, 0.2);
}

export function getDefaultChatTemperature(): number {
  const raw = process.env.GEMINI_CHAT_TEMPERATURE;
  const parsed = raw ? Number(raw) : NaN;
  return clampTemperature(Number.isFinite(parsed) ? parsed : undefined, 0.35);
}

export function getVideoTimeoutSeconds(): number {
  const raw = process.env.GEMINI_VIDEO_TIMEOUT_SECONDS;
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed < 30) return 150;
  return Math.min(600, Math.round(parsed));
}

export function resolveApiKey(overrideKey?: string | null): string {
  const key = (overrideKey && overrideKey.trim()) || process.env.GEMINI_API_KEY || '';
  if (!key) {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY. Vui lòng thêm vào .env.local hoặc nhập API key trong phần Cấu hình Gemini.',
    );
  }
  return key;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildModelCandidates(preferred: string, mode?: 'fast' | 'deep'): string[] {
  const unique = new Set<string>([preferred, ...getFallbackModels(mode)]);
  return Array.from(unique).filter(Boolean);
}

function isRetryableModelError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err);
  const lower = msg.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('404') ||
    lower.includes('no longer available') ||
    lower.includes('not found') ||
    lower.includes('overloaded')
  );
}

async function withModelFallback<T>(
  preferredModel: string,
  fn: (modelName: string) => Promise<T>,
  mode?: 'fast' | 'deep',
): Promise<{ result: T; modelUsed: string }> {
  const candidates = buildModelCandidates(preferredModel, mode);
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const result = await fn(candidate);
      return { result, modelUsed: candidate };
    } catch (err) {
      lastError = err;
      if (i < candidates.length - 1 && isRetryableModelError(err)) {
        console.warn(
          `[Gemini Fallback] Model ${candidate} không khả dụng/quá tải, chuyển sang ${candidates[i + 1]}...`,
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Tất cả các model Gemini hiện đang bận. Vui lòng thử lại sau ít phút.');
}

function extractJsonText(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1);
  }
  return rawText.trim();
}

// ============================================================================
// Graph 1: LangGraph Video Analysis Pipeline
// (Adapted from ai-pdf-chatbot-langchain StateGraph orchestration pattern)
// ============================================================================

const AnalysisGraphState = Annotation.Root({
  videoPath: Annotation<string>(),
  mimeType: Annotation<string>(),
  martialArtHint: Annotation<string>(),
  userFocus: Annotation<string>(),
  modelName: Annotation<string>(),
  analysisMode: Annotation<'fast' | 'deep'>({
    reducer: (_, next) => next,
    default: () => 'fast',
  }),
  structuringModel: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  temperature: Annotation<number>({
    reducer: (_, next) => next,
    default: () => getDefaultAnalysisTemperature(),
  }),
  effectiveModel: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  apiKey: Annotation<string>(),
  fileUri: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  rawObservation: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  analysis: Annotation<MartialArtsAnalysis | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),
});

async function ingestVideoToGemini(
  state: typeof AnalysisGraphState.State,
): Promise<Partial<typeof AnalysisGraphState.State>> {
  const ai = new GoogleGenAI({ apiKey: state.apiKey });
  const uploaded = await ai.files.upload({
    file: state.videoPath,
    config: { mimeType: state.mimeType },
  });

  if (!uploaded.name) {
    throw new Error('Không nhận được file reference từ Gemini File API.');
  }

  let fileInfo = uploaded;
  const maxWaitMs = getVideoTimeoutSeconds() * 1000;
  const start = Date.now();

  while (fileInfo.state === 'PROCESSING') {
    if (Date.now() - start > maxWaitMs) {
      throw new Error('Quá thời gian chờ Gemini xử lý video. Hãy thử video ngắn hơn.');
    }
    await sleep(2500);
    fileInfo = await ai.files.get({ name: uploaded.name });
  }

  if (fileInfo.state === 'FAILED') {
    throw new Error('Gemini không thể giải mã định dạng video này.');
  }

  if (!fileInfo.uri) {
    throw new Error('Gemini File API không trả về URI hợp lệ.');
  }

  return { fileUri: fileInfo.uri };
}

async function observeCombatVideo(
  state: typeof AnalysisGraphState.State,
): Promise<Partial<typeof AnalysisGraphState.State>> {
  const ai = new GoogleGenAI({ apiKey: state.apiKey });
  const prompt = buildVideoObservationPrompt(state.martialArtHint, state.userFocus);

  const { result: text, modelUsed } = await withModelFallback(
    state.modelName,
    async (candidateModel) => {
      const response = await ai.models.generateContent({
        model: candidateModel,
        contents: createUserContent([
          createPartFromUri(state.fileUri, state.mimeType),
          prompt,
        ]),
        config: {
          temperature: state.temperature,
        },
      });

      const output = response.text?.trim();
      if (!output) {
        throw new Error('AI không trả về nội dung quan sát video.');
      }
      return output;
    },
    state.analysisMode,
  );

  return { rawObservation: text, effectiveModel: modelUsed };
}

async function structureStatsAndCounters(
  state: typeof AnalysisGraphState.State,
): Promise<Partial<typeof AnalysisGraphState.State>> {
  const preferred =
    state.structuringModel || state.effectiveModel || state.modelName;
  const userPrompt = `Dưới đây là bản quan sát video võ thuật chi tiết. Hãy chuyển hóa thành JSON đúng chuẩn MartialArtsAnalysisSchema:

${state.rawObservation}`;

  const { result: analysis, modelUsed } = await withModelFallback(
    preferred,
    async (candidateModel) => {
      try {
        const llm = new ChatGoogleGenerativeAI({
          model: candidateModel,
          apiKey: state.apiKey,
          temperature: state.temperature,
        });
        const structuredLlm = llm.withStructuredOutput(MartialArtsAnalysisSchema);
        const parsed = await structuredLlm.invoke([
          new SystemMessage(STRUCTURING_SYSTEM_PROMPT),
          new HumanMessage(userPrompt),
        ]);
        return normalizeAnalysis(parsed);
      } catch (err) {
        if (isRetryableModelError(err)) {
          throw err;
        }
        // Schema/structured-output mismatch fallback: use JSON mode + coercion
        const ai = new GoogleGenAI({ apiKey: state.apiKey });
        const jsonInstruction = `${STRUCTURING_SYSTEM_PROMPT}

Trả về DUY NHẤT một object JSON hợp lệ (không markdown dư thừa) tập trung vào các trường:
{
  "overview": { "martialArtDetected": "Taekwondo", "sessionType": string, "estimatedDurationSeconds": number, "intensityLevel": "Thấp"|"Trung bình"|"Cao"|"Rất cao", "summary": string },
  "fighters": [{ "id": string, "name": string, "stance": string, "styleSummary": string, "totalStrikes": number, "landedStrikes": number, "accuracyPercent": number, "dominantHandOrLeg": string, "attributes": { "speed": number, "power": number, "defense": number, "variety": number, "footwork": number, "ringControl": number } }],
  "techniques": [{ "id": string, "timestamp": "MM:SS", "timestampSeconds": number, "fighter": string, "techniqueName": string, "category": "Đòn tay"|"Đòn chân"|"Đòn gối/chỏ"|"Vật/Khóa"|"Phòng thủ/Di chuyển", "targetZone": "Đầu"|"Thân"|"Chân"|"Khác", "outcome": "Trúng đích"|"Bị chắn"|"Trượt"|"Phản công"|"Khống chế", "powerScore": number, "technicalNote": string }]
}`;

        const fallbackRes = await ai.models.generateContent({
          model: candidateModel,
          contents: `${jsonInstruction}\n\n${userPrompt}`,
          config: {
            responseMimeType: 'application/json',
            temperature: state.temperature,
          },
        });

        const jsonText = extractJsonText(fallbackRes.text || '{}');
        const coerced = coerceRawAnalysisJson(JSON.parse(jsonText));
        const validated = MartialArtsAnalysisSchema.parse(coerced);
        return normalizeAnalysis(validated);
      }
    },
    state.analysisMode,
  );

  return { analysis, effectiveModel: modelUsed };
}

const analysisBuilder = new StateGraph(AnalysisGraphState)
  .addNode('ingestVideoToGemini', ingestVideoToGemini)
  .addNode('observeCombatVideo', observeCombatVideo)
  .addNode('structureStatsAndCounters', structureStatsAndCounters)
  .addEdge(START, 'ingestVideoToGemini')
  .addEdge('ingestVideoToGemini', 'observeCombatVideo')
  .addEdge('observeCombatVideo', 'structureStatsAndCounters')
  .addEdge('structureStatsAndCounters', END);

const compiledAnalysisGraph = analysisBuilder.compile();

export async function runMartialArtsAnalysisGraph(params: {
  videoPath: string;
  mimeType: string;
  martialArtHint?: string;
  userFocus?: string;
  analysisMode?: 'fast' | 'deep';
  modelName?: string;
  structuringModel?: string;
  temperature?: number;
  apiKeyOverride?: string;
}) {
  const apiKey = resolveApiKey(params.apiKeyOverride);
  const analysisMode = params.analysisMode === 'deep' ? 'deep' : 'fast';
  const modelName = params.modelName || getModelForMode(analysisMode);
  const structuringModel =
    params.structuringModel?.trim() || getDefaultStructuringModel();
  const temperature = clampTemperature(
    params.temperature,
    getDefaultAnalysisTemperature(),
  );

  const result = await compiledAnalysisGraph.invoke({
    videoPath: params.videoPath,
    mimeType: params.mimeType,
    martialArtHint: params.martialArtHint || 'auto',
    userFocus: params.userFocus || '',
    analysisMode,
    modelName,
    structuringModel,
    temperature,
    apiKey,
  });

  if (!result.analysis) {
    throw new Error('Không tạo được dữ liệu phân tích có cấu trúc.');
  }

  const finalModel = result.effectiveModel || modelName;
  const displayModel =
    finalModel !== modelName
      ? `${finalModel} (tự động chuyển từ ${modelName} do quá tải)`
      : finalModel;

  return {
    analysis: result.analysis,
    rawObservation: result.rawObservation,
    fileUri: result.fileUri,
    fileMimeType: params.mimeType,
    modelUsed: displayModel,
    analyzedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Graph 2: LangGraph Coach Q&A Retrieval/Tactical Graph
// (Directly adapted from ai-pdf-chatbot-langchain retrieval_graph)
// ============================================================================

const CoachChatState = Annotation.Root({
  question: Annotation<string>(),
  analysis: Annotation<MartialArtsAnalysis>(),
  rawObservation: Annotation<string>(),
  fileUri: Annotation<string>(),
  fileMimeType: Annotation<string>(),
  history: Annotation<Array<{ role: 'user' | 'assistant'; content: string }>>(),
  modelName: Annotation<string>(),
  analysisMode: Annotation<'fast' | 'deep'>({
    reducer: (_, next) => next,
    default: () => 'fast',
  }),
  temperature: Annotation<number>({
    reducer: (_, next) => next,
    default: () => getDefaultChatTemperature(),
  }),
  apiKey: Annotation<string>(),
  route: Annotation<'video_detail' | 'tactical_coaching'>({
    reducer: (_, next) => next,
    default: () => 'tactical_coaching',
  }),
  answer: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
});

async function checkCoachRoute(
  state: typeof CoachChatState.State,
): Promise<Partial<typeof CoachChatState.State>> {
  const RouteSchema = z.object({
    route: z.enum(['video_detail', 'tactical_coaching']),
  });

  try {
    const { result } = await withModelFallback(state.modelName, async (candidate) => {
      const llm = new ChatGoogleGenerativeAI({
        model: candidate,
        apiKey: state.apiKey,
        temperature: 0,
      }).withStructuredOutput(RouteSchema);

      return llm.invoke([
        new SystemMessage(COACH_ROUTER_SYSTEM_PROMPT),
        new HumanMessage(state.question),
      ]);
    }, state.analysisMode);
    return { route: result.route };
  } catch {
    const q = state.question.toLowerCase();
    const isVideoDetail = /\d{1,2}:\d{2}|giây|phút|đòn ở|trong video|hiệp/.test(q);
    return { route: isVideoDetail ? 'video_detail' : 'tactical_coaching' };
  }
}

async function generateCoachAnswer(
  state: typeof CoachChatState.State,
): Promise<Partial<typeof CoachChatState.State>> {
  const compactContext = JSON.stringify(state.analysis, null, 2);
  const systemPrompt = buildCoachSystemPrompt(compactContext);

  // If user asks about specific video detail and Gemini File URI is still valid, attach video directly
  if (state.route === 'video_detail' && state.fileUri && state.fileMimeType) {
    try {
      const ai = new GoogleGenAI({ apiKey: state.apiKey });
      const historyText = state.history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Học viên' : 'HLV AI'}: ${m.content}`)
        .join('\n');

      const { result: answerText } = await withModelFallback(
        state.modelName,
        async (candidate) => {
          const response = await ai.models.generateContent({
            model: candidate,
            contents: createUserContent([
              createPartFromUri(state.fileUri, state.fileMimeType),
              `${systemPrompt}\n\nGhi chú quan sát thô:\n${state.rawObservation.slice(0, 4000)}\n\nLịch sử trao đổi:\n${historyText}\n\nCâu hỏi mới: ${state.question}`,
            ]),
            config: {
              temperature: state.temperature,
            },
          });
          return response.text?.trim() || '';
        },
        state.analysisMode,
      );

      if (answerText) {
        return { answer: answerText };
      }
    } catch {
      // If fileUri expired (>48h), seamlessly fall through to LangChain text context answer
    }
  }

  const { result: answer } = await withModelFallback(
    state.modelName,
    async (candidate) => {
      const llm = new ChatGoogleGenerativeAI({
        model: candidate,
        apiKey: state.apiKey,
        temperature: state.temperature,
      });

      const messages = [
        new SystemMessage(
          `${systemPrompt}\n\nGhi chú quan sát chi tiết:\n${state.rawObservation.slice(0, 6000)}`,
        ),
        ...state.history.slice(-8).map((m) =>
          m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content),
        ),
        new HumanMessage(state.question),
      ];

      const reply = await llm.invoke(messages);
      const content =
        typeof reply.content === 'string'
          ? reply.content
          : JSON.stringify(reply.content);

      return content.trim();
    },
    state.analysisMode,
  );

  return { answer };
}

const coachBuilder = new StateGraph(CoachChatState)
  .addNode('checkCoachRoute', checkCoachRoute)
  .addNode('generateCoachAnswer', generateCoachAnswer)
  .addEdge(START, 'checkCoachRoute')
  .addEdge('checkCoachRoute', 'generateCoachAnswer')
  .addEdge('generateCoachAnswer', END);

const compiledCoachGraph = coachBuilder.compile();

export async function runCoachChatGraph(params: {
  question: string;
  analysis: MartialArtsAnalysis;
  rawObservation: string;
  fileUri?: string;
  fileMimeType?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  analysisMode?: 'fast' | 'deep';
  modelName?: string;
  temperature?: number;
  apiKeyOverride?: string;
}) {
  const apiKey = resolveApiKey(params.apiKeyOverride);
  const analysisMode = params.analysisMode === 'deep' ? 'deep' : 'fast';
  const modelName = params.modelName || getModelForMode(analysisMode);
  const temperature = clampTemperature(
    params.temperature,
    getDefaultChatTemperature(),
  );

  const result = await compiledCoachGraph.invoke({
    question: params.question,
    analysis: params.analysis,
    rawObservation: params.rawObservation || '',
    fileUri: params.fileUri || '',
    fileMimeType: params.fileMimeType || '',
    history: params.history || [],
    analysisMode,
    modelName,
    temperature,
    apiKey,
  });

  return {
    answer: result.answer,
    routeUsed: result.route,
  };
}
