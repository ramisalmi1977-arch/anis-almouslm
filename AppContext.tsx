import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CALCULATION_METHODS, CITIES } from '../data/mockData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type {
  ActiveLocationInfo,
  AdhkarPeriod,
  AppSettings,
  AsrJuristicMethod,
  BrowserNotificationSupport,
  CityOption,
  KhatmahCatchUpMode,
  KhatmahDayPlan,
  KhatmahPaceDays,
  KhatmahProgress,
  KhatmahReminderConfig,
  KhatmahSummaryMetrics,
  LastReadPosition,
  MushafBrowseMode,
  NavigationIntent,
  NavSection,
  PrayerSchedule,
  PrayerTab,
  QiblaResult,
  QuranBookmark,
  QuranVerse,
  RiwayahType,
  SacredFontScale,
  SavedFavorites,
  ThemeMode,
  UserGpsLocation,
} from '../types';
import {
  addDaysToDateKey,
  buildKhatmahPlan,
  computeCatchUpOptions,
  computeKhatmahMetrics,
  getLocalDateKey,
  normalizeKhatmahProgress,
  TOTAL_MUSHAF_PAGES,
} from '../utils/khatmahPlanner';
import { toArabicDigits } from '../utils/islamicTime';
import {
  calculatePrayerTimes,
  calculateQibla,
} from '../utils/prayerCalculator';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  cityId: 'makkah',
  sacredFontScale: 'md',
  calculationMethod: CALCULATION_METHODS[0],
};

const DEFAULT_KHATMAH: KhatmahProgress = {
  targetDays: 40,
  completedDays: [],
  currentPage: 0,
  startedAt: getLocalDateKey(),
  activityDates: [],
  completedKhatmahsCount: 0,
  catchUpDailyPages: null,
  catchUpNoteAr: null,
};

const DEFAULT_KHATMAH_REMINDER: KhatmahReminderConfig = {
  enabled: false,
  time: '20:30',
  lastNotifiedDate: null,
  snoozeUntilIso: null,
};

const DEFAULT_FAVORITES: SavedFavorites = {
  ayahIds: [],
  hadithIds: [],
  duaIds: [],
};

export type GeoStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ActiveInAppReminder {
  title: string;
  body: string;
  targetPage: number;
  dayNumber: number;
}

function readBrowserNotificationSupport(): BrowserNotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const perm = window.Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'unsupported';
}

interface AppContextValue {
  activeSection: NavSection;
  navigateTo: (section: NavSection, intent?: NavigationIntent) => void;
  adhkarPeriod: AdhkarPeriod;
  setAdhkarPeriod: (period: AdhkarPeriod) => void;
  prayerTab: PrayerTab;
  setPrayerTab: (tab: PrayerTab) => void;

  // Mushaf & Multi-Tafsir state
  riwayah: RiwayahType;
  setRiwayah: (riwayah: RiwayahType) => void;
  mushafBrowseMode: MushafBrowseMode;
  setMushafBrowseMode: (mode: MushafBrowseMode) => void;
  selectedSurahNumber: number;
  setSelectedSurahNumber: (surahNumber: number) => void;
  selectedJuzNumber: number;
  setSelectedJuzNumber: (juzNumber: number) => void;
  selectedPageNumber: number;
  setSelectedPageNumber: (pageNumber: number) => void;
  mushafFontSize: number;
  setMushafFontSize: (size: number) => void;
  quranBookmarks: QuranBookmark[];
  toggleQuranBookmark: (verse: QuranVerse) => void;
  lastReadPosition: LastReadPosition | null;
  saveLastReadPosition: (pos: LastReadPosition) => void;

