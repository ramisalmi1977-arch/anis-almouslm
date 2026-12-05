import { KHATMAH_40_DAYS } from '../data/mockData';
import { JUZ_LIST, SURAH_LIST } from '../data/quranMetadata';
import type {
  JuzMeta,
  KhatmahCatchUpMode,
  KhatmahDayPlan,
  KhatmahPaceDays,
  KhatmahProgress,
  KhatmahSummaryMetrics,
  SurahMeta,
} from '../types';
import { toArabicDigits } from './islamicTime';

export const TOTAL_MUSHAF_PAGES = 604;
export const TOTAL_HIZBS = 60;

export interface KhatmahPaceOption {
  days: KhatmahPaceDays;
  titleAr: string;
  subtitleAr: string;
  pagesPerDay: number;
  hizbLabel: string;
  badgeNoteAr?: string;
}

export const KHATMAH_PACE_OPTIONS: KhatmahPaceOption[] = [
  {
    days: 40,
    titleAr: '٤٠ يوماً',
    subtitleAr: 'خطة ميسّرة تضمن ختمة كل ٤٠ يوماً',
    pagesPerDay: 15,
    hizbLabel: '١.٥ حزب يومياً',
    badgeNoteAr: 'الافتراضي الموصى به',
  },
  {
    days: 30,
    titleAr: '٣٠ يوماً',
    subtitleAr: 'ختمة شهرية — جزء كامل يومياً',
    pagesPerDay: 20,
    hizbLabel: 'حزبان (جزء) يومياً',
  },
  {
    days: 20,
    titleAr: '٢٠ يوماً',
    subtitleAr: 'وتيرة متقدمة — جزء ونصف يومياً',
    pagesPerDay: 30,
    hizbLabel: '٣ أحزاب يومياً',
  },
  {
    days: 15,
    titleAr: '١٥ يوماً',
    subtitleAr: 'ختمة نصف شهرية — جزءان يومياً',
    pagesPerDay: 40,
    hizbLabel: '٤ أحزاب يومياً',
  },
  {
    days: 10,
    titleAr: '١٠ أيام',
    subtitleAr: 'وتيرة مكثفة — ٣ أجزاء يومياً',
    pagesPerDay: 60,
    hizbLabel: '٦ أحزاب يومياً',
  },
];

export const REMINDER_TIME_PRESETS: Array<{ labelAr: string; time: string }> = [
  { labelAr: 'بعد الفجر', time: '05:30' },
  { labelAr: 'الضحى', time: '09:30' },
  { labelAr: 'بعد العصر', time: '16:00' },
  { labelAr: 'بعد المغرب', time: '18:30' },
  { labelAr: 'قبل النوم', time: '21:30' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDaysToDateKey(key: string, deltaDays: number): string {
  const dt = parseLocalDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const from = parseLocalDateKey(fromKey);
  const to = parseLocalDateKey(toKey);
  const msPerDay = 86_400_000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function formatDateKeyAr(key: string): string {
  try {
    const dt = parseLocalDateKey(key);
    return new Intl.DateTimeFormat('ar-SA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return key;
  }
}

export function getJuzForPage(page: number): JuzMeta {
  const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(page)));
  const found = JUZ_LIST.find(
    (j) => clamped >= j.startPage && clamped <= j.endPage,
  );
  return found ?? JUZ_LIST[0];
}

export function getSurahForPage(page: number): SurahMeta {
  const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(page)));
  let matched = SURAH_LIST[0];
  for (const s of SURAH_LIST) {
    if (s.startPage <= clamped) {
      matched = s;
    } else {
      break;
    }
  }
  return matched;
}

function formatHizbForPace(pagesCount: number): string {
  const hizbs = (pagesCount / TOTAL_MUSHAF_PAGES) * TOTAL_HIZBS;
  const rounded = Math.round(hizbs * 2) / 2;
  if (rounded === 1) return 'حزب واحد';
  if (rounded === 2) return 'حزبان (جزء)';
  if (rounded === 1.5) return '١.٥ حزب';
  if (rounded === 3) return '٣ أحزاب (١.٥ جزء)';
  if (rounded === 4) return '٤ أحزاب (جزءان)';
  if (rounded === 6) return '٦ أحزاب (٣ أجزاء)';
  const formatted = Number.isInteger(rounded)
    ? toArabicDigits(rounded)
    : toArabicDigits(rounded.toFixed(1));
  return `${formatted} حزب`;
}

