'use client';

import React, { useRef, useState } from 'react';
import {
  Brain,
  Cpu,
  Film,
  Play,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import type { AnalysisMode } from '@/types/analysis';

const VOVINAM_COMMON_10 = [
  '1. Đấm thẳng',
  '2. Đấm múc',
  '3. Đấm móc',
  '4. Chém cạnh tay',
  '5. Chỏ',
  '6. Đá thẳng',
  '7. Đá tạt',
  '8. Đá cạnh',
  '9. Đá lái',
  '10. Đá vòng cầu / Kẹp cổ',
];

interface VideoUploadPanelProps {
  videoUrl: string | null;
  selectedFile: File | null;
  onFileSelected: (file: File | null) => void;
  userFocus: string;
  onUserFocusChange: (v: string) => void;
  analysisMode: AnalysisMode;
  onAnalysisModeChange: (mode: AnalysisMode) => void;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onLoadVovinamDemo: () => void;
  onTimeUpdate?: (seconds: number) => void;
  videoRef: React.RefObject<HTMLVideoElement>;
}

export function VideoUploadPanel({
  videoUrl,
  selectedFile,
  onFileSelected,
  userFocus,
  onUserFocusChange,
  analysisMode,
  onAnalysisModeChange,
  isAnalyzing,
  onAnalyze,
  onLoadVovinamDemo,
  onTimeUpdate,
  videoRef,
}: VideoUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="rounded-2xl border border-arena-border bg-arena-surface/90 p-5 shadow-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-arena-crimson/15 text-arena-crimson">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Video Vovinam Đầu Vào
            </h2>
            <p className="text-xs text-slate-400">
              Hỗ trợ MP4, MOV, WebM, MKV, AVI (tối đa 100MB)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300">
            <Cpu className="h-3.5 w-3.5" />
            {analysisMode === 'deep' ? 'Gemini Phân tích sâu' : 'Gemini Phân tích nhanh'}
          </span>
          <button
            type="button"
            onClick={onLoadVovinamDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/20"
          >
            <Play className="h-3.5 w-3.5" />
            Xem mẫu Vovinam
          </button>
        </div>
      </div>

      {/* Video Player or Dropzone */}
      {videoUrl ? (
        <div className="relative mb-4 overflow-hidden rounded-xl border border-arena-border bg-black">
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            playsInline
            onTimeUpdate={(e) => onTimeUpdate?.(e.currentTarget.currentTime)}
            className="max-h-[380px] w-full object-contain"
          />
          <button
            type="button"
            onClick={() => onFileSelected(null)}
            title="Xóa video hiện tại"
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:bg-red-600 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Đổi video
          </button>
          {selectedFile && (
            <div className="border-t border-arena-border bg-arena-card/80 px-3 py-2 text-xs text-slate-300">
              <span className="font-medium text-white">{selectedFile.name}</span>{' '}
              • {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
            </div>
          )}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`mb-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            isDragging
              ? 'border-arena-crimson bg-arena-crimson/10'
              : 'border-arena-border bg-arena-card/40 hover:border-slate-500 hover:bg-arena-card/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/*,.mp4,.mov,.webm,.mkv,.avi"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              onFileSelected(file);
            }}
          />
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-arena-crimson/15 text-arena-crimson">
            <Upload className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-white">
            Kéo thả video Vovinam vào đây để tải lên
          </p>
          <p className="mt-1 text-xs text-slate-400">
            AI nhận diện 10 đòn Vovinam phổ biến & phân tích điểm mạnh/yếu của Bản thân và Đối thủ
          </p>
        </div>
      )}

      {/* Vovinam Scope & Top 10 Techniques */}
      <div className="rounded-xl border border-arena-border bg-arena-card/60 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Bộ môn phân tích:
          </span>
          <span className="rounded-full border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-300">
            Vovinam - Việt Võ Đạo
          </span>
        </div>
        <p className="mt-1.5 text-[11px] font-medium text-slate-300">
          Trọng tâm 10 đòn đánh Vovinam phổ biến nhất:
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {VOVINAM_COMMON_10.map((item) => (
            <span
              key={item}
              className="rounded-md border border-arena-border bg-arena-bg/80 px-2 py-0.5 text-[10px] text-slate-300"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Gemini Analysis Mode: Fast vs Deep */}
      <div className="mt-3">
        <label className="mb-1.5 block text-xs font-medium text-slate-300">
          Chế độ phân tích Gemini
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAnalysisModeChange('fast')}
            className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition ${
              analysisMode === 'fast'
                ? 'border-emerald-500/70 bg-emerald-500/15 text-white shadow-sm shadow-emerald-500/10'
                : 'border-arena-border bg-arena-card/60 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <Zap
                className={`h-3.5 w-3.5 ${
                  analysisMode === 'fast' ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              Phân tích nhanh
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Tốc độ cao, nhận diện nhanh đòn đánh
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAnalysisModeChange('deep')}
            className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition ${
              analysisMode === 'deep'
                ? 'border-amber-500/70 bg-amber-500/15 text-white shadow-sm shadow-amber-500/10'
                : 'border-arena-border bg-arena-card/60 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <Brain
                className={`h-3.5 w-3.5 ${
                  analysisMode === 'deep' ? 'text-amber-400' : 'text-slate-400'
                }`}
              />
              Phân tích sâu
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Soi kỹ 10 đòn & điểm mạnh/yếu 2 bên
            </span>
          </button>
        </div>
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs font-medium text-slate-300">
          Ghi chú trọng tâm / nhận diện Bản thân (tùy chọn)
        </label>
        <input
          type="text"
          value={userFocus}
          onChange={(e) => onUserFocusChange(e.target.value)}
          placeholder="Ví dụ: Bản thân là võ sĩ đai xanh đậm; tập trung soi đòn đá tạt và điểm yếu..."
          className="w-full rounded-xl border border-arena-border bg-arena-card px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-arena-crimson focus:outline-none"
        />
      </div>

      <button
        type="button"
        disabled={!selectedFile || isAnalyzing}
        onClick={onAnalyze}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isAnalyzing ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Đang phân tích Video
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Phân Tích Đòn Đánh & Điểm Mạnh/Yếu Vovinam
          </>
        )}
      </button>
    </div>
  );
}
