import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { runMartialArtsAnalysisGraph } from '@/lib/ai/martialArtsGraph';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

const EXT_TO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.m4v': 'video/mp4',
};

function inferMimeType(file: File): string {
  if (file.type && file.type.startsWith('video/')) {
    return file.type;
  }
  const ext = path.extname(file.name || '').toLowerCase();
  return EXT_TO_MIME[ext] || '';
}

export async function POST(req: NextRequest) {
  let tempPath = '';

  try {
    const formData = await req.formData();
    const videoFile = formData.get('video');

    if (!videoFile || !(videoFile instanceof File)) {
      return NextResponse.json(
        { error: 'Vui lòng chọn hoặc kéo thả một tệp video võ thuật.' },
        { status: 400 },
      );
    }

    if (videoFile.size === 0) {
      return NextResponse.json(
        { error: 'Tệp video rỗng, vui lòng kiểm tra lại.' },
        { status: 400 },
      );
    }

    if (videoFile.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: 'Video vượt quá giới hạn 100MB. Hãy nén hoặc cắt đoạn ngắn hơn.' },
        { status: 400 },
      );
    }

    const mimeType = inferMimeType(videoFile);
    if (!mimeType) {
      return NextResponse.json(
        {
          error:
            'Định dạng video không được hỗ trợ. Hỗ trợ: MP4, MOV, WebM, MKV, AVI.',
        },
        { status: 400 },
      );
    }

    const rawMode = String(formData.get('analysisMode') || '').trim();
    const analysisMode = rawMode === 'deep' ? 'deep' : 'fast';
    const userFocus = String(formData.get('userFocus') || '');

    const ext = path.extname(videoFile.name || '') || '.mp4';
    tempPath = path.join(os.tmpdir(), `vo-thuat-${crypto.randomUUID()}${ext}`);

    const buffer = Buffer.from(await videoFile.arrayBuffer());
    await fs.writeFile(tempPath, buffer);

    const result = await runMartialArtsAnalysisGraph({
      videoPath: tempPath,
      mimeType,
      martialArtHint: 'auto',
      userFocus,
      analysisMode,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[/api/analyze] Error:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Đã xảy ra lỗi khi phân tích video bằng AI.';
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (tempPath) {
      await fs.unlink(tempPath).catch(() => {});
    }
  }
}
