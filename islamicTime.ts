import { PRAYER_LABELS } from '../data/mockData';
import type { PrayerKey, PrayerSchedule } from '../types';

export interface NextPrayerInfo {
  key: PrayerKey;
  nameAr: string;
  timeStr: string;
  time12Ar: string;
  remainingSeconds: number;
  hours: string;
  minutes: string;
  seconds: string;
  isTomorrow: boolean;
}

const ORDERED_PRAYERS: PrayerKey[] = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

const OBLIGATORY_PRAYERS: PrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export function toArabicDigits(input: number | string): string {
  const arabicNumerals = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(input).replace(/\d/g, (digit) => arabicNumerals[Number(digit)]);
}

export function formatTime12Ar(time24: string): string {
  const [rawH, rawM] = time24.split(':').map(Number);
  const period = rawH >= 12 ? 'م' : 'ص';
  const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
  const hh = String(hour12).padStart(2, '0');
  const mm = String(rawM).padStart(2, '0');
  return `${toArabicDigits(hh)}:${toArabicDigits(mm)} ${period}`;
}

export function getHijriDateString(date: Date): string {
  try {
    const formatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return formatter.format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return 'التقويم الهجري';
    }
  }
}

export function getGregorianDateString(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar');
  }
}

export function getTimeOfDayGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) return 'صباح الخير والنور';
  if (hour >= 12 && hour < 17) return 'طاب يومك بذكر الله';
  return 'مساء السكينة والطمأنينة';
}

function parseTimeToday(timeStr: string, reference: Date): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const target = new Date(reference);
  target.setHours(hours, minutes, 0, 0);
  return target;
}

export function getNextPrayerInfo(
  schedule: PrayerSchedule,
  now: Date,
): NextPrayerInfo {
  for (const key of OBLIGATORY_PRAYERS) {
    const target = parseTimeToday(schedule[key], now);
    const diffMs = target.getTime() - now.getTime();
    if (diffMs > 0) {
      return buildNextPrayerPayload(key, schedule[key], diffMs, false);
    }
  }

  // All prayers for today passed — next is tomorrow's Fajr
  const tomorrowFajr = parseTimeToday(schedule.fajr, now);
  tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
  const diffMs = tomorrowFajr.getTime() - now.getTime();
  return buildNextPrayerPayload('fajr', schedule.fajr, diffMs, true);
}

function buildNextPrayerPayload(
  key: PrayerKey,
  timeStr: string,
  diffMs: number,
  isTomorrow: boolean,
): NextPrayerInfo {
  const remainingSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const hrs = Math.floor(remainingSeconds / 3600);
  const mins = Math.floor((remainingSeconds % 3600) / 60);
  const secs = remainingSeconds % 60;

  return {
    key,
    nameAr: PRAYER_LABELS[key],
    timeStr,
    time12Ar: formatTime12Ar(timeStr),
    remainingSeconds,
    hours: String(hrs).padStart(2, '0'),
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
    isTomorrow,
  };
}

export function getOrderedPrayerKeys(): PrayerKey[] {
  return ORDERED_PRAYERS;
}