export function buildKhatmahPlan(targetDays: KhatmahPaceDays): KhatmahDayPlan[] {
  if (targetDays === 40) {
    return KHATMAH_40_DAYS.map((item) => {
      const pagesCount = item.endPage - item.startPage + 1;
      const startSurah = getSurahForPage(item.startPage);
      return {
        ...item,
        pagesCount,
        hizbLabel: formatHizbForPace(pagesCount),
        startSurahNumber: startSurah.number,
      };
    });
  }

  const plan: KhatmahDayPlan[] = [];
  for (let day = 1; day <= targetDays; day++) {
    const startPage =
      day === 1
        ? 1
        : Math.round(((day - 1) * TOTAL_MUSHAF_PAGES) / targetDays) + 1;
    const endPage =
      day === targetDays
        ? TOTAL_MUSHAF_PAGES
        : Math.round((day * TOTAL_MUSHAF_PAGES) / targetDays);

    const safeStart = Math.min(startPage, TOTAL_MUSHAF_PAGES);
    const safeEnd = Math.max(safeStart, Math.min(endPage, TOTAL_MUSHAF_PAGES));
    const pagesCount = safeEnd - safeStart + 1;

    const startSurah = getSurahForPage(safeStart);
    const endSurah = getSurahForPage(safeEnd);
    const startJuz = getJuzForPage(safeStart);
    const endJuz = getJuzForPage(safeEnd);

    const juzLabel =
      startJuz.number === endJuz.number
        ? day === targetDays
          ? `الجزء ${toArabicDigits(endJuz.number)} (ختم القرآن)`
          : `الجزء ${toArabicDigits(startJuz.number)}`
        : `الجزء ${toArabicDigits(startJuz.number)} – ${toArabicDigits(endJuz.number)}`;

    const fromRef = `سورة ${startSurah.nameAr}`;
    const toRef =
      endSurah.number === startSurah.number
        ? `سورة ${endSurah.nameAr} (ص ${toArabicDigits(safeEnd)})`
        : `سورة ${endSurah.nameAr}`;

    const rangeTitle =
      startSurah.number === endSurah.number
        ? `${fromRef} · ص ${toArabicDigits(safeStart)} – ${toArabicDigits(safeEnd)}`
        : `من ${fromRef} إلى ${toRef}`;

    plan.push({
      day,
      startPage: safeStart,
      endPage: safeEnd,
      pagesCount,
      hizbLabel: formatHizbForPace(pagesCount),
      juzLabel,
      rangeTitle,
      fromRef,
      toRef,
      startSurahNumber: startSurah.number,
    });
  }

  return plan;
}

export function normalizeKhatmahProgress(
  raw: Partial<KhatmahProgress> | null | undefined,
): KhatmahProgress {
  const validPaces: KhatmahPaceDays[] = [40, 30, 20, 15, 10];
  const targetDays: KhatmahPaceDays =
    raw?.targetDays && validPaces.includes(raw.targetDays)
      ? raw.targetDays
      : 40;

  const completedDays = Array.isArray(raw?.completedDays)
    ? Array.from(
        new Set(
          raw.completedDays.filter(
            (d) => typeof d === 'number' && d >= 1 && d <= targetDays,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];

  const plan = buildKhatmahPlan(targetDays);
  const derivedPagesFromDays = completedDays.reduce((sum, dayNum) => {
    const entry = plan[dayNum - 1];
    return sum + (entry ? entry.pagesCount : 0);
  }, 0);

  const rawCurrentPage =
    typeof raw?.currentPage === 'number' && !Number.isNaN(raw.currentPage)
      ? Math.max(0, Math.min(TOTAL_MUSHAF_PAGES, Math.round(raw.currentPage)))
      : derivedPagesFromDays;

  const currentPage = Math.max(rawCurrentPage, derivedPagesFromDays);

  const startedAt =
    typeof raw?.startedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startedAt)
      ? raw.startedAt
      : getLocalDateKey();

  const activityDates = Array.isArray(raw?.activityDates)
    ? Array.from(
        new Set(
          raw.activityDates.filter(
            (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
          ),
        ),
      ).sort()
    : completedDays.length > 0
      ? [getLocalDateKey()]
      : [];

  const completedKhatmahsCount =
    typeof raw?.completedKhatmahsCount === 'number' &&
    raw.completedKhatmahsCount >= 0
      ? raw.completedKhatmahsCount
      : 0;

  return {
    targetDays,
    completedDays,
    currentPage: Math.min(TOTAL_MUSHAF_PAGES, currentPage),
    startedAt,
    activityDates,
    completedKhatmahsCount,
    catchUpDailyPages: raw?.catchUpDailyPages ?? null,
    catchUpNoteAr: raw?.catchUpNoteAr ?? null,
  };
}

export function computeStreakStats(
  activityDates: string[],
  now: Date = new Date(),
): { currentStreak: number; bestStreak: number; isTodayLogged: boolean } {
  const uniqueSorted = Array.from(new Set(activityDates)).sort();
  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, bestStreak: 0, isTodayLogged: false };
  }

  const todayKey = getLocalDateKey(now);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const dateSet = new Set(uniqueSorted);
  const isTodayLogged = dateSet.has(todayKey);

  // Calculate best streak across all history
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const diff = diffDaysBetweenKeys(uniqueSorted[i - 1], uniqueSorted[i]);
    if (diff === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (diff > 1) {
      running = 1;
    }
  }

  // Calculate current active streak (anchored to today or yesterday)
  let currentStreak = 0;
  let cursor = isTodayLogged
    ? todayKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    isTodayLogged,
  };
}

