import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Loader2,
  Volume2,
  X,
} from 'lucide-react';
import { TAFSIR_EDITIONS } from '../../data/quranMetadata';
import { fetchVerseTafsir } from '../../services/quranService';
import type {
  QuranVerse,
  TafsirEntryResult,
  TafsirKey,
} from '../../types';
import { toArabicDigits } from '../../utils/islamicTime';
import { SacredDivider } from '../common/IslamicOrnament';

interface TafsirModalProps {
  verse: QuranVerse | null;
  onClose: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (verse: QuranVerse) => void;
  onPlayVerse?: (verse: QuranVerse) => void;
  onPrevVerse?: () => void;
  onNextVerse?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export function TafsirModal({
  verse,
  onClose,
  isBookmarked,
  onToggleBookmark,
  onPlayVerse,
  onPrevVerse,
  onNextVerse,
  hasPrev = false,
  hasNext = false,
}: TafsirModalProps) {
  const [activeTafsir, setActiveTafsir] = useState<TafsirKey>('ibn_kathir');
  const [compareAll, setCompareAll] = useState(false);
  const [entries, setEntries] = useState<Partial<Record<TafsirKey, TafsirEntryResult>>>({});
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  // Close on Escape
  useEffect(() => {
    if (!verse) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [verse, onClose]);

  // Reset loaded entries when verse changes & prefetch active tab (or all 4 in compare mode)
  useEffect(() => {
    if (!verse) return;
    let cancelled = false;
    setEntries({});
    setCopied(false);

    const loadKey = async (key: TafsirKey) => {
      setLoadingKeys((prev) => ({ ...prev, [key]: true }));
      const res = await fetchVerseTafsir(verse.surahNumber, verse.numberInSurah, key);
      if (!cancelled) {
        setEntries((prev) => ({ ...prev, [key]: res }));
        setLoadingKeys((prev) => ({ ...prev, [key]: false }));
      }
    };

    if (compareAll) {
      TAFSIR_EDITIONS.forEach((ed) => {
        void loadKey(ed.key);
      });
    } else {
      void loadKey(activeTafsir);
    }

    return () => {
      cancelled = true;
    };
  }, [verse, activeTafsir, compareAll]);

  // Also ensure missing keys load immediately when switching tabs or toggling compareAll
  useEffect(() => {
    if (!verse) return;
    let cancelled = false;

    const ensureLoaded = async (key: TafsirKey) => {
      if (entries[key] || loadingKeys[key]) return;
      setLoadingKeys((prev) => ({ ...prev, [key]: true }));
      const res = await fetchVerseTafsir(verse.surahNumber, verse.numberInSurah, key);
      if (!cancelled) {
        setEntries((prev) => ({ ...prev, [key]: res }));
        setLoadingKeys((prev) => ({ ...prev, [key]: false }));
      }
    };

    if (compareAll) {
      TAFSIR_EDITIONS.forEach((ed) => {
        void ensureLoaded(ed.key);
      });
    } else {
      void ensureLoaded(activeTafsir);
    }

    return () => {
      cancelled = true;
    };
  }, [activeTafsir, compareAll, verse, entries, loadingKeys]);

  if (!verse) return null;

  const activeEdition =
    TAFSIR_EDITIONS.find((e) => e.key === activeTafsir) ?? TAFSIR_EDITIONS[0];
  const activeEntry = entries[activeTafsir];
  const isLoadingActive = Boolean(loadingKeys[activeTafsir]) && !activeEntry;

  const handleCopy = async () => {
    const content = compareAll
      ? TAFSIR_EDITIONS.map(
          (ed) => `【${ed.nameAr}】\n${entries[ed.key]?.text ?? ''}`,
        ).join('\n\n')
      : `${activeEdition.nameAr}:\n${activeEntry?.text ?? ''}`;

    const fullText = `﴿ ${verse.text} ﴾\n— سورة ${verse.surahNameAr} · الآية ${toArabicDigits(verse.numberInSurah)}\n\n${content}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="التفسير المقارن للآية"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-start bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${
          compareAll ? 'sm:max-w-4xl sm:mx-auto' : 'sm:max-w-2xl sm:h-full'
        } max-h-[92vh] sm:max-h-full bg-[#FAF7F0] dark:bg-[#0E1A17] text-[#1A2420] dark:text-[#F1EFE9] rounded-t-3xl sm:rounded-none ${
          compareAll ? 'sm:rounded-3xl sm:max-h-[90vh]' : 'sm:border-l border-[#E6DFCE] dark:border-[#1E332D]'
        } flex flex-col overflow-hidden shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag affordance */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#D7CEBC] dark:bg-[#274038] mx-auto mt-3 shrink-0" />

        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#E6DFCE] dark:border-[#1E332D] flex items-center justify-between gap-3 shrink-0 bg-[#FFFFFF]/80 dark:bg-[#12201C]/80">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#14251F] dark:text-[#F4EFE4] truncate">
              التفسير المقارن · سورة {verse.surahNameAr}
            </h2>
            <p className="text-xs text-[#607068] dark:text-[#8DA39A] mt-0.5 tabular-nums">
              الآية {toArabicDigits(verse.numberInSurah)} · الجزء{' '}
              {toArabicDigits(verse.juz)} · صفحة {toArabicDigits(verse.page)} ·{' '}
              {verse.riwayah === 'warsh' ? 'رواية ورش' : 'رواية حفص'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCompareAll((prev) => !prev)}
              aria-pressed={compareAll}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                compareAll
                  ? 'bg-[#0D5C4B] text-[#FAF7F0] dark:bg-[#1B4237] dark:text-[#E7C97B]'
                  : 'bg-[#F3EDE0] dark:bg-[#172823] text-[#42524B] dark:text-[#B4C5BE] hover:text-[#14251F]'
              }`}
            >
              <Columns2 className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">
                {compareAll ? 'عرض منفرد' : 'مقارنة الأربعة'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة التفسير"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#54645C] dark:text-[#9BB0A7] hover:bg-[#EFE9DB] dark:hover:bg-[#1B2F29] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Highlighted Selected Verse */}
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 space-y-4">
            <p className="font-quran text-2xl sm:text-[1.7rem] leading-[2.3] text-center text-[#14251F] dark:text-[#F6F1E6]">
              ﴿ {verse.text} ﴾
            </p>

            <SacredDivider />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {onPlayVerse && (
                  <button
                    type="button"
                    onClick={() => onPlayVerse(verse)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EFF8F4] dark:bg-[#163028] text-[#0D5C4B] dark:text-[#2DD4A8] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>استماع</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleBookmark(verse)}
                  aria-pressed={isBookmarked}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isBookmarked
                      ? 'bg-[#F5EBD4] text-[#8F6922] dark:bg-[#2A2618] dark:text-[#E7C97B]'
                      : 'bg-[#FAF7F0] dark:bg-[#172823] text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#EFE9DB]'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                  />
                  <span>{isBookmarked ? 'محفوظة' : 'حفظ العلامة'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#172823] text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#EFE9DB] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#0D5C4B] dark:text-[#2DD4A8]" />
                      <span className="text-[#0D5C4B] dark:text-[#2DD4A8]">
                        تم النسخ
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>

              {(onPrevVerse || onNextVerse) && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={onPrevVerse}
                    className="min-h-[38px] px-2.5 py-1 rounded-xl border border-[#E6DFCE] dark:border-[#243B34] text-xs font-semibold text-[#42524B] dark:text-[#B4C5BE] disabled:opacity-40 inline-flex items-center gap-1 hover:bg-[#F3EDE0] dark:hover:bg-[#172823]"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>السابقة</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={onNextVerse}
                    className="min-h-[38px] px-2.5 py-1 rounded-xl border border-[#E6DFCE] dark:border-[#243B34] text-xs font-semibold text-[#42524B] dark:text-[#B4C5BE] disabled:opacity-40 inline-flex items-center gap-1 hover:bg-[#F3EDE0] dark:hover:bg-[#172823]"
                  >
                    <span>التالية</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4 Instant Tafsir Tabs */}
          {!compareAll ? (
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="كتب التفسير"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#F3EDE0] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D]"
              >
                {TAFSIR_EDITIONS.map((ed) => {
                  const isActive = ed.key === activeTafsir;
                  return (
                    <button
                      key={ed.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTafsir(ed.key)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#0D5C4B] text-[#FAF7F0] dark:bg-[#1D483C] dark:text-[#E7C97B] shadow-xs'
                          : 'text-[#54645C] dark:text-[#9BB0A7] hover:text-[#14251F] dark:hover:text-[#F4EFE4]'
                      }`}
                    >
                      {ed.nameAr}
                    </button>
                  );
                })}
              </div>

              {/* Active Tafsir Content */}
              <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 sm:p-6 space-y-4">
                <div className="pb-3 border-b border-[#EFE9DB] dark:border-[#1D302A] space-y-1">
                  <h3 className="text-base font-bold text-[#0D5C4B] dark:text-[#E7C97B]">
                    {activeEdition.nameAr}
                  </h3>
                  <p className="text-xs text-[#607068] dark:text-[#8DA39A]">
                    {activeEdition.authorAr} ({activeEdition.eraAr}) ·{' '}
                    {activeEdition.methodologyAr}
                  </p>
                </div>

                {isLoadingActive ? (
                  <div className="py-10 flex flex-col items-center justify-center gap-3 text-sm text-[#607068] dark:text-[#8DA39A]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0D5C4B] dark:text-[#2DD4A8]" />
                    <span>جارٍ تحميل {activeEdition.nameAr}...</span>
                  </div>
                ) : (
                  <div className="font-sacred text-lg sm:text-[1.22rem] leading-[2.05] text-[#1D2B25] dark:text-[#E8EFEA] whitespace-pre-line">
                    {activeEntry?.text}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Side-by-Side Comparison Grid of All 4 Tafsirs */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TAFSIR_EDITIONS.map((ed) => {
                const entry = entries[ed.key];
                const isLoading = Boolean(loadingKeys[ed.key]) && !entry;
                return (
                  <section
                    key={ed.key}
                    className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 flex flex-col gap-3"
                  >
                    <header className="pb-2.5 border-b border-[#EFE9DB] dark:border-[#1D302A]">
                      <h3 className="text-sm font-bold text-[#0D5C4B] dark:text-[#E7C97B]">
                        {ed.nameAr}
                      </h3>
                      <p className="text-[11px] text-[#607068] dark:text-[#8DA39A] mt-0.5">
                        {ed.authorAr} ({ed.eraAr})
                      </p>
                    </header>

                    {isLoading ? (
                      <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#607068] dark:text-[#8DA39A]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#0D5C4B] dark:text-[#2DD4A8]" />
                        <span>جارٍ التحميل...</span>
                      </div>
                    ) : (
                      <p className="font-sacred text-base sm:text-lg leading-[1.95] text-[#1D2B25] dark:text-[#E8EFEA] whitespace-pre-line">
                        {entry?.text}
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