  // Location, Prayer Times & Qibla state
  settings: AppSettings;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setCityId: (cityId: string) => void;
  setSacredFontScale: (scale: SacredFontScale) => void;
  setCalculationMethod: (method: string) => void;
  asrMethod: AsrJuristicMethod;
  setAsrMethod: (method: AsrJuristicMethod) => void;
  currentCity: CityOption;
  gpsLocation: UserGpsLocation | null;
  activeLocation: ActiveLocationInfo;
  liveSchedule: PrayerSchedule;
  qiblaInfo: QiblaResult;
  geoStatus: GeoStatus;
  geoError: string | null;
  requestGeolocation: () => void;
  clearGpsLocation: () => void;
  setManualCoordinates: (lat: number, lng: number, labelAr?: string) => void;

  // Smart Khatmah & Reminder state
  khatmah: KhatmahProgress;
  khatmahPlan: KhatmahDayPlan[];
  khatmahMetrics: KhatmahSummaryMetrics;
  todayKhatmahDay: KhatmahDayPlan;
  isTodayWirdDone: boolean;
  setKhatmahPace: (days: KhatmahPaceDays) => void;
  toggleKhatmahDay: (day: number) => void;
  updateKhatmahPage: (completedPage: number) => void;
  setKhatmahStartDate: (dateKey: string) => void;
  applyKhatmahCatchUp: (mode: KhatmahCatchUpMode) => void;
  clearKhatmahCatchUp: () => void;
  resetKhatmah: () => void;
  khatmahReminder: KhatmahReminderConfig;
  updateKhatmahReminder: (patch: Partial<KhatmahReminderConfig>) => void;
  notificationPermission: BrowserNotificationSupport;
  requestNotificationPermission: () => Promise<BrowserNotificationSupport>;
  sendTestKhatmahNotification: () => {
    ok: boolean;
    via: 'browser' | 'in_app';
    messageAr: string;
  };
  activeInAppReminder: ActiveInAppReminder | null;
  dismissInAppReminder: () => void;
  snoozeInAppReminder: (minutes?: number) => void;

  favorites: SavedFavorites;
  toggleFavoriteAyah: (id: string) => void;
  toggleFavoriteHadith: (id: string) => void;
  toggleFavoriteDua: (id: string) => void;

