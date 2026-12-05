import type {
  AsrJuristicMethod,
  PrayerSchedule,
  QiblaResult,
} from '../types';

export const KAABA_LAT = 21.4225;
export const KAABA_LNG = 39.8262;
const EARTH_RADIUS_KM = 6371;

export interface CalculationMethodConfig {
  id: string;
  nameAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutesAfterMaghrib?: number;
}

export const PRAYER_CALC_METHODS: CalculationMethodConfig[] = [
  {
    id: 'umm_al_qura',
    nameAr: 'تقويم أم القرى',
    fajrAngle: 18.5,
    ishaMinutesAfterMaghrib: 90,
  },
  {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي',
    fajrAngle: 18,
    ishaAngle: 17,
  },
  {
    id: 'egypt',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية بكراتشي',
    fajrAngle: 18,
    ishaAngle: 18,
  },
  {
    id: 'isna',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    fajrAngle: 15,
    ishaAngle: 15,
  },
  {
    id: 'maghreb',
    nameAr: 'المغرب وشمال أفريقيا (١٨° / ١٨°)',
    fajrAngle: 18,
    ishaAngle: 18,
  },
];

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function sinDeg(d: number): number {
  return Math.sin(degToRad(d));
}

function cosDeg(d: number): number {
  return Math.cos(degToRad(d));
}

function tanDeg(d: number): number {
  return Math.tan(degToRad(d));
}

function asinDeg(x: number): number {
  return radToDeg(Math.asin(Math.max(-1, Math.min(1, x))));
}

function acosDeg(x: number): number {
  return radToDeg(Math.acos(Math.max(-1, Math.min(1, x))));
}

function atan2Deg(y: number, x: number): number {
  return radToDeg(Math.atan2(y, x));
}

function acotDeg(x: number): number {
  return radToDeg(Math.atan(1 / x));
}

function fixAngle(angle: number): number {
  const a = angle % 360;
  return a < 0 ? a + 360 : a;
}

function fixHour(hour: number): number {
  const h = hour % 24;
  return h < 0 ? h + 24 : h;
}

/**
 * Great-circle Qibla bearing (forward azimuth) and Haversine distance
 * from user's (lat, lng) to the Kaaba (21.4225° N, 39.8262° E).
 */
export function calculateQibla(lat: number, lng: number): QiblaResult {
  const phi1 = degToRad(lat);
  const phi2 = degToRad(KAABA_LAT);
  const deltaPhi = degToRad(KAABA_LAT - lat);
  const deltaLambda = degToRad(KAABA_LNG - lng);

  // Haversine great-circle distance
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  const distanceKm = Math.round(EARTH_RADIUS_KM * c);

  if (distanceKm < 1) {
    return {
      bearingDegrees: 0,
      distanceKm: 0,
      cardinalAr: 'المسجد الحرام — الكعبة المشرفة',
      isAtKaaba: true,
    };
  }

  // Spherical law of forward azimuth:
  // theta = atan2(sin(dLon), cos(lat1)*tan(lat2) - sin(lat1)*cos(dLon))
  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  const rawBearing = radToDeg(Math.atan2(y, x));
  const bearingDegrees = Number(fixAngle(rawBearing).toFixed(1));

  return {
    bearingDegrees,
    distanceKm,
    cardinalAr: getArabicCardinalDirection(bearingDegrees),
    isAtKaaba: false,
  };
}

export function getArabicCardinalDirection(bearing: number): string {
  const normalized = fixAngle(bearing);
  const directions = [
    'الشمال',
    'الشمال الشرقي',
    'الشرق',
    'الجنوب الشرقي',
    'الجنوب',
    'الجنوب الغربي',
    'الغرب',
    'الشمال الغربي',
  ];
  const idx = Math.round(normalized / 45) % 8;
  return `باتجاه ${directions[idx]} نحو الكعبة المشرفة`;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    B -
    1524.5
  );
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sinDeg(g) + 0.02 * sinDeg(2 * g));

  const e = 23.439 - 0.00000036 * D;
  const RA = atan2Deg(cosDeg(e) * sinDeg(L), cosDeg(L)) / 15;
  const equationOfTime = q / 15 - fixHour(RA);
  const declination = asinDeg(sinDeg(e) * sinDeg(L));

  return { declination, equationOfTime };
}

