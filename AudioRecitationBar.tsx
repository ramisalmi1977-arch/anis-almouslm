import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildEveryAyahAudioUrl,
  RECITERS,
} from '../../data/quranMetadata';
import type { QuranVerse, ReciterOption, RiwayahType } from '../../types';
import { toArabicDigits } from '../../utils/islamicTime';

interface AudioRecitationBarProps {
  riwayah: RiwayahType;
  verses: QuranVerse[];
  activeVerseKey: string | null;
  isPlaying: boolean;
  onSelectVerseKey: (key: string) => void;
  onPlayingChange: (playing: boolean) => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '٠٠:٠٠';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${toArabicDigits(String(m).padStart(2, '0'))}:${toArabicDigits(
    String(s).padStart(2, '0'),
  )}`;
}

export function AudioRecitationBar({
  riwayah,
  verses,
  activeVerseKey,
  isPlaying,
  onSelectVerseKey,
  onPlayingChange,
}: AudioRecitationBarProps) {
  const availableReciters = RECITERS.filter((r) => r.riwayah === riwayah);
  const [selectedReciterId, setSelectedReciterId] = useState<string>(
    availableReciters[0]?.id ?? RECITERS[0].id,
  );
  const [repeatOne, setRepeatOne] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync reciter automatically when switching between Hafs and Warsh
  useEffect(() => {
    const match = availableReciters.find((r) => r.id === selectedReciterId);
    if (!match && availableReciters[0]) {
      setSelectedReciterId(availableReciters[0].id);
    }
  }, [riwayah, availableReciters, selectedReciterId]);

  const currentReciter: ReciterOption =
    availableReciters.find((r) => r.id === selectedReciterId) ??
    availableReciters[0] ??
    RECITERS[0];

  const activeIndex = verses.findIndex((v) => v.key === activeVerseKey);
  const currentVerse =
    activeIndex >= 0 ? verses[activeIndex] : (verses[0] ?? null);

  const audioUrl = currentVerse
    ? buildEveryAyahAudioUrl(
        currentReciter,
        currentVerse.surahNumber,
        currentVerse.numberInSurah,
      )
    : '';

  // Load and play/pause when URL or isPlaying changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    setAudioError(null);

    if (audio.src !== audioUrl) {
      audio.src = audioUrl;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    if (isPlaying) {
      setIsBuffering(true);
      const playPromise = audio.play();
      if (playPromise) {
        playPromise
          .then(() => {
            setIsBuffering(false);
          })
          .catch(() => {
            setIsBuffering(false);
            setAudioError('تعذّر تشغيل التلاوة الصوتية حالياً.');
            onPlayingChange(false);
          });
      }
    } else {
      audio.pause();
      setIsBuffering(false);
    }
  }, [audioUrl, isPlaying, onPlayingChange]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  const handleTogglePlay = () => {
    if (!currentVerse) return;
    if (!activeVerseKey) {
      onSelectVerseKey(currentVerse.key);
    }
    onPlayingChange(!isPlaying);
  };

  const handlePrev = () => {
    if (verses.length === 0) return;
    const prevIdx = activeIndex > 0 ? activeIndex - 1 : 0;
    onSelectVerseKey(verses[prevIdx].key);
  };

  const handleNext = () => {
    if (verses.length === 0) return;
    const nextIdx =
      activeIndex >= 0 && activeIndex < verses.length - 1
        ? activeIndex + 1
        : 0;
    onSelectVerseKey(verses[nextIdx].key);
  };

  const handleEnded = () => {
    if (repeatOne && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
      return;
    }

    if (activeIndex >= 0 && activeIndex < verses.length - 1) {
      onSelectVerseKey(verses[activeIndex + 1].key);
    } else {
      onPlayingChange(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  return (
    <section
      aria-label="شريط التلاوة الصوتية"
      className="lg:sticky lg:bottom-4 z-20 rounded-2xl bg-[#FFFFFF]/95 dark:bg-[#10201C]/95 backdrop-blur-md border border-[#E6DFCE] dark:border-[#213A32] p-4 shadow-sm"
    >
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration || 0);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={handleEnded}
        onError={() => {
          setIsBuffering(false);
          if (isPlaying) {
            setAudioError('تعذّر تحميل ملف التلاوة لهذه الآية.');
            onPlayingChange(false);
          }
        }}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Reciter & Current Ayah Info */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              disabled={verses.length === 0 || activeIndex <= 0}
              aria-label="الآية السابقة"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#42524B] dark:text-[#A4B7AF] hover:bg-[#F3EDE0] dark:hover:bg-[#192F29] disabled:opacity-35 transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!currentVerse}
              aria-label={isPlaying ? 'إيقاف التلاوة مؤقتاً' : 'تشغيل التلاوة'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#0D5C4B] hover:bg-[#0A4A3C] text-[#FAF7F0] dark:bg-[#229A7B] dark:hover:bg-[#1D866B] dark:text-[#071813] transition-colors disabled:opacity-40"
            >
              {isBuffering ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={
                verses.length === 0 ||
                (activeIndex >= 0 && activeIndex >= verses.length - 1)
              }
              aria-label="الآية التالية"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#42524B] dark:text-[#A4B7AF] hover:bg-[#F3EDE0] dark:hover:bg-[#192F29] disabled:opacity-35 transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#14251F] dark:text-[#F4EFE4] truncate">
              <span className="truncate">
                {currentVerse
                  ? `سورة ${currentVerse.surahNameAr} · الآية ${toArabicDigits(currentVerse.numberInSurah)}`
                  : 'اختر سورة للاستماع'}
              </span>
            </div>
            <p className="text-[11px] text-[#607068] dark:text-[#8DA39A] truncate">
              {audioError ? (
                <span className="text-[#B42318] dark:text-[#F97066]">
                  {audioError}
                </span>
              ) : (
                `${currentReciter.nameAr} · ${currentReciter.styleAr}`
              )}
            </p>
          </div>
        </div>

        {/* Scrubber + Reciter Switcher + Utility Icons */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 md:max-w-[56%] w-full md:w-auto">
          <div className="flex items-center gap-2 flex-1 min-w-[140px]">
            <span
              dir="ltr"
              className="text-[11px] font-mono tabular-nums text-[#607068] dark:text-[#8DA39A] shrink-0"
            >
              {formatSeconds(currentTime)}
            </span>
            <input
              type="range"
              aria-label="تقدّم التلاوة"
              min={0}
              max={duration || 100}
              step={0.1}
              value={duration ? currentTime : 0}
              onChange={handleSeek}
              className="w-full accent-[#0D5C4B] dark:accent-[#2DD4A8] h-1.5 cursor-pointer"
            />
            <span
              dir="ltr"
              className="text-[11px] font-mono tabular-nums text-[#607068] dark:text-[#8DA39A] shrink-0"
            >
              {formatSeconds(duration)}
            </span>
          </div>

          <label htmlFor="mushaf-reciter-select" className="sr-only">
            اختيار القارئ
          </label>
          <select
            id="mushaf-reciter-select"
            value={currentReciter.id}
            onChange={(e) => setSelectedReciterId(e.target.value)}
            className="min-h-[40px] max-w-[180px] rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] px-2.5 text-xs font-semibold text-[#14251F] dark:text-[#F4EFE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C4B]"
          >
            {availableReciters.map((reciter) => (
              <option key={reciter.id} value={reciter.id}>
                {reciter.nameAr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setRepeatOne((prev) => !prev)}
            aria-pressed={repeatOne}
            aria-label="تكرار الآية"
            title="تكرار الآية"
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors shrink-0 ${
              repeatOne
                ? 'bg-[#E6F4EF] text-[#0D5C4B] dark:bg-[#193A30] dark:text-[#2DD4A8]'
                : 'text-[#54645C] dark:text-[#9BB0A7] hover:bg-[#F3EDE0] dark:hover:bg-[#192F29]'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            aria-pressed={muted}
            aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#54645C] dark:text-[#9BB0A7] hover:bg-[#F3EDE0] dark:hover:bg-[#192F29] transition-colors shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