  adhkarCounts: Record<string, number>;
  incrementAdhkarCount: (id: string, target: number) => void;
  resetAdhkarPeriod: (ids: string[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [adhkarPeriod, setAdhkarPeriod] = useState<AdhkarPeriod>('morning');
  const [prayerTab, setPrayerTab] = useState<PrayerTab>('times');

  const [mushafBrowseMode, setMushafBrowseMode] =
    useState<MushafBrowseMode>('surah');
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(1);
  const [selectedJuzNumber, setSelectedJuzNumber] = useState<number>(1);
  const [selectedPageNumber, setSelectedPageNumber] = useState<number>(1);

  const [riwayah, setRiwayah] = useLocalStorage<RiwayahType>(
    'anees_al_muslim_riwayah',
    'hafs',
  );
  const [mushafFontSize, setMushafFontSize] = useLocalStorage<number>(
    'anees_al_muslim_mushaf_font_size',
    26,
  );
  const [quranBookmarks, setQuranBookmarks] = useLocalStorage<QuranBookmark[]>(
    'anees_al_muslim_quran_bookmarks',
    [],
  );
  const [lastReadPosition, setLastReadPosition] =
    useLocalStorage<LastReadPosition | null>(
      'anees_al_muslim_last_read',
      null,
    );

  const [settings, setSettings] = useLocalStorage<AppSettings>(
    'anees_al_muslim_settings',
    DEFAULT_SETTINGS,
  );
  const [asrMethod, setAsrMethod] = useLocalStorage<AsrJuristicMethod>(
    'anees_al_muslim_asr_method',
    'standard',
  );
  const [gpsLocation, setGpsLocation] = useLocalStorage<UserGpsLocation | null>(
    'anees_al_muslim_gps_location',
    null,
  );
  const [geoStatus, setGeoStatus] = useState<GeoStatus>(
    gpsLocation ? 'success' : 'idle',
  );
  const [geoError, setGeoError] = useState<string | null>(null);

  const [rawKhatmah, setRawKhatmah] = useLocalStorage<KhatmahProgress>(
    'anees_al_muslim_khatmah',
    DEFAULT_KHATMAH,
  );
  const khatmah = useMemo(
    () => normalizeKhatmahProgress(rawKhatmah),
    [rawKhatmah],
  );

  const [khatmahReminder, setKhatmahReminder] =
    useLocalStorage<KhatmahReminderConfig>(
      'anees_al_muslim_khatmah_reminder',
      DEFAULT_KHATMAH_REMINDER,
    );
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationSupport>(() => readBrowserNotificationSupport());
  const [activeInAppReminder, setActiveInAppReminder] =
    useState<ActiveInAppReminder | null>(null);

  const [favorites, setFavorites] = useLocalStorage<SavedFavorites>(
    'anees_al_muslim_favorites',
    DEFAULT_FAVORITES,
  );
  const [adhkarCounts, setAdhkarCounts] = useLocalStorage<
    Record<string, number>
  >('anees_al_muslim_adhkar_counts', {});

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const navigateTo = useCallback(
    (section: NavSection, intent?: NavigationIntent) => {
      if (intent?.adhkarPeriod) {
        setAdhkarPeriod(intent.adhkarPeriod);
      }
      if (intent?.prayerTab) {
        setPrayerTab(intent.prayerTab);
      }
      if (intent?.browseMode) {
        setMushafBrowseMode(intent.browseMode);
      }
      if (intent?.surahNumber) {
        setSelectedSurahNumber(intent.surahNumber);
        if (!intent.browseMode && section === 'mushaf') {
          setMushafBrowseMode('surah');
        }
      }
      if (intent?.pageNumber) {
        setSelectedPageNumber(intent.pageNumber);
        if (!intent.browseMode) {
          setMushafBrowseMode('page');
        }
      }
      if (intent?.juzNumber) {
        setSelectedJuzNumber(intent.juzNumber);
        if (!intent.browseMode) {
          setMushafBrowseMode('juz');
        }
      }
      setActiveSection(section);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const toggleQuranBookmark = useCallback(
    (verse: QuranVerse) => {
      setQuranBookmarks((prev) => {
        const exists = prev.some((b) => b.key === verse.key);
        if (exists) {
          return prev.filter((b) => b.key !== verse.key);
        }
        const entry: QuranBookmark = {
          key: verse.key,
          surahNumber: verse.surahNumber,
          surahNameAr: verse.surahNameAr,
          ayahNumber: verse.numberInSurah,
          page: verse.page,
          juz: verse.juz,
          textSnippet:
            verse.text.length > 90
              ? `${verse.text.slice(0, 90)}...`
              : verse.text,
          riwayah: verse.riwayah,
          createdAt: new Date().toISOString(),
        };
        return [entry, ...prev];
      });
    },
    [setQuranBookmarks],
  );

  const saveLastReadPosition = useCallback(
    (pos: LastReadPosition) => {
      setLastReadPosition(pos);
    },
    [setLastReadPosition],
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setSettings((prev) => ({ ...prev, theme }));
    },
    [setSettings],
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, [setSettings]);

  const setCityId = useCallback(
    (cityId: string) => {
      setSettings((prev) => ({ ...prev, cityId }));
      // Selecting a manual city switches cleanly from GPS to manual city mode
      setGpsLocation(null);
      setGeoStatus('idle');
      setGeoError(null);
    },
    [setSettings, setGpsLocation],
  );

  const setSacredFontScale = useCallback(
    (sacredFontScale: SacredFontScale) => {
      setSettings((prev) => ({ ...prev, sacredFontScale }));
    },
    [setSettings],
  );

  const setCalculationMethod = useCallback(
    (calculationMethod: string) => {
      setSettings((prev) => ({ ...prev, calculationMethod }));
    },
    [setSettings],
  );

  const requestGeolocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('error');
      setGeoError(
        'المتصفح لا يدعم تحديد الموقع الجغرافي تلقائياً. يمكنك اختيار مدينتك يدوياً من القائمة.',
      );
      return;
    }

    setGeoStatus('loading');
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lng = Number(position.coords.longitude.toFixed(5));
        const timezoneOffset = -new Date().getTimezoneOffset() / 60;

        setGpsLocation({
          lat,
          lng,
          accuracyMeters: Math.round(position.coords.accuracy),
          timezoneOffset,
          labelAr: 'موقعك الحالي (GPS)',
          updatedAt: new Date().toISOString(),
        });
        setGeoStatus('success');
        setGeoError(null);
      },
      (err) => {
        setGeoStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'تم رفض إذن الوصول إلى الموقع. يمكنك اختيار المدينة يدوياً أو إدخال الإحداثيات.',
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError(
            'انتهت مهلة تحديد الموقع. جرّب مرة أخرى أو اختر مدينتك من القائمة.',
          );
        } else {
          setGeoError(
            'تعذّر تحديد الموقع الجغرافي حالياً. اختر مدينتك يدوياً أدناه.',
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      },
    );
  }, [setGpsLocation]);

  const clearGpsLocation = useCallback(() => {
    setGpsLocation(null);
    setGeoStatus('idle');
    setGeoError(null);
  }, [setGpsLocation]);

  const setManualCoordinates = useCallback(
    (lat: number, lng: number, labelAr = 'إحداثيات مخصصة') => {
      const clampedLat = Math.max(-85, Math.min(85, lat));
      const clampedLng = Math.max(-180, Math.min(180, lng));
      const timezoneOffset = Math.round(clampedLng / 15);
      setGpsLocation({
        lat: Number(clampedLat.toFixed(5)),
        lng: Number(clampedLng.toFixed(5)),
        timezoneOffset,
        labelAr,
        updatedAt: new Date().toISOString(),
      });
      setGeoStatus('success');
      setGeoError(null);
    },
    [setGpsLocation],
  );

  const currentCity = useMemo(
    () => CITIES.find((c) => c.id === settings.cityId) ?? CITIES[0],
    [settings.cityId],
  );

  const activeLocation: ActiveLocationInfo = useMemo(() => {
    if (gpsLocation) {
      return {
        source: 'gps',
        cityId: null,
        nameAr: gpsLocation.labelAr,
        countryAr: 'إحداثيات جغرافية مباشرة',
        lat: gpsLocation.lat,
        lng: gpsLocation.lng,
        timezoneOffset: gpsLocation.timezoneOffset,
      };
    }
    return {
      source: 'city',
      cityId: currentCity.id,
      nameAr: currentCity.nameAr,
      countryAr: currentCity.countryAr,
      lat: currentCity.lat,
      lng: currentCity.lng,
      timezoneOffset: currentCity.timezoneOffset,
    };
  }, [gpsLocation, currentCity]);

  const todayKey = new Date().toISOString().slice(0, 10);

  const liveSchedule: PrayerSchedule = useMemo(() => {
    return calculatePrayerTimes({
      date: new Date(),
      lat: activeLocation.lat,
      lng: activeLocation.lng,
      timezoneOffset: activeLocation.timezoneOffset,
      methodNameAr: settings.calculationMethod,
      asrMethod,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    todayKey,
    activeLocation.lat,
    activeLocation.lng,
    activeLocation.timezoneOffset,
    settings.calculationMethod,
    asrMethod,
  ]);

  const qiblaInfo: QiblaResult = useMemo(
    () => calculateQibla(activeLocation.lat, activeLocation.lng),
    [activeLocation.lat, activeLocation.lng],
  );

  const khatmahPlan = useMemo(
    () => buildKhatmahPlan(khatmah.targetDays),
    [khatmah.targetDays],
  );

  const khatmahMetrics = useMemo(
    () => computeKhatmahMetrics(khatmah, khatmahPlan),
    [khatmah, khatmahPlan, todayKey],
  );

  const todayKhatmahDay = useMemo(() => {
    const nextUncompleted = khatmahPlan.find(
      (d) => !khatmah.completedDays.includes(d.day),
    );
    return nextUncompleted ?? khatmahPlan[khatmahPlan.length - 1];
  }, [khatmah.completedDays, khatmahPlan]);

  const isTodayWirdDone = khatmah.completedDays.includes(todayKhatmahDay.day);

  const setKhatmahPace = useCallback(
    (days: KhatmahPaceDays) => {
      setRawKhatmah((prevRaw) => {
        const prev = normalizeKhatmahProgress(prevRaw);
        const nextPlan = buildKhatmahPlan(days);
        const mappedCompletedDays = nextPlan
          .filter((d) => d.endPage <= prev.currentPage)
          .map((d) => d.day);

        return {
          ...prev,
          targetDays: days,
          completedDays: mappedCompletedDays,
          catchUpDailyPages: null,
          catchUpNoteAr: null,
        };
      });
    },
    [setRawKhatmah],
  );

  const toggleKhatmahDay = useCallback(
    (day: number) => {
      const todayLocal = getLocalDateKey();
      setRawKhatmah((prevRaw) => {
        const prev = normalizeKhatmahProgress(prevRaw);
        const plan = buildKhatmahPlan(prev.targetDays);
        const exists = prev.completedDays.includes(day);
        const completedDays = exists
          ? prev.completedDays.filter((d) => d !== day)
          : [...prev.completedDays, day].sort((a, b) => a - b);

        // Compute completed pages from highest contiguous or total completed days
        const sumCompletedPages = completedDays.reduce((acc, dayNum) => {
          const item = plan[dayNum - 1];
          return acc + (item ? item.pagesCount : 0);
        }, 0);

        const targetDayItem = plan[day - 1];
        let nextCurrentPage = sumCompletedPages;
        if (!exists && targetDayItem) {
          nextCurrentPage = Math.max(
            prev.currentPage,
            targetDayItem.endPage,
            sumCompletedPages,
          );
        } else if (exists) {
          nextCurrentPage = Math.min(prev.currentPage, sumCompletedPages);
        }
        nextCurrentPage = Math.max(
          0,
          Math.min(TOTAL_MUSHAF_PAGES, nextCurrentPage),
        );

        const activityDates = exists
          ? prev.activityDates
          : Array.from(new Set([...prev.activityDates, todayLocal])).sort();

        const wasCompleteBefore =
          prev.currentPage >= TOTAL_MUSHAF_PAGES ||
          prev.completedDays.length >= prev.targetDays;
        const isCompleteNow =
          nextCurrentPage >= TOTAL_MUSHAF_PAGES ||
          completedDays.length >= prev.targetDays;

        const completedKhatmahsCount =
          !wasCompleteBefore && isCompleteNow
            ? prev.completedKhatmahsCount + 1
            : prev.completedKhatmahsCount;

        return {
          ...prev,
          completedDays,
          currentPage: nextCurrentPage,
          activityDates,
          completedKhatmahsCount,
          catchUpDailyPages: isCompleteNow ? null : prev.catchUpDailyPages,
          catchUpNoteAr: isCompleteNow ? null : prev.catchUpNoteAr,
        };
      });
    },
    [setRawKhatmah],
  );

  const updateKhatmahPage = useCallback(
    (completedPage: number) => {
      const clamped = Math.max(
        0,
        Math.min(TOTAL_MUSHAF_PAGES, Math.round(completedPage)),
      );
      const todayLocal = getLocalDateKey();
      setRawKhatmah((prevRaw) => {
        const prev = normalizeKhatmahProgress(prevRaw);
        const plan = buildKhatmahPlan(prev.targetDays);
        const completedDays = plan
          .filter((d) => d.endPage <= clamped)
          .map((d) => d.day);

        const advanced = clamped > prev.currentPage;
        const activityDates = advanced
          ? Array.from(new Set([...prev.activityDates, todayLocal])).sort()
          : prev.activityDates;

        const wasCompleteBefore = prev.currentPage >= TOTAL_MUSHAF_PAGES;
        const isCompleteNow = clamped >= TOTAL_MUSHAF_PAGES;
        const completedKhatmahsCount =
          !wasCompleteBefore && isCompleteNow
            ? prev.completedKhatmahsCount + 1
            : prev.completedKhatmahsCount;

        return {
          ...prev,
          currentPage: clamped,
          completedDays,
          activityDates,
          completedKhatmahsCount,
          catchUpDailyPages: isCompleteNow ? null : prev.catchUpDailyPages,
          catchUpNoteAr: isCompleteNow ? null : prev.catchUpNoteAr,
        };
      });
    },
    [setRawKhatmah],
  );

  const setKhatmahStartDate = useCallback(
    (dateKey: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
      setRawKhatmah((prevRaw) => {
        const prev = normalizeKhatmahProgress(prevRaw);
        return {
          ...prev,
          startedAt: dateKey,
          catchUpDailyPages: null,
          catchUpNoteAr: null,
        };
      });
    },
    [setRawKhatmah],
  );

  const applyKhatmahCatchUp = useCallback(
    (mode: KhatmahCatchUpMode) => {
      const todayLocal = getLocalDateKey();
      setRawKhatmah((prevRaw) => {
        const prev = normalizeKhatmahProgress(prevRaw);
        const plan = buildKhatmahPlan(prev.targetDays);
        const metrics = computeKhatmahMetrics(prev, plan);
        const options = computeCatchUpOptions(metrics, prev);
        const chosen = options.find((o) => o.mode === mode) ?? options[0];

        if (mode === 'extend') {
          const baseDaily = Math.ceil(TOTAL_MUSHAF_PAGES / prev.targetDays);
          const completedEquivalentDays = Math.floor(
            prev.currentPage / baseDaily,
          );
          const newStart = addDaysToDateKey(
            todayLocal,
            -completedEquivalentDays,
          );
          return {
            ...prev,
            startedAt: newStart,
            catchUpDailyPages: null,
            catchUpNoteAr:
              'تمت مواءمة جدولك الهادئ ليتوافق مع صفحتك الحالية بلا ضغط.',
          };
        }

        return {
          ...prev,
          catchUpDailyPages: chosen.newDailyPages,
          catchUpNoteAr:
            mode === 'spread'
              ? `خطة التدارك الهادئ مفعّلة: ${toArabicDigits(chosen.newDailyPages)} صفحة يومياً للحفاظ على موعد الختم.`
              : `خطة التدارك السريع الميسّر مفعّلة: ${toArabicDigits(chosen.newDailyPages)} صفحة يومياً للأيام القادمة.`,
        };
      });
    },
    [setRawKhatmah],
  );

  const clearKhatmahCatchUp = useCallback(() => {
    setRawKhatmah((prevRaw) => {
      const prev = normalizeKhatmahProgress(prevRaw);
      return {
        ...prev,
        catchUpDailyPages: null,
        catchUpNoteAr: null,
      };
    });
  }, [setRawKhatmah]);

  const resetKhatmah = useCallback(() => {
    setRawKhatmah((prevRaw) => {
      const prev = normalizeKhatmahProgress(prevRaw);
      return {
        targetDays: prev.targetDays,
        completedDays: [],
        currentPage: 0,
        startedAt: getLocalDateKey(),
        activityDates: prev.activityDates,
        completedKhatmahsCount: prev.completedKhatmahsCount,
        catchUpDailyPages: null,
        catchUpNoteAr: null,
      };
    });
  }, [setRawKhatmah]);

  const updateKhatmahReminder = useCallback(
    (patch: Partial<KhatmahReminderConfig>) => {
      setKhatmahReminder((prev) => ({
        ...prev,
        ...patch,
        // If time changed, allow triggering again today if the new time is still ahead
        ...(patch.time && patch.time !== prev.time
          ? { lastNotifiedDate: null, snoozeUntilIso: null }
          : {}),
      }));
    },
    [setKhatmahReminder],
  );

  const requestNotificationPermission = useCallback(async () => {
    const current = readBrowserNotificationSupport();
    if (current === 'unsupported') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await window.Notification.requestPermission();
      const normalized: BrowserNotificationSupport =
        result === 'granted' || result === 'denied' || result === 'default'
          ? result
          : 'unsupported';
      setNotificationPermission(normalized);
      return normalized;
    } catch {
      const fallback = readBrowserNotificationSupport();
      setNotificationPermission(fallback);
      return fallback;
    }
  }, []);

  const triggerKhatmahReminderNotice = useCallback(
    (isTest: boolean): { ok: boolean; via: 'browser' | 'in_app'; messageAr: string } => {
      const title = isTest
        ? 'تجربة تذكير ورد الختمة — أنيس المسلم'
        : 'حان موعد وردك اليومي من القرآن الكريم';
      const body = `ورد اليوم ${toArabicDigits(todayKhatmahDay.day)}: ${todayKhatmahDay.rangeTitle} (صفحة ${toArabicDigits(todayKhatmahDay.startPage)} – ${toArabicDigits(todayKhatmahDay.endPage)}).`;

      setActiveInAppReminder({
        title,
        body,
        targetPage: todayKhatmahDay.startPage,
        dayNumber: todayKhatmahDay.day,
      });

      const currentPerm = readBrowserNotificationSupport();
      setNotificationPermission(currentPerm);

      if (currentPerm === 'granted') {
        try {
          const notif = new window.Notification(title, {
            body,
            lang: 'ar',
            dir: 'rtl',
            tag: 'anees-khatmah-reminder',
          });
          notif.onclick = () => {
            window.focus();
            navigateTo('mushaf', {
              browseMode: 'page',
              pageNumber: todayKhatmahDay.startPage,
            });
            notif.close();
          };
          return {
            ok: true,
            via: 'browser',
            messageAr: 'تم إرسال إشعار المتصفح والتنبيه الداخلي بنجاح.',
          };
        } catch {
          return {
            ok: true,
            via: 'in_app',
            messageAr: 'تم عرض التنبيه الداخلي داخل التطبيق بنجاح.',
          };
        }
      }

      return {
        ok: true,
        via: 'in_app',
        messageAr:
          'تم عرض التنبيه الداخلي بنجاح. يمكنك تفعيل إشعارات المتصفح لتصلك خارج التبويب أيضاً.',
      };
    },
    [todayKhatmahDay, navigateTo],
  );

  const sendTestKhatmahNotification = useCallback(() => {
    return triggerKhatmahReminderNotice(true);
  }, [triggerKhatmahReminderNotice]);

  const dismissInAppReminder = useCallback(() => {
    setActiveInAppReminder(null);
  }, []);

  const snoozeInAppReminder = useCallback(
    (minutes = 30) => {
      const until = new Date(Date.now() + minutes * 60_000).toISOString();
      setActiveInAppReminder(null);
      setKhatmahReminder((prev) => ({
        ...prev,
        snoozeUntilIso: until,
        lastNotifiedDate: null,
      }));
    },
    [setKhatmahReminder],
  );

  // Daily reminder checker while the app is open
  useEffect(() => {
    if (!khatmahReminder.enabled || khatmahMetrics.isAllCompleted) {
      return;
    }

    const checkReminder = () => {
      const now = new Date();
      const todayLocal = getLocalDateKey(now);

      if (khatmahMetrics.isTodayLogged) return;
      if (khatmahReminder.lastNotifiedDate === todayLocal) return;

      if (khatmahReminder.snoozeUntilIso) {
        const snoozeTime = new Date(khatmahReminder.snoozeUntilIso).getTime();
        if (!Number.isNaN(snoozeTime) && now.getTime() < snoozeTime) {
          return;
        }
      }

      const [hhStr, mmStr] = khatmahReminder.time.split(':');
      const targetMinutes = Number(hhStr) * 60 + Number(mmStr);
      if (Number.isNaN(targetMinutes)) return;

      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      // Trigger when current time matches or is within 90 minutes after scheduled time
      if (nowMinutes >= targetMinutes && nowMinutes <= targetMinutes + 90) {
        setKhatmahReminder((prev) => ({
          ...prev,
          lastNotifiedDate: todayLocal,
          snoozeUntilIso: null,
        }));
        triggerKhatmahReminderNotice(false);
      }
    };

    checkReminder();
    const timer = window.setInterval(checkReminder, 25_000);
    return () => window.clearInterval(timer);
  }, [
    khatmahReminder.enabled,
    khatmahReminder.time,
    khatmahReminder.lastNotifiedDate,
    khatmahReminder.snoozeUntilIso,
    khatmahMetrics.isAllCompleted,
    khatmahMetrics.isTodayLogged,
    setKhatmahReminder,
    triggerKhatmahReminderNotice,
  ]);

  const toggleFavoriteAyah = useCallback(
    (id: string) => {
      setFavorites((prev) => ({
        ...prev,
        ayahIds: prev.ayahIds.includes(id)
          ? prev.ayahIds.filter((item) => item !== id)
          : [...prev.ayahIds, id],
      }));
    },
    [setFavorites],
  );

  const toggleFavoriteHadith = useCallback(
    (id: string) => {
      setFavorites((prev) => ({
        ...prev,
        hadithIds: prev.hadithIds.includes(id)
          ? prev.hadithIds.filter((item) => item !== id)
          : [...prev.hadithIds, id],
      }));
    },
    [setFavorites],
  );

  const toggleFavoriteDua = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const current = prev.duaIds ?? [];
        return {
          ...prev,
          duaIds: current.includes(id)
            ? current.filter((item) => item !== id)
            : [...current, id],
        };
      });
    },
    [setFavorites],
  );

  const incrementAdhkarCount = useCallback(
    (id: string, target: number) => {
      setAdhkarCounts((prev) => {
        const current = prev[id] ?? 0;
        if (current >= target) return prev;
        return { ...prev, [id]: current + 1 };
      });
    },
    [setAdhkarCounts],
  );

  const resetAdhkarPeriod = useCallback(
    (ids: string[]) => {
      setAdhkarCounts((prev) => {
        const next = { ...prev };
        for (const id of ids) {
          delete next[id];
        }
        return next;
      });
    },
    [setAdhkarCounts],
  );

  const value: AppContextValue = {
    activeSection,
    navigateTo,
    adhkarPeriod,
    setAdhkarPeriod,
    prayerTab,
    setPrayerTab,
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
    settings,
    toggleTheme,
    setTheme,
    setCityId,
    setSacredFontScale,
    setCalculationMethod,
    asrMethod,
    setAsrMethod,
    currentCity,
    gpsLocation,
    activeLocation,
    liveSchedule,
    qiblaInfo,
    geoStatus,
    geoError,
    requestGeolocation,
    clearGpsLocation,
    setManualCoordinates,
    khatmah,
    khatmahPlan,
    khatmahMetrics,
    todayKhatmahDay,
    isTodayWirdDone,
    setKhatmahPace,
    toggleKhatmahDay,
    updateKhatmahPage,
    setKhatmahStartDate,
    applyKhatmahCatchUp,
    clearKhatmahCatchUp,
    resetKhatmah,
    khatmahReminder,
    updateKhatmahReminder,
    notificationPermission,
    requestNotificationPermission,
    sendTestKhatmahNotification,
    activeInAppReminder,
    dismissInAppReminder,
    snoozeInAppReminder,
    favorites,
    toggleFavoriteAyah,
    toggleFavoriteHadith,
    toggleFavoriteDua,
    adhkarCounts,
    incrementAdhkarCount,
    resetAdhkarPeriod,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