export function computeKhatmahMetrics(
  progress: KhatmahProgress,
  plan: KhatmahDayPlan[],
  now: Date = new Date(),
): KhatmahSummaryMetrics {
  const todayKey = getLocalDateKey(now);
  const elapsedRaw = diffDaysBetweenKeys(progress.startedAt, todayKey);
  const elapsedDays = Math.max(0, elapsedRaw);
  const expectedDayNumber = Math.min(progress.targetDays, elapsedDays + 1);

  const completedPages = Math.min(TOTAL_MUSHAF_PAGES, Math.max(0, progress.currentPage));
  const remainingPages = Math.max(0, TOTAL_MUSHAF_PAGES - completedPages);
  const overallPercent = Math.min(
    100,
    Math.round((completedPages / TOTAL_MUSHAF_PAGES) * 100),
  );
  const isAllCompleted =
    completedPages >= TOTAL_MUSHAF_PAGES ||
    progress.completedDays.length >= progress.targetDays;

  // Next page to read (1..604)
  const currentPage = isAllCompleted
    ? TOTAL_MUSHAF_PAGES
    : Math.min(TOTAL_MUSHAF_PAGES, completedPages + 1);
  const juzMeta = getJuzForPage(currentPage);
  const surahMeta = getSurahForPage(currentPage);

  const baseDailyPages = Math.ceil(TOTAL_MUSHAF_PAGES / progress.targetDays);
  const dailyPagesTarget =
    progress.catchUpDailyPages && progress.catchUpDailyPages > baseDailyPages
      ? progress.catchUpDailyPages
      : baseDailyPages;

  // Expected pages completed before today (previous elapsed days) so user isn't marked "behind" on morning of Day 1
  const expectedCompletedDaysBeforeToday = Math.min(
    progress.targetDays,
    elapsedDays,
  );
  const expectedPagesByToday =
    expectedCompletedDaysBeforeToday === 0
      ? 0
      : plan[expectedCompletedDaysBeforeToday - 1]?.endPage ??
        Math.min(
          TOTAL_MUSHAF_PAGES,
          expectedCompletedDaysBeforeToday * baseDailyPages,
        );

  const pagesBehind = isAllCompleted
    ? 0
    : Math.max(0, expectedPagesByToday - completedPages);
  const daysBehind =
    pagesBehind > 0 ? Math.max(1, Math.round(pagesBehind / baseDailyPages)) : 0;
  const isBehindSchedule = pagesBehind >= Math.max(5, Math.floor(baseDailyPages * 0.5));

  const todayExpectedEndPage =
    plan[expectedDayNumber - 1]?.endPage ??
    Math.min(TOTAL_MUSHAF_PAGES, expectedDayNumber * baseDailyPages);
  const isAheadOfSchedule =
    !isAllCompleted && completedPages > todayExpectedEndPage;

  const remainingCalendarDays = Math.max(
    1,
    progress.targetDays - elapsedDays,
  );
  const remainingDaysToTarget = isAllCompleted
    ? 0
    : Math.max(1, Math.ceil(remainingPages / dailyPagesTarget));

  const finishDateKey = addDaysToDateKey(
    todayKey,
    Math.max(0, remainingDaysToTarget - (isAllCompleted ? 0 : 1)),
  );

  const streakStats = computeStreakStats(progress.activityDates, now);

  return {
    totalPages: TOTAL_MUSHAF_PAGES,
    targetDays: progress.targetDays,
    completedDaysCount: progress.completedDays.length,
    completedPages,
    remainingPages,
    overallPercent,
    currentPage,
    currentJuz: juzMeta.number,
    currentJuzNameAr: juzMeta.nameAr,
    currentSurahNameAr: surahMeta.nameAr,
    dailyPagesTarget,
    dailyHizbLabel: formatHizbForPace(dailyPagesTarget),
    elapsedDays,
    expectedDayNumber,
    expectedPagesByToday,
    pagesBehind,
    daysBehind,
    isBehindSchedule,
    isAheadOfSchedule,
    remainingDaysToTarget: isAllCompleted
      ? 0
      : Math.min(99, Math.max(remainingDaysToTarget, 1)),
    estimatedFinishDateAr: isAllCompleted
      ? 'مكتملة بحمد الله'
      : formatDateKeyAr(finishDateKey),
    currentStreak: streakStats.currentStreak,
    bestStreak: streakStats.bestStreak,
    isTodayLogged: streakStats.isTodayLogged,
    isAllCompleted,
  };
}

