import React, { useEffect, useMemo, useState } from 'react';
import {
  AlignJustify,
  BookMarked,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Loader2,
  Minus,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getSurahMeta,
  JUZ_LIST,
  SURAH_LIST,
} from '../../data/quranMetadata';
import {
  fetchJuzVerses,
  fetchPageVerses,
  fetchSurahVerses,
  normalizeArabic,
  type QuranSearchResult,
  searchQuranVerses,
} from '../../services/quranService';
import type { MushafBrowseMode, QuranVerse } from '../../types';
import { toArabicDigits } from '../../utils/islamicTime';
import { SacredDivider } from '../common/IslamicOrnament';
import { AudioRecitationBar } from './AudioRecitationBar';
import { TafsirModal } from './TafsirModal';

type DisplayLayout = 'mushaf' | 'list';

export function MushafBrowser() {
  const {
    riwayah,
    setRiwayah,
    mushafBrowseMode,
    setMushafBrowseMode,
    selectedSurahNumber,
    setSelectedSurahNumber,
    selectedJuzNumber,
    setSelectedJuzNumber,
    selectedPageNumber,
    setSelectedPageNumber,
    mushafFontSize,
    setMushafFontSize,
    quranBookmarks,
    toggleQuranBookmark,
    lastReadPosition,
    saveLastReadPosition,
    navigateTo,
  } = useApp();

  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  const [displayLayout, setDisplayLayout] = useState<DisplayLayout>('mushaf');
  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const [showSurahDirectory, setShowSurahDirectory] = useState(false);

  // Instant keyword search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<QuranSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Selected verse for Multi-Tafsir drawer/modal
  const [tafsirVerse, setTafsirVerse] = useState<QuranVerse | null>(null);

  // Audio playback state
  const [playingVerseKey, setPlayingVerseKey] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Visual save feedback for Last-Read
  const [savedNotice, setSavedNotice] = useState(false);
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(
    null,
  );

  // Fetch verses whenever browse mode, target index, or Riwayah changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const load = async () => {
      let result: { verses: QuranVerse[]; isOfflineFallback: boolean };
      if (mushafBrowseMode === 'page') {
        result = await fetchPageVerses(selectedPageNumber, riwayah);
      } else if (mushafBrowseMode === 'juz') {
        result = await fetchJuzVerses(selectedJuzNumber, riwayah);
      } else {
        result = await fetchSurahVerses(selectedSurahNumber, riwayah);
      }

      if (!cancelled) {
        setVerses(result.verses);
        setIsOfflineFallback(result.isOfflineFallback);
        setLoading(false);
        if (result.verses.length > 0) {
          setPlayingVerseKey((prev) =>
            prev && result.verses.some((v) => v.key === prev)
              ? prev
              : result.verses[0].key,
          );
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    mushafBrowseMode,
    selectedSurahNumber,
    selectedJuzNumber,
    selectedPageNumber,
    riwayah,
  ]);

  // Debounced instant keyword search across Surahs & Verses
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchQuranVerses(trimmed, riwayah);
      if (!cancelled) {
        setSearchResults(results);
        setSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, riwayah]);

  const matchingSurahs = useMemo(() => {
    const clean = normalizeArabic(searchQuery);
    if (clean.length < 1) return [];
    return SURAH_LIST.filter(
      (s) =>
        normalizeArabic(s.nameAr).includes(clean) ||
        String(s.number) === clean,
    ).slice(0, 6);
  }, [searchQuery]);

  // Group verses by Surah for clean Surah headers when browsing by Juz or Page
  const groupedSections = useMemo(() => {
    const sections: Array<{ surahNumber: number; verses: QuranVerse[] }> = [];
    for (const v of verses) {
      const last = sections[sections.length - 1];
      if (!last || last.surahNumber !== v.surahNumber) {
        sections.push({ surahNumber: v.surahNumber, verses: [v] });
      } else {
        last.verses.push(v);
      }
    }
    return sections;
  }, [verses]);

  const bookmarkedKeys = useMemo(
    () => new Set(quranBookmarks.map((b) => b.key)),
    [quranBookmarks],
  );

  const handleSaveCurrentPosition = (targetVerse?: QuranVerse) => {
    const v = targetVerse ?? verses[0];
    if (!v) return;
    saveLastReadPosition({
      surahNumber: v.surahNumber,
      surahNameAr: v.surahNameAr,
      ayahNumber: v.numberInSurah,
      page: v.page,
      juz: v.juz,
      browseMode: mushafBrowseMode,
      riwayah,
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResumeLastRead = () => {
    if (!lastReadPosition) return;
    setRiwayah(lastReadPosition.riwayah);
    setMushafBrowseMode(lastReadPosition.browseMode);
    if (lastReadPosition.browseMode === 'page') {
      setSelectedPageNumber(lastReadPosition.page);
    } else if (lastReadPosition.browseMode === 'juz') {
      setSelectedJuzNumber(lastReadPosition.juz);
    } else {
      setSelectedSurahNumber(lastReadPosition.surahNumber);
    }
    setHighlightedVerseKey(
      `${lastReadPosition.surahNumber}:${lastReadPosition.ayahNumber}`,
    );
  };

  const handleJumpToVerse = (surahNum: number, ayahNum: number) => {
    setMushafBrowseMode('surah');
    setSelectedSurahNumber(surahNum);
    setHighlightedVerseKey(`${surahNum}:${ayahNum}`);
    setSearchQuery('');
    setShowBookmarksPanel(false);
    setShowSurahDirectory(false);
  };

  const handleStepNavigation = (direction: 'prev' | 'next') => {
    setIsPlaying(false);
    const delta = direction === 'next' ? 1 : -1;
    if (mushafBrowseMode === 'page') {
      setSelectedPageNumber(
        Math.min(604, Math.max(1, selectedPageNumber + delta)),
      );
    } else if (mushafBrowseMode === 'juz') {
      setSelectedJuzNumber(Math.min(30, Math.max(1, selectedJuzNumber + delta)));
    } else {
      setSelectedSurahNumber(
        Math.min(114, Math.max(1, selectedSurahNumber + delta)),
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tafsirIndex = tafsirVerse
    ? verses.findIndex((v) => v.key === tafsirVerse.key)
    : -1;

  const activeSurahMeta = getSurahMeta(selectedSurahNumber);
  const activeJuzMeta =
    JUZ_LIST.find((j) => j.number === selectedJuzNumber) ?? JUZ_LIST[0];

  const handlePlaySpecificVerse = (verse: QuranVerse) => {
    setPlayingVerseKey(verse.key);
    setIsPlaying(true);
  };

  return (
    <div className="space-y-5">
      {/* Page Header & Riwayah Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-medium text-[#0D5C4B] dark:text-[#D9B563]">
            {riwayah === 'warsh'
              ? 'مصحف رواية ورش عن نافع · طريق الأزرق'
              : 'مصحف رواية حفص عن عاصم · بالرسم العثماني'}
          </p>
          <h1 className="font-sacred text-3xl sm:text-4xl font-bold text-[#14251F] dark:text-[#F4EFE4]">
            المصحف الشريف
          </h1>
        </div>

        {/* Distinct Hafs / Warsh Riwayah Switcher */}
        <div
          role="radiogroup"
          aria-label="اختيار الرواية"
          className="inline-flex p-1.5 rounded-2xl bg-[#F3EDE0] dark:bg-[#101E1A] border border-[#E6DFCE] dark:border-[#1E332D] self-start lg:self-auto"
        >
          <button
            type="button"
            role="radio"
            aria-checked={riwayah === 'hafs'}
            onClick={() => {
              setIsPlaying(false);
              setRiwayah('hafs');
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              riwayah === 'hafs'
                ? 'bg-[#0D5C4B] text-[#FAF7F0] dark:bg-[#1D483C] dark:text-[#E7C97B] shadow-xs'
                : 'text-[#54645C] dark:text-[#9BB0A7] hover:text-[#14251F] dark:hover:text-[#F4EFE4]'
            }`}
          >
            رواية حفص عن عاصم
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={riwayah === 'warsh'}
            onClick={() => {
              setIsPlaying(false);
              setRiwayah('warsh');
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              riwayah === 'warsh'
                ? 'bg-[#0D5C4B] text-[#FAF7F0] dark:bg-[#1D483C] dark:text-[#E7C97B] shadow-xs'
                : 'text-[#54645C] dark:text-[#9BB0A7] hover:text-[#14251F] dark:hover:text-[#F4EFE4]'
            }`}
          >
            رواية ورش عن نافع
          </button>
        </div>
      </div>

      {/* Last-Read Resume Strip */}
      {lastReadPosition && (
        <div className="rounded-2xl bg-[#EFF8F4] dark:bg-[#122620] border border-[#0D5C4B]/20 dark:border-[#2DD4A8]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#14251F] dark:text-[#E8EFEA] min-w-0">
            <BookMarked className="w-4 h-4 text-[#0D5C4B] dark:text-[#D9B563] shrink-0" />
            <span className="truncate">
              آخر موضع قراءة محفوظ:{' '}
              <strong className="font-bold">
                سورة {lastReadPosition.surahNameAr}
              </strong>{' '}
              · الآية {toArabicDigits(lastReadPosition.ayahNumber)} · صفحة{' '}
              {toArabicDigits(lastReadPosition.page)} (
              {lastReadPosition.riwayah === 'warsh' ? 'ورش' : 'حفص'})
            </span>
          </div>
          <button
            type="button"
            onClick={handleResumeLastRead}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#0D5C4B] hover:bg-[#0A4A3C] text-[#FAF7F0] dark:bg-[#229A7B] dark:text-[#071813] text-xs font-bold whitespace-nowrap transition-colors"
          >
            متابعة القراءة
          </button>
        </div>
      )}

      {/* Navigation, Browse Mode, Search & Tools Toolbar */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-4 sm:p-5 space-y-4">
        {/* Row 1: Browse Mode Tabs + Target Selector + Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Browse by Surah / Juz / Page */}
          <div
            role="tablist"
            aria-label="طريقة تصفح المصحف"
            className="inline-flex p-1 rounded-xl bg-[#F3EDE0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#1F352E] shrink-0 self-start"
          >
            {(
              [
                { id: 'surah', label: 'السور' },
                { id: 'juz', label: 'الأجزاء' },
                { id: 'page', label: 'الصفحات' },
              ] as Array<{ id: MushafBrowseMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mushafBrowseMode === tab.id}
                onClick={() => {
                  setIsPlaying(false);
                  setMushafBrowseMode(tab.id);
                }}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  mushafBrowseMode === tab.id
                    ? 'bg-[#FFFFFF] dark:bg-[#19342C] text-[#0D5C4B] dark:text-[#E7C97B] shadow-xs'
                    : 'text-[#607068] dark:text-[#8DA39A] hover:text-[#14251F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Contextual Picker (Surah / Juz / Page) */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {mushafBrowseMode === 'surah' && (
              <>
                <label htmlFor="mushaf-surah-select" className="sr-only">
                  اختيار السورة
                </label>
                <select
                  id="mushaf-surah-select"
                  value={selectedSurahNumber}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setSelectedSurahNumber(Number(e.target.value));
                  }}
                  className="min-h-[42px] flex-1 sm:w-52 rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] px-3 text-sm font-semibold text-[#14251F] dark:text-[#F4EFE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C4B]"
                >
                  {SURAH_LIST.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicDigits(s.number)}. سورة {s.nameAr}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowSurahDirectory((prev) => !prev)}
                  className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                    showSurahDirectory
                      ? 'bg-[#0D5C4B] text-[#FAF7F0] border-[#0D5C4B] dark:bg-[#1B4237] dark:text-[#E7C97B]'
                      : 'bg-[#FAF7F0] dark:bg-[#0D1916] border-[#E6DFCE] dark:border-[#243B34] text-[#42524B] dark:text-[#B4C5BE]'
                  }`}
                >
                  فهرس السور
                </button>
              </>
            )}

            {mushafBrowseMode === 'juz' && (
              <>
                <label htmlFor="mushaf-juz-select" className="sr-only">
                  اختيار الجزء
                </label>
                <select
                  id="mushaf-juz-select"
                  value={selectedJuzNumber}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setSelectedJuzNumber(Number(e.target.value));
                  }}
                  className="min-h-[42px] flex-1 sm:w-64 rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] px-3 text-sm font-semibold text-[#14251F] dark:text-[#F4EFE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C4B]"
                >
                  {JUZ_LIST.map((j) => (
                    <option key={j.number} value={j.number}>
                      {j.nameAr} (ص {toArabicDigits(j.startPage)}–
                      {toArabicDigits(j.endPage)})
                    </option>
                  ))}
                </select>
              </>
            )}

            {mushafBrowseMode === 'page' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepNavigation('prev')}
                  disabled={selectedPageNumber <= 1}
                  aria-label="الصفحة السابقة"
                  className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-[#E6DFCE] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0D1916] disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] px-3 min-h-[42px]">
                  <span className="text-xs text-[#607068] dark:text-[#8DA39A]">
                    صفحة
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    aria-label="رقم الصفحة"
                    value={selectedPageNumber}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= 604) {
                        setSelectedPageNumber(val);
                      }
                    }}
                    className="w-14 bg-transparent text-center text-sm font-bold tabular-nums text-[#14251F] dark:text-[#F4EFE4] focus:outline-none"
                  />
                  <span className="text-xs text-[#607068] dark:text-[#8DA39A] tabular-nums">
                    / ٦٠٤
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleStepNavigation('next')}
                  disabled={selectedPageNumber >= 604}
                  aria-label="الصفحة التالية"
                  className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-[#E6DFCE] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0D1916] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Instant Keyword Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#607068] dark:text-[#8DA39A] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث فوري في الآيات أو السور (مثال: العسر، الرحمن)..."
              className="w-full min-h-[42px] pr-10 pl-9 py-2 rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] text-sm text-[#14251F] dark:text-[#F4EFE4] placeholder:text-[#7B8B83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C4B] dark:focus-visible:ring-[#2DD4A8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-[#607068] hover:text-[#14251F]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Instant Search Results Panel */}
        {searchQuery.trim().length > 0 && (
          <div className="pt-3 border-t border-[#EFE9DB] dark:border-[#1D302A] space-y-3">
            {matchingSurahs.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#607068] dark:text-[#8DA39A]">
                  سور مطابقة
                </p>
                <div className="flex flex-wrap gap-2">
                  {matchingSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => handleJumpToVerse(s.number, 1)}
                      className="min-h-[36px] px-3 py-1 rounded-xl bg-[#FAF7F0] dark:bg-[#172823] border border-[#E6DFCE] dark:border-[#243B34] text-xs font-bold text-[#0D5C4B] dark:text-[#E7C97B] hover:border-[#0D5C4B]"
                    >
                      {toArabicDigits(s.number)}. سورة {s.nameAr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchQuery.trim().length >= 2 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#607068] dark:text-[#8DA39A]">
                  <span>نتائج البحث في الآيات</span>
                  {searching && (
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      جارٍ البحث...
                    </span>
                  )}
                </div>

                {!searching && searchResults.length === 0 ? (
                  <p className="text-xs text-[#607068] dark:text-[#8DA39A] py-2">
                    لم يتم العثور على آيات مطابقة لكلمة «{searchQuery}».
                  </p>
                ) : (
                  <div className="max-h-60 overflow-y-auto divide-y divide-[#EFE9DB] dark:divide-[#1D302A] rounded-xl border border-[#EFE9DB] dark:border-[#1D302A]">
                    {searchResults.map((res) => (
                      <button
                        key={res.key}
                        type="button"
                        onClick={() =>
                          handleJumpToVerse(res.surahNumber, res.numberInSurah)
                        }
                        className="w-full text-right p-3 hover:bg-[#FAF7F0] dark:hover:bg-[#172823] transition-colors space-y-1"
                      >
                        <p className="font-quran text-base text-[#14251F] dark:text-[#F4EFE4] leading-relaxed">
                          {res.text}
                        </p>
                        <p className="text-[11px] text-[#0D5C4B] dark:text-[#D9B563] font-semibold tabular-nums">
                          سورة {res.surahNameAr} · الآية{' '}
                          {toArabicDigits(res.numberInSurah)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Row 2: Reading Tools (Font Size, Display Mode, Save Position, Bookmarks, Multi-Tafsir) */}
        <div className="pt-3 border-t border-[#EFE9DB] dark:border-[#1D302A] flex flex-wrap items-center justify-between gap-2.5">
          {/* Font Size Stepper + Layout Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#FAF7F0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#243B34] p-1">
              <button
                type="button"
                onClick={() =>
                  setMushafFontSize(Math.max(20, mushafFontSize - 2))
                }
                disabled={mushafFontSize <= 20}
                aria-label="تصغير الخط"
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#EFE9DB] dark:hover:bg-[#172823] disabled:opacity-35"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-bold tabular-nums text-[#14251F] dark:text-[#F4EFE4]">
                حجم الخط {toArabicDigits(mushafFontSize)}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMushafFontSize(Math.min(40, mushafFontSize + 2))
                }
                disabled={mushafFontSize >= 40}
                aria-label="تكبير الخط"
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#EFE9DB] dark:hover:bg-[#172823] disabled:opacity-35"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#F3EDE0] dark:bg-[#0D1916] border border-[#E6DFCE] dark:border-[#1F352E]">
              <button
                type="button"
                onClick={() => setDisplayLayout('mushaf')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  displayLayout === 'mushaf'
                    ? 'bg-[#FFFFFF] dark:bg-[#19342C] text-[#0D5C4B] dark:text-[#E7C97B] shadow-xs'
                    : 'text-[#607068] dark:text-[#8DA39A]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>المصحف</span>
              </button>
              <button
                type="button"
                onClick={() => setDisplayLayout('list')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  displayLayout === 'list'
                    ? 'bg-[#FFFFFF] dark:bg-[#19342C] text-[#0D5C4B] dark:text-[#E7C97B] shadow-xs'
                    : 'text-[#607068] dark:text-[#8DA39A]'
                }`}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                <span>آية بآية</span>
              </button>
            </div>
          </div>

          {/* Save Last-Read, Bookmarks Panel Toggle, Compare Tafsir */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveCurrentPosition()}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FAF7F0] hover:bg-[#F3EDE0] dark:bg-[#172823] dark:hover:bg-[#1E332D] border border-[#E6DFCE] dark:border-[#243B34] text-xs font-semibold text-[#14251F] dark:text-[#F4EFE4] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4 text-[#0D5C4B] dark:text-[#2DD4A8]" />
                  <span className="text-[#0D5C4B] dark:text-[#2DD4A8]">
                    حُفظ موضع القراءة
                  </span>
                </>
              ) : (
                <>
                  <BookMarked className="w-4 h-4 text-[#B58B3B] dark:text-[#D9B563]" />
                  <span>حفظ موضع القراءة</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowBookmarksPanel((prev) => !prev)}
              aria-expanded={showBookmarksPanel}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showBookmarksPanel
                  ? 'bg-[#F5EBD4] text-[#8F6922] border-[#B58B3B]/40 dark:bg-[#2A2618] dark:text-[#E7C97B]'
                  : 'bg-[#FAF7F0] dark:bg-[#172823] border-[#E6DFCE] dark:border-[#243B34] text-[#42524B] dark:text-[#B4C5BE]'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span className="tabular-nums">
                العلامات ({toArabicDigits(quranBookmarks.length)})
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                navigateTo('tafsir', { surahNumber: selectedSurahNumber })
              }
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FAF7F0] hover:bg-[#F3EDE0] dark:bg-[#172823] dark:hover:bg-[#1E332D] border border-[#E6DFCE] dark:border-[#243B34] text-xs font-semibold text-[#0D5C4B] dark:text-[#D9B563] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Columns2 className="w-4 h-4" />
              <span>التفسير المقارن</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable 114-Surah Directory */}
      {showSurahDirectory && (
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#14251F] dark:text-[#F4EFE4]">
              فهرس السور الكامل (١١٤ سورة)
            </h2>
            <button
              type="button"
              onClick={() => setShowSurahDirectory(false)}
              className="text-xs font-semibold text-[#607068] hover:text-[#14251F]"
            >
              إغلاق
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-72 overflow-y-auto pl-1">
            {SURAH_LIST.map((s) => {
              const active =
                mushafBrowseMode === 'surah' && s.number === selectedSurahNumber;
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => handleJumpToVerse(s.number, 1)}
                  className={`text-right p-3 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#EFF8F4] dark:bg-[#163028] border-[#0D5C4B] dark:border-[#2DD4A8]'
                      : 'bg-[#FAF7F0] dark:bg-[#0D1916] border-[#EFE9DB] dark:border-[#1D302A] hover:border-[#0D5C4B]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#14251F] dark:text-[#F4EFE4]">
                      {s.nameAr}
                    </span>
                    <span className="text-xs font-semibold text-[#0D5C4B] dark:text-[#D9B563] tabular-nums">
                      {toArabicDigits(s.number)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#607068] dark:text-[#8DA39A] mt-0.5 tabular-nums">
                    {s.revelationType} · {toArabicDigits(s.ayahCount)} آية · ص{' '}
                    {toArabicDigits(s.startPage)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Expandable Ayah Bookmarks Panel */}
      {showBookmarksPanel && (
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#14251F] dark:text-[#F4EFE4]">
              العلامات المرجعية المحفوظة
            </h2>
            <button
              type="button"
              onClick={() => setShowBookmarksPanel(false)}
              className="text-xs font-semibold text-[#607068] hover:text-[#14251F]"
            >
              إغلاق
            </button>
          </div>

          {quranBookmarks.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#607068] dark:text-[#8DA39A] py-3">
              لم تحفظ أي علامات مرجعية بعد. اضغط على أي آية لفتح التفسير وحفظها في
              علاماتك.
            </p>
          ) : (
            <div className="divide-y divide-[#EFE9DB] dark:divide-[#1D302A]">
              {quranBookmarks.map((bm) => (
                <div
                  key={bm.key}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleJumpToVerse(bm.surahNumber, bm.ayahNumber)
                    }
                    className="text-right flex-1 min-w-0 group"
                  >
                    <p className="font-quran text-base text-[#14251F] dark:text-[#F4EFE4] truncate group-hover:text-[#0D5C4B] dark:group-hover:text-[#E7C97B]">
                      {bm.textSnippet}
                    </p>
                    <p className="text-[11px] text-[#607068] dark:text-[#8DA39A] mt-0.5 tabular-nums">
                      سورة {bm.surahNameAr} · الآية{' '}
                      {toArabicDigits(bm.ayahNumber)} · صفحة{' '}
                      {toArabicDigits(bm.page)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toggleQuranBookmark({
                        key: bm.key,
                        surahNumber: bm.surahNumber,
                        surahNameAr: bm.surahNameAr,
                        numberInSurah: bm.ayahNumber,
                        text: bm.textSnippet,
                        page: bm.page,
                        juz: bm.juz,
                        riwayah: bm.riwayah,
                      })
                    }
                    aria-label="حذف العلامة"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#607068] hover:text-[#B42318] hover:bg-[#FAF7F0] dark:hover:bg-[#192C26]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Mushaf Reading Surface */}
      <article className="rounded-3xl bg-[#FFFFFF] dark:bg-[#12201C] border border-[#E6DFCE] dark:border-[#1E332D] p-5 sm:p-9 space-y-6">
        {/* Reading Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#607068] dark:text-[#8DA39A] pb-3 border-b border-[#EFE9DB] dark:border-[#1D302A]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#0D5C4B] dark:text-[#D9B563]">
              {mushafBrowseMode === 'surah'
                ? `سورة ${activeSurahMeta.nameAr}`
                : mushafBrowseMode === 'juz'
                  ? activeJuzMeta.nameAr
                  : `الصفحة ${toArabicDigits(selectedPageNumber)} من ٦٠٤`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {riwayah === 'warsh' ? 'رواية ورش عن نافع' : 'رواية حفص عن عاصم'}
            </span>
            {isOfflineFallback && (
              <>
                <span aria-hidden="true">·</span>
                <span>نسخة محلية مدمجة</span>
              </>
            )}
          </div>
          <span>اضغط على أي آية لعرض التفسير المقارن</span>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#607068] dark:text-[#8DA39A]">
            <Loader2 className="w-7 h-7 animate-spin text-[#0D5C4B] dark:text-[#2DD4A8]" />
            <span>
              جارٍ تحميل الآيات برواية{' '}
              {riwayah === 'warsh' ? 'ورش عن نافع' : 'حفص عن عاصم'}...
            </span>
          </div>
        ) : (
          <div className="space-y-8">
            {groupedSections.map((section) => {
              const sMeta = getSurahMeta(section.surahNumber);
              const startsAtAyahOne = section.verses[0]?.numberInSurah === 1;
              const showBasmalah =
                startsAtAyahOne &&
                section.surahNumber !== 1 &&
                section.surahNumber !== 9;

              return (
                <section key={`${section.surahNumber}-${section.verses[0]?.key}`}>
                  {/* Ornamental Surah Banner */}
                  <header className="text-center space-y-1.5 mb-5">
                    <h2 className="font-sacred text-2xl sm:text-3xl font-bold text-[#0D5C4B] dark:text-[#E7C97B]">
                      سورة {sMeta.nameAr}
                    </h2>
                    <p className="text-xs text-[#607068] dark:text-[#8DA39A] tabular-nums">
                      {sMeta.revelationType} · {toArabicDigits(sMeta.ayahCount)}{' '}
                      آية · الجزء {toArabicDigits(section.verses[0]?.juz ?? sMeta.startJuz)} ·
                      صفحة {toArabicDigits(section.verses[0]?.page ?? sMeta.startPage)}
                    </p>
                    <SacredDivider className="max-w-xs mx-auto pt-2" />
                  </header>

                  {showBasmalah && (
                    <p className="font-quran text-xl sm:text-2xl text-center text-[#0D5C4B] dark:text-[#D9B563] mb-6">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  )}

                  {displayLayout === 'mushaf' ? (
                    /* Classical Flowing Mushaf Layout */
                    <div
                      className="font-quran text-[#14251F] dark:text-[#F6F1E6] text-justify sm:text-center max-w-4xl mx-auto"
                      style={{
                        fontSize: `${mushafFontSize}px`,
                        lineHeight: 2.35,
                      }}
                    >
                      {section.verses.map((verse) => {
                        const isActiveAudio =
                          isPlaying && playingVerseKey === verse.key;
                        const isBookmarked = bookmarkedKeys.has(verse.key);
                        const isHighlighted = highlightedVerseKey === verse.key;

                        return (
                          <span
                            key={verse.key}
                            role="button"
                            tabIndex={0}
                            onClick={() => setTafsirVerse(verse)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setTafsirVerse(verse);
                              }
                            }}
                            title={`عرض التفسير المقارن — سورة ${verse.surahNameAr} الآية ${verse.numberInSurah}`}
                            className={`inline cursor-pointer rounded-lg px-1 py-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C4B] ${
                              isActiveAudio
                                ? 'bg-[#0D5C4B]/14 dark:bg-[#2DD4A8]/20 text-[#0A4538] dark:text-[#FFFFFF]'
                                : isHighlighted
                                  ? 'bg-[#B58B3B]/18 dark:bg-[#D9B563]/20'
                                  : 'hover:bg-[#F3EDE0] dark:hover:bg-[#192D27]'
                            }`}
                          >
                            {verse.text}{' '}
                            <span
                              className={`inline-block mx-1 text-[0.78em] ${
                                isBookmarked
                                  ? 'text-[#0D5C4B] dark:text-[#2DD4A8] font-bold'
                                  : 'text-[#B58B3B] dark:text-[#D9B563]'
                              }`}
                            >
                              ﴿{toArabicDigits(verse.numberInSurah)}﴾
                            </span>{' '}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    /* Verse-by-Verse Study Layout */
                    <div className="divide-y divide-[#EFE9DB] dark:divide-[#1D302A]">
                      {section.verses.map((verse) => {
                        const isActiveAudio =
                          isPlaying && playingVerseKey === verse.key;
                        const isBookmarked = bookmarkedKeys.has(verse.key);

                        return (
                          <div
                            key={verse.key}
                            className={`py-5 px-2 sm:px-4 rounded-xl transition-colors space-y-3 ${
                              isActiveAudio
                                ? 'bg-[#EFF8F4] dark:bg-[#152B24]'
                                : ''
                            }`}
                          >
                            <p
                              onClick={() => setTafsirVerse(verse)}
                              className="font-quran text-[#14251F] dark:text-[#F6F1E6] cursor-pointer hover:text-[#0D5C4B] dark:hover:text-[#E7C97B] transition-colors"
                              style={{
                                fontSize: `${mushafFontSize}px`,
                                lineHeight: 2.2,
                              }}
                            >
                              {verse.text}{' '}
                              <span className="text-[#B58B3B] dark:text-[#D9B563] text-[0.78em]">
                                ﴿{toArabicDigits(verse.numberInSurah)}﴾
                              </span>
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="text-[#607068] dark:text-[#8DA39A] tabular-nums">
                                {verse.surahNameAr} · الآية{' '}
                                {toArabicDigits(verse.numberInSurah)} · ص{' '}
                                {toArabicDigits(verse.page)}
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handlePlaySpecificVerse(verse)}
                                  className="min-h-[36px] px-2.5 rounded-lg text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#F3EDE0] dark:hover:bg-[#192C26] inline-flex items-center gap-1 font-semibold"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>تلاوة</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleQuranBookmark(verse)}
                                  className={`min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1 font-semibold ${
                                    isBookmarked
                                      ? 'bg-[#F5EBD4] text-[#8F6922] dark:bg-[#2A2618] dark:text-[#E7C97B]'
                                      : 'text-[#42524B] dark:text-[#B4C5BE] hover:bg-[#F3EDE0] dark:hover:bg-[#192C26]'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                                  />
                                  <span>{isBookmarked ? 'محفوظة' : 'علامة'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTafsirVerse(verse)}
                                  className="min-h-[36px] px-3 rounded-lg bg-[#EFF8F4] dark:bg-[#163028] text-[#0D5C4B] dark:text-[#2DD4A8] font-bold hover:opacity-90"
                                >
                                  التفسير المقارن
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* Bottom Prev / Next Stepper */}
        <footer className="pt-5 border-t border-[#EFE9DB] dark:border-[#1D302A] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleStepNavigation('prev')}
            disabled={
              (mushafBrowseMode === 'surah' && selectedSurahNumber <= 1) ||
              (mushafBrowseMode === 'juz' && selectedJuzNumber <= 1) ||
              (mushafBrowseMode === 'page' && selectedPageNumber <= 1)
            }
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DFCE] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0D1916] text-xs sm:text-sm font-bold text-[#14251F] dark:text-[#F4EFE4] disabled:opacity-35 inline-flex items-center gap-2 hover:border-[#0D5C4B]"
          >
            <ChevronRight className="w-4 h-4" />
            <span>
              {mushafBrowseMode === 'page'
                ? 'الصفحة السابقة'
                : mushafBrowseMode === 'juz'
                  ? 'الجزء السابق'
                  : 'السورة السابقة'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleStepNavigation('next')}
            disabled={
              (mushafBrowseMode === 'surah' && selectedSurahNumber >= 114) ||
              (mushafBrowseMode === 'juz' && selectedJuzNumber >= 30) ||
              (mushafBrowseMode === 'page' && selectedPageNumber >= 604)
            }
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DFCE] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0D1916] text-xs sm:text-sm font-bold text-[#14251F] dark:text-[#F4EFE4] disabled:opacity-35 inline-flex items-center gap-2 hover:border-[#0D5C4B]"
          >
            <span>
              {mushafBrowseMode === 'page'
                ? 'الصفحة التالية'
                : mushafBrowseMode === 'juz'
                  ? 'الجزء التالي'
                  : 'السورة التالية'}
            </span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </footer>
      </article>

      {/* Audio Recitation Bar (Hafs & Warsh Reciters) */}
      <AudioRecitationBar
        riwayah={riwayah}
        verses={verses}
        activeVerseKey={playingVerseKey}
        isPlaying={isPlaying}
        onSelectVerseKey={(key) => {
          setPlayingVerseKey(key);
          setHighlightedVerseKey(key);
        }}
        onPlayingChange={setIsPlaying}
      />

      {/* Multi-Tafsir Drawer / Modal */}
      <TafsirModal
        verse={tafsirVerse}
        onClose={() => setTafsirVerse(null)}
        isBookmarked={tafsirVerse ? bookmarkedKeys.has(tafsirVerse.key) : false}
        onToggleBookmark={toggleQuranBookmark}
        onPlayVerse={(v) => {
          handlePlaySpecificVerse(v);
        }}
        hasPrev={tafsirIndex > 0}
        hasNext={tafsirIndex >= 0 && tafsirIndex < verses.length - 1}
        onPrevVerse={() => {
          if (tafsirIndex > 0) setTafsirVerse(verses[tafsirIndex - 1]);
        }}
        onNextVerse={() => {
          if (tafsirIndex >= 0 && tafsirIndex < verses.length - 1) {
            setTafsirVerse(verses[tafsirIndex + 1]);
          }
        }}
      />
    </div>
  );
}