function hourAngleForAltitude(
  lat: number,
  declination: number,
  altitudeDeg: number,
): number {
  const numerator = sinDeg(altitudeDeg) - sinDeg(lat) * sinDeg(declination);
  const denominator = cosDeg(lat) * cosDeg(declination);
  if (Math.abs(denominator) < 1e-6) return 6;
  const cosH = Math.max(-0.9999, Math.min(0.9999, numerator / denominator));
  return acosDeg(cosH) / 15;
}

function decimalHoursToHHMM(hours: number): string {
  const fixed = fixHour(hours + 0.5 / 60); // round to nearest minute
  const h = Math.floor(fixed);
  const m = Math.floor((fixed - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Calculates daily prayer times (Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha)
 * using standard solar astronomical equations for any date, coordinates,
 * timezone offset, calculation method, and Asr juristic method.
 */
export function calculatePrayerTimes(params: {
  date: Date;
  lat: number;
  lng: number;
  timezoneOffset: number;
  methodNameAr: string;
  asrMethod?: AsrJuristicMethod;
}): PrayerSchedule {
  const {
    date,
    lat,
    lng,
    timezoneOffset,
    methodNameAr,
    asrMethod = 'standard',
  } = params;

  const method =
    PRAYER_CALC_METHODS.find((m) => m.nameAr === methodNameAr) ??
    PRAYER_CALC_METHODS[0];

  // Evaluate sun position at local solar noon
  const jd =
    julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) -
    lng / (15 * 24);
  const { declination, equationOfTime } = sunPosition(jd + 0.5);

  // Solar Noon (Dhuhr) + 1 minute safety precaution
  const dhuhrHours = fixHour(12 + timezoneOffset - lng / 15 - equationOfTime);

  // Sunrise & Sunset (standard refraction + solar semi-diameter = -0.8333°)
  const sunHorizonHA = hourAngleForAltitude(lat, declination, -0.8333);
  const sunriseHours = dhuhrHours - sunHorizonHA;
  const maghribHours = dhuhrHours + sunHorizonHA;

  // Fajr
  const fajrHA = hourAngleForAltitude(lat, declination, -method.fajrAngle);
  const fajrHours = dhuhrHours - fajrHA;

  // Asr (shadow factor: 1 for Shafi'i/Maliki/Hanbali, 2 for Hanafi)
  const shadowFactor = asrMethod === 'hanafi' ? 2 : 1;
  const asrAltitude = acotDeg(
    shadowFactor + tanDeg(Math.abs(lat - declination)),
  );
  const asrHA = hourAngleForAltitude(lat, declination, asrAltitude);
  const asrHours = dhuhrHours + asrHA;

  // Isha
  const ishaHours =
    method.ishaMinutesAfterMaghrib !== undefined
      ? maghribHours + method.ishaMinutesAfterMaghrib / 60
      : dhuhrHours +
        hourAngleForAltitude(lat, declination, -(method.ishaAngle ?? 17));

  return {
    fajr: decimalHoursToHHMM(fajrHours),
    sunrise: decimalHoursToHHMM(sunriseHours),
    dhuhr: decimalHoursToHHMM(dhuhrHours + 1 / 60),
    asr: decimalHoursToHHMM(asrHours),
    maghrib: decimalHoursToHHMM(maghribHours),
    isha: decimalHoursToHHMM(ishaHours),
  };
}

export function formatCoordinatesAr(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'ش' : 'ج';
  const lngDir = lng >= 0 ? 'ق' : 'غ';
  return `${Math.abs(lat).toFixed(4)}° ${latDir} · ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}
