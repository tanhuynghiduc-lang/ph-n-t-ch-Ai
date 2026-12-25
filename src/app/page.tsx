'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Flame,
  ListChecks,
  Scale,
  Swords,
} from 'lucide-react';
import type { AnalysisMode, AnalyzeApiResponse } from '@/types/analysis';
import { analysisToMarkdown } from '@/lib/ai/reconcileStats';
import { SAMPLE_VOVINAM_RESPONSE } from '@/lib/sampleAnalysis';
import { VideoUploadPanel } from '@/components/VideoUploadPanel';
import { TechniquesTab } from '@/components/TechniquesTab';
import { StrengthsWeaknessesPanel } from '@/components/StrengthsWeaknessesPanel';

type ActiveTab = 'techniques' | 'strengths_weaknesses';

export default function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [userFocus, setUserFocus] = useState('');
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('fast');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('techniques');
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
      setActiveTab('techniques');
      setSelectedTechniqueId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi không xác định khi phân tích.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSeekTo = (seconds: number, techniqueId?: string) => {
    setSelectedTechniqueId(techniqueId ?? null);
    const video = videoRef.current;
    if (!video || !videoUrl) {
      setError(
        'Vui lòng tải video Vovinam lên trước để phát tới mốc thời gian đã chọn.',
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
    a.download = `phan-tich-vovinam-${Date.now()}.md`;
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
    a.download = `phan-tich-vovinam-${Date.now()}.json`;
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
                Vovinam AI Analytics
              </h1>
              <p className="text-xs text-slate-400">
                10 Đòn Đánh Phổ Biến & Phân Tích Điểm Mạnh / Điểm Yếu (Bản Thân & Đối Thủ)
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
              onAnalyze={handleAnalyze}
              onLoadVovinamDemo={() => {
                setError('');
                setResult(SAMPLE_VOVINAM_RESPONSE);
                setActiveTab('techniques');
                setSelectedTechniqueId(null);
              }}
              onTimeUpdate={setCurrentTime}
              videoRef={videoRef}
            />

            {result && (
              <div className="rounded-2xl border border-arena-border bg-arena-surface/90 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                    <Flame className="h-3.5 w-3.5" />
                    Vovinam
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

          {/* Right Column: Vovinam 10 Strikes + Strengths & Weaknesses */}
          <div className="lg:col-span-7">
            {!result ? (
              <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-2xl border border-arena-border bg-arena-surface/60 p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/20 to-amber-500/20 text-arena-crimson">
                  <Swords className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-bold text-white">
                  Sẵn sàng phân tích video Vovinam
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                  Gửi video Vovinam ở khung bên trái để AI nhận diện 10 đòn
                  đánh phổ biến nhất theo mốc thời gian và đánh giá điểm mạnh,
                  điểm yếu của cả Bản thân lẫn Đối thủ.
                </p>

                <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-3 text-left sm:grid-cols-2">
                  <div className="rounded-xl border border-arena-border bg-arena-card/70 p-4">
                    <p className="text-xs font-semibold text-cyan-300">
                      1. 10 Đòn Đánh Vovinam & Timeline
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Đấm thẳng, Đấm múc, Đấm móc, Chém cạnh tay, Chỏ, Đá thẳng, Đá tạt, Đá cạnh, Đá lái, Đá vòng cầu / Kẹp cổ.
                    </p>
                  </div>
                  <div className="rounded-xl border border-arena-border bg-arena-card/70 p-4">
                    <p className="text-xs font-semibold text-emerald-300">
                      2. Điểm Mạnh & Điểm Yếu 2 Bên
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Phân tách rõ điểm mạnh và sơ hở của cả Bản thân và Đối thủ kèm mốc thời gian thực tế.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-arena-border bg-arena-surface/90 p-5 shadow-2xl">
                <div className="mb-5 flex flex-wrap gap-2 border-b border-arena-border pb-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('techniques')}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'techniques'
                        ? 'bg-arena-crimson text-white shadow-md shadow-red-600/20'
                        : 'bg-arena-card text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <ListChecks className="h-4 w-4" />
                    <span>Đòn Đánh Vovinam</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        activeTab === 'techniques'
                          ? 'bg-black/25 text-white'
                          : 'bg-arena-bg text-slate-300'
                      }`}
                    >
                      {result.analysis.techniques.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('strengths_weaknesses')}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'strengths_weaknesses'
                        ? 'bg-arena-crimson text-white shadow-md shadow-red-600/20'
                        : 'bg-arena-card text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Scale className="h-4 w-4" />
                    <span>Điểm Mạnh & Điểm Yếu</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        activeTab === 'strengths_weaknesses'
                          ? 'bg-black/25 text-white'
                          : 'bg-arena-bg text-slate-300'
                      }`}
                    >
                      {result.analysis.fighters.length}
                    </span>
                  </button>
                </div>

                {activeTab === 'techniques' && (
                  <TechniquesTab
                    techniques={result.analysis.techniques}
                    onSeekTo={handleSeekTo}
                    currentTime={currentTime}
                    selectedTechniqueId={selectedTechniqueId}
                    hasVideo={Boolean(videoUrl)}
                  />
                )}

                {activeTab === 'strengths_weaknesses' && (
                  <StrengthsWeaknessesPanel fighters={result.analysis.fighters} />
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