export interface CatchUpOption {
  mode: KhatmahCatchUpMode;
  titleAr: string;
  descriptionAr: string;
  newDailyPages: number;
  extraPagesPerDay: number;
  newFinishDateAr: string;
  applyLabelAr: string;
}

export function computeCatchUpOptions(
  metrics: KhatmahSummaryMetrics,
  progress: KhatmahProgress,
  now: Date = new Date(),
): CatchUpOption[] {
  const todayKey = getLocalDateKey(now);
  const baseDailyPages = Math.ceil(TOTAL_MUSHAF_PAGES / progress.targetDays);
  const remainingCalendarDays = Math.max(
    1,
    progress.targetDays - metrics.elapsedDays,
  );

  // 1. Spread gently across remaining days to keep original finish date
  const spreadDaily = Math.min(
    60,
    Math.max(baseDailyPages + 1, Math.ceil(metrics.remainingPages / remainingCalendarDays)),
  );
  const spreadExtra = Math.max(1, spreadDaily - baseDailyPages);
  const originalEndKey = addDaysToDateKey(
    progress.startedAt,
    progress.targetDays - 1,
  );

  // 2. Gentle 5-day catch-up sprint
  const sprintDays = Math.min(5, Math.max(2, remainingCalendarDays));
  const sprintExtra = Math.max(1, Math.ceil(metrics.pagesBehind / sprintDays));
  const sprintDaily = Math.min(60, baseDailyPages + sprintExtra);
  const sprintFinishKey = addDaysToDateKey(
    todayKey,
    Math.max(1, Math.ceil(metrics.remainingPages / baseDailyPages) - 1),
  );

  // 3. Re-anchor start date gently (keep comfortable base pace)
  const extendedDaysNeeded = Math.max(
    1,
    Math.ceil(metrics.remainingPages / baseDailyPages),
  );
  const extendedEndKey = addDaysToDateKey(todayKey, extendedDaysNeeded - 1);

  return [
    {
      mode: 'spread',
      titleAr: 'توزيع الفائت بهدوء على باقي الأيام',
      descriptionAr: `زيادة يسيرة (+${toArabicDigits(spreadExtra)} صفحات يومياً) للحفاظ على موعد الختم الأصلي دون ضغط.`,
      newDailyPages: spreadDaily,
      extraPagesPerDay: spreadExtra,
      newFinishDateAr: formatDateKeyAr(originalEndKey),
      applyLabelAr: `اعتماد ${toArabicDigits(spreadDaily)} صفحة/يوم`,
    },
    {
      mode: 'sprint5',
      titleAr: `تدارك خلال ${toArabicDigits(sprintDays)} أيام قادمة`,
      descriptionAr: `أضف ${toArabicDigits(sprintExtra)} صفحات فقط لأيام معدودة لتعود لمسارك الطبيعي سريعاً.`,
      newDailyPages: sprintDaily,
      extraPagesPerDay: sprintExtra,
      newFinishDateAr: formatDateKeyAr(sprintFinishKey),
      applyLabelAr: `تطبيق ورد ${toArabicDigits(sprintDaily)} صفحة`,
    },
    {
      mode: 'extend',
      titleAr: 'الاستمرار بوتيرتك المريحة وتحديث الجدول',
      descriptionAr: `حافظ على معدل ${toArabicDigits(baseDailyPages)} صفحة يومياً وأعد ضبط تاريخ البداية ليتوافق مع صفحتك الحالية بلا توتر.`,
      newDailyPages: baseDailyPages,
      extraPagesPerDay: 0,
      newFinishDateAr: formatDateKeyAr(extendedEndKey),
      applyLabelAr: 'مواءمة الجدول الآن',
    },
  ];
}
