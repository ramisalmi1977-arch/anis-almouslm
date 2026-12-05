export type NavSection =
  | 'home'
  | 'mushaf'
  | 'tafsir'
  | 'khatmah'
  | 'adhkar'
  | 'duas'
  | 'hadith'
  | 'prayer'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export type SacredFontScale = 'sm' | 'md' | 'lg';

export type AdhkarPeriod = 'morning' | 'evening';

export type PrayerTab = 'times' | 'qibla';

export type RiwayahType = 'hafs' | 'warsh';

export type MushafBrowseMode = 'surah' | 'juz' | 'page';

export type TafsirKey = 'ibn_kathir' | 'baghawi' | 'saadi' | 'tabari';

export type PrayerKey =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha';

export interface PrayerSchedule {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface CityOption {
  id: string;
  nameAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  timezoneOffset: number; // Standard UTC offset in hours
  qiblaAngle: number;
  qiblaDirectionAr: string;
  distanceToKaabaKm: number;
  schedule: PrayerSchedule;
}

export type KhatmahPaceDays = 40 | 30 | 20 | 15 | 10;

export type KhatmahCatchUpMode = 'spread' | 'sprint5' | 'extend';

export type BrowserNotificationSupport =
  | 'granted'
  | 'default'
  | 'denied'
  | 'unsupported';

export interface KhatmahDayPlan {
  day: number;
  startPage: number;
  endPage: number;
  pagesCount: number;
  hizbLabel: string;
  juzLabel: string;
  rangeTitle: string;
  fromRef: string;
  toRef: string;
  startSurahNumber: number;
}

export interface KhatmahProgress {
  targetDays: KhatmahPaceDays;
  completedDays: number[];
  currentPage: number; // Pages completed (0..604)
  startedAt: string; // Local YYYY-MM-DD
  activityDates: string[]; // Local YYYY-MM-DD dates when progress was logged
  completedKhatmahsCount: number;
  catchUpDailyPages?: number | null;
  catchUpNoteAr?: string | null;
}

export interface KhatmahReminderConfig {
  enabled: boolean;
  time: string; // "HH:MM" 24-hour format
  lastNotifiedDate: string | null;
  snoozeUntilIso: string | null;
}

export interface KhatmahSummaryMetrics {
  totalPages: number;
  targetDays: KhatmahPaceDays;
  completedDaysCount: number;
  completedPages: number;
  remainingPages: number;
  overallPercent: number;
  currentPage: number; // Next page to read (1..604)
  currentJuz: number;
  currentJuzNameAr: string;
  currentSurahNameAr: string;
  dailyPagesTarget: number;
  dailyHizbLabel: string;
  elapsedDays: number;
  expectedDayNumber: number;
  expectedPagesByToday: number;
  pagesBehind: number;
  daysBehind: number;
  isBehindSchedule: boolean;
  isAheadOfSchedule: boolean;
  remainingDaysToTarget: number;
  estimatedFinishDateAr: string;
  currentStreak: number;
  bestStreak: number;
  isTodayLogged: boolean;
  isAllCompleted: boolean;
}

export interface DailyAyah {
  id: string;
  arabicText: string;
  surahName: string;
  ayahNumber: string;
  surahNumber: number;
  reflection: string;
}

export interface DailyHadith {
  id: string;
  arabicText: string;
  narrator: string;
  source: string;
  grade: string;
  topic: string;
}

export interface AdhkarItem {
  id: string;
  period: AdhkarPeriod;
  title: string;
  text: string;
  targetCount: number;
  virtue: string;
}

export interface SurahPreview {
  number: number;
  nameAr: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
  startPage: number;
  ayahs: { numberInSurah: number; text: string }[];
}

export interface SurahMeta {
  number: number;
  nameAr: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
  startPage: number;
  startJuz: number;
}

export interface JuzMeta {
  number: number;
  nameAr: string;
  startSurah: number;
  startAyah: number;
  startPage: number;
  endPage: number;
}

export interface QuranVerse {
  key: string; // e.g. "1:1"
  surahNumber: number;
  surahNameAr: string;
  numberInSurah: number;
  text: string;
  page: number;
  juz: number;
  riwayah: RiwayahType;
}

export interface ReciterOption {
  id: string;
  nameAr: string;
  riwayah: RiwayahType;
  styleAr: string;
  folderPath: string; // everyayah.com relative folder path
}

export interface QuranBookmark {
  key: string; // "surah:ayah"
  surahNumber: number;
  surahNameAr: string;
  ayahNumber: number;
  page: number;
  juz: number;
  textSnippet: string;
  riwayah: RiwayahType;
  createdAt: string;
}

export interface LastReadPosition {
  surahNumber: number;
  surahNameAr: string;
  ayahNumber: number;
  page: number;
  juz: number;
  browseMode: MushafBrowseMode;
  riwayah: RiwayahType;
  updatedAt: string;
}

export interface TafsirEditionInfo {
  key: TafsirKey;
  nameAr: string;
  authorAr: string;
  eraAr: string;
  methodologyAr: string;
  apiSlug: string;
}

export interface TafsirEntryResult {
  key: TafsirKey;
  text: string;
  sourceType: 'live' | 'curated' | 'fallback';
}

export interface AppSettings {
  theme: ThemeMode;
  cityId: string;
  sacredFontScale: SacredFontScale;
  calculationMethod: string;
}

export interface SavedFavorites {
  ayahIds: string[];
  hadithIds: string[];
  duaIds?: string[];
}

export interface NavigationIntent {
  adhkarPeriod?: AdhkarPeriod;
  prayerTab?: PrayerTab;
  surahNumber?: number;
  pageNumber?: number;
  juzNumber?: number;
  browseMode?: MushafBrowseMode;
  ayahNumber?: number;
  hadithId?: string;
}

export type HadithCollectionId = 'bukhari' | 'muslim';

export interface HadithVocabItem {
  term: string;
  meaning: string;
}

export interface HadithBookMeta {
  id: string;
  collection: HadithCollectionId;
  bookNumber: number;
  nameAr: string;
  chapters: string[];
}

export interface HadithRecord {
  id: string;
  collection: HadithCollectionId;
  collectionNameAr: string;
  hadithNumber: number;
  bookId: string;
  bookNameAr: string;
  chapterNameAr: string;
  narrator: string;
  isnadBrief: string;
  matn: string;
  grade: 'صحيح' | 'متفق عليه';
  commentarySourceAr: string;
  sharh: string;
  gharib: HadithVocabItem[];
  fawaid: string[];
  isLiveLookup?: boolean;
}

export type AdhkarTab = 'morning' | 'evening' | 'sleep' | 'hisn' | 'sahih';

export interface AdhkarEntry {
  id: string;
  tab: AdhkarTab;
  categoryAr: string;
  title: string;
  text: string;
  targetCount: number;
  source: string;
  virtue?: string;
  isQuranic?: boolean;
}

export type DuaCollectionType = 'quranic' | 'prophetic';

export interface DuaEntry {
  id: string;
  type: DuaCollectionType;
  groupAr: string; // Surah/Theme for Quranic, Occasion/Need for Prophetic
  title: string;
  text: string;
  reference: string;
  surahName?: string;
  note?: string;
}

export type AsrJuristicMethod = 'standard' | 'hanafi';

export interface UserGpsLocation {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  timezoneOffset: number;
  labelAr: string;
  updatedAt: string;
}

export interface ActiveLocationInfo {
  source: 'gps' | 'city';
  cityId: string | null;
  nameAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  timezoneOffset: number;
}

export interface QiblaResult {
  bearingDegrees: number;
  distanceKm: number;
  cardinalAr: string;
  isAtKaaba: boolean;
}



