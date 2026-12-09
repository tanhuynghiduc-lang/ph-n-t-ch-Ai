'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Flame,
  ListChecks,
  Swords,
} from 'lucide-react';
import type { AnalysisMode, AnalyzeApiResponse } from '@/types/analysis';
import { analysisToMarkdown } from '@/lib/ai/reconcileStats';
import { SAMPLE_TAEKWONDO_RESPONSE } from '@/lib/sampleAnalysis';
import { VideoUploadPanel } from '@/components/VideoUploadPanel';
import { TechniquesTab } from '@/components/TechniquesTab';

export default function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [userFocus, setUserFocus] = useState('');
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('fast');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStage, setAnalyzeStage] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedTechniqueId, setSelectedTechniqueId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const handleFileSelected = (file: File | null) => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setError('');
    setSelectedFile(file);
    if (file) {
      setVideoUrl(URL.createObjectURL(file));
    } else {
      setVideoUrl(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setError('');
    setIsAnalyzing(true);
    setAnalyzeStage('Đang tải video Taekwondo lên Gemini File API...');

    const timer1 = setTimeout(() => {
      setAnalyzeStage(
        analysisMode === 'deep'
          ? 'Gemini đang phân tích sâu từng đòn đánh Taekwondo...'
          : 'Gemini đang phân tích nhanh từng đòn đánh Taekwondo...',
      );
    }, 5500);
    const timer2 = setTimeout(() => {
      setAnalyzeStage('Đang chuẩn hóa danh sách đòn đánh & mốc thời gian...');
    }, 15000);

    try {
      const formData = new FormData();
      formData.append('video', selectedFile);
      formData.append('userFocus', userFocus);
      formData.append('analysisMode', analysisMode);

      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể phân tích video.');
      }

      setResult(data as AnalyzeApiResponse);
      setSelectedTechniqueId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi không xác định khi phân tích.',
      );
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setIsAnalyzing(false);
      setAnalyzeStage('');
    }
  };

  const handleSeekTo = (seconds: number, techniqueId?: string) => {
    setSelectedTechniqueId(techniqueId ?? null);
    const video = videoRef.current;
    if (!video || !videoUrl) {
      setError(
        'Vui lòng tải video Taekwondo lên trước để phát tới mốc thời gian đã chọn.',
      );
      return;
    }

    setError('');
    const targetTime = Math.max(0, seconds);

    const seekAndPlay = () => {
      video.currentTime = targetTime;
      setCurrentTime(targetTime);
      video.play().catch(() => {});
      video.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    if (video.readyState >= 1) {
      seekAndPlay();
    } else {
      const onLoaded = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        seekAndPlay();
      };
      video.addEventListener('loadedmetadata', onLoaded);
      video.load();
    }
  };

  const handleExportMarkdown = () => {
    if (!result) return;
    const md = analysisToMarkdown(result.analysis);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phan-tich-taekwondo-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result.analysis, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phan-tich-taekwondo-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-950/20 via-arena-bg to-arena-bg">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-arena-border/80 bg-arena-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-amber-500 text-white shadow-lg shadow-red-600/25">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Taekwondo AI Analytics
              </h1>
              <p className="text-xs text-slate-400">
                Phân Tích Đòn Đánh Taekwondo Theo Mốc Thời Gian
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-arena-border bg-arena-card px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5 text-cyan-400" />
                  Xuất Markdown
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-arena-border bg-arena-card px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5 text-amber-400" />
                  Xuất JSON
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <strong className="font-semibold">Lỗi: </strong>
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Upload, Video Player, Overview */}
          <div className="space-y-5 lg:col-span-5">
            <VideoUploadPanel
              videoUrl={videoUrl}
              selectedFile={selectedFile}
              onFileSelected={handleFileSelected}
              userFocus={userFocus}
              onUserFocusChange={setUserFocus}
              analysisMode={analysisMode}
              onAnalysisModeChange={setAnalysisMode}
              isAnalyzing={isAnalyzing}
              analyzeStage={analyzeStage}
              onAnalyze={handleAnalyze}
              onLoadTaekwondoDemo={() => {
                setError('');
                setResult(SAMPLE_TAEKWONDO_RESPONSE);
                setSelectedTechniqueId(null);
              }}
              onTimeUpdate={setCurrentTime}
              videoRef={videoRef}
            />

            {result && (
              <div className="rounded-2xl border border-arena-border bg-arena-surface/90 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300">
                    <Flame className="h-3.5 w-3.5" />
                    Taekwondo
                  </span>
                  <span className="text-xs text-slate-400">
                    {result.modelUsed}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-white">
                  {result.analysis.overview.sessionType}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {result.analysis.overview.summary}
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Taekwondo Techniques Only */}
          <div className="lg:col-span-7">
            {!result ? (
              <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-2xl border border-arena-border bg-arena-surface/60 p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/20 to-amber-500/20 text-arena-crimson">
                  <Swords className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-bold text-white">
                  Sẵn sàng phân tích đòn đánh Taekwondo
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                  Gửi video Taekwondo ở khung bên trái để AI tự động nhận diện
                  và bóc tách từng đòn đá, đòn đấm theo mốc thời gian kèm nhận
                  xét kỹ thuật.
                </p>

                <div className="mt-6 w-full max-w-md rounded-xl border border-arena-border bg-arena-card/70 p-4 text-left">
                  <p className="text-xs font-semibold text-cyan-300">
                    Danh sách đòn đánh Taekwondo & Tua nhanh theo mốc thời gian
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Nhấn vào bất kỳ đòn đánh nào (Dollyo Chagi, Yeop Chagi, Dwi Chagi, Naeryo Chagi...) để video phát ngay đúng khoảnh khắc ra đòn.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-arena-border bg-arena-surface/90 p-5 shadow-2xl">
                <div className="mb-5 flex items-center justify-between border-b border-arena-border pb-3">
                  <div className="inline-flex items-center gap-2 rounded-xl bg-arena-crimson px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-red-600/20">
                    <ListChecks className="h-4 w-4" />
                    <span>Đòn Đánh Taekwondo</span>
                    <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] text-white">
                      {result.analysis.techniques.length}
                    </span>
                  </div>
                </div>

                <TechniquesTab
                  techniques={result.analysis.techniques}
                  onSeekTo={handleSeekTo}
                  currentTime={currentTime}
                  selectedTechniqueId={selectedTechniqueId}
                  hasVideo={Boolean(videoUrl)}
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
