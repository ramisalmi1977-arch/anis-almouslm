import type {
  AdhkarItem,
  CityOption,
  DailyAyah,
  DailyHadith,
  KhatmahDayPlan,
  PrayerKey,
  SurahPreview,
} from '../types';
import {
  calculatePrayerTimes,
  calculateQibla,
  PRAYER_CALC_METHODS,
} from '../utils/prayerCalculator';

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const CALCULATION_METHODS = PRAYER_CALC_METHODS.map((m) => m.nameAr);

interface RawCitySeed {
  id: string;
  nameAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  timezoneOffset: number;
}

const RAW_CITIES: RawCitySeed[] = [
  {
    id: 'makkah',
    nameAr: 'مكة المكرمة',
    countryAr: 'المملكة العربية السعودية',
    lat: 21.4225,
    lng: 39.8262,
    timezoneOffset: 3,
  },
  {
    id: 'madinah',
    nameAr: 'المدينة المنورة',
    countryAr: 'المملكة العربية السعودية',
    lat: 24.4672,
    lng: 39.6111,
    timezoneOffset: 3,
  },
  {
    id: 'riyadh',
    nameAr: 'الرياض',
    countryAr: 'المملكة العربية السعودية',
    lat: 24.7136,
    lng: 46.6753,
    timezoneOffset: 3,
  },
  {
    id: 'jeddah',
    nameAr: 'جدة',
    countryAr: 'المملكة العربية السعودية',
    lat: 21.4858,
    lng: 39.1925,
    timezoneOffset: 3,
  },
  {
    id: 'cairo',
    nameAr: 'القاهرة',
    countryAr: 'جمهورية مصر العربية',
    lat: 30.0444,
    lng: 31.2357,
    timezoneOffset: 2,
  },
  {
    id: 'jerusalem',
    nameAr: 'القدس الشريف',
    countryAr: 'فلسطين',
    lat: 31.7767,
    lng: 35.2345,
    timezoneOffset: 2,
  },
  {
    id: 'amman',
    nameAr: 'عمّان',
    countryAr: 'المملكة الأردنية الهاشمية',
    lat: 31.9539,
    lng: 35.9106,
    timezoneOffset: 3,
  },
  {
    id: 'dubai',
    nameAr: 'دبي',
    countryAr: 'الإمارات العربية المتحدة',
    lat: 25.2048,
    lng: 55.2708,
    timezoneOffset: 4,
  },
  {
    id: 'doha',
    nameAr: 'الدوحة',
    countryAr: 'دولة قطر',
    lat: 25.2854,
    lng: 51.531,
    timezoneOffset: 3,
  },
  {
    id: 'rabat',
    nameAr: 'الرباط',
    countryAr: 'المملكة المغربية',
    lat: 34.0209,
    lng: -6.8416,
    timezoneOffset: 1,
  },
  {
    id: 'istanbul',
    nameAr: 'إسطنبول',
    countryAr: 'تركيا',
    lat: 41.0082,
    lng: 28.9784,
    timezoneOffset: 3,
  },
  {
    id: 'london',
    nameAr: 'لندن',
    countryAr: 'المملكة المتحدة',
    lat: 51.5074,
    lng: -0.1278,
    timezoneOffset: 0,
  },
];

export const CITIES: CityOption[] = RAW_CITIES.map((city) => {
  const qibla = calculateQibla(city.lat, city.lng);
  const schedule = calculatePrayerTimes({
    date: new Date(),
    lat: city.lat,
    lng: city.lng,
    timezoneOffset: city.timezoneOffset,
    methodNameAr: CALCULATION_METHODS[0],
  });
  return {
    ...city,
    qiblaAngle: qibla.bearingDegrees,
    qiblaDirectionAr: qibla.cardinalAr,
    distanceToKaabaKm: qibla.distanceKm,
    schedule,
  };
});

// 40-day Khatmah plan covering all 604 pages of the Madinah Mushaf (~15 pages/day)
const KHATMAH_MILESTONES: Array<{
  fromRef: string;
  toRef: string;
  juzLabel: string;
}> = [
  { fromRef: 'الفاتحة ١', toRef: 'البقرة ١٠١', juzLabel: 'الجزء ١' },
  { fromRef: 'البقرة ١٠٢', toRef: 'البقرة ١٩٦', juzLabel: 'الجزء ١ – ٢' },
  { fromRef: 'البقرة ١٩٧', toRef: 'البقرة ٢٧١', juzLabel: 'الجزء ٢ – ٣' },
  { fromRef: 'البقرة ٢٧٢', toRef: 'آل عمران ٧٧', juzLabel: 'الجزء ٣' },
  { fromRef: 'آل عمران ٧٨', toRef: 'آل عمران ١٨٠', juzLabel: 'الجزء ٣ – ٤' },
  { fromRef: 'آل عمران ١٨١', toRef: 'النساء ٧٤', juzLabel: 'الجزء ٤ – ٥' },
  { fromRef: 'النساء ٧٥', toRef: 'النساء ١٧٦', juzLabel: 'الجزء ٥ – ٦' },
  { fromRef: 'المائدة ١', toRef: 'المائدة ٨٢', juzLabel: 'الجزء ٦' },
  { fromRef: 'المائدة ٨٣', toRef: 'الأنعام ٧٣', juzLabel: 'الجزء ٧' },
  { fromRef: 'الأنعام ٧٤', toRef: 'الأعراف ١١', juzLabel: 'الجزء ٧ – ٨' },
  { fromRef: 'الأعراف ١٢', toRef: 'الأعراف ١٣٧', juzLabel: 'الجزء ٨ – ٩' },
  { fromRef: 'الأعراف ١٣٨', toRef: 'الأنفال ٤٥', juzLabel: 'الجزء ٩ – ١٠' },
  { fromRef: 'الأنفال ٤٦', toRef: 'التوبة ٦٨', juzLabel: 'الجزء ١٠' },
  { fromRef: 'التوبة ٦٩', toRef: 'يونس ٣٣', juzLabel: 'الجزء ١٠ – ١١' },
  { fromRef: 'يونس ٣٤', toRef: 'هود ٥٣', juzLabel: 'الجزء ١١ – ١٢' },
  { fromRef: 'هود ٥٤', toRef: 'يوسف ٥٢', juzLabel: 'الجزء ١٢' },
  { fromRef: 'يوسف ٥٣', toRef: 'إبراهيم ١٠', juzLabel: 'الجزء ١٣' },
  { fromRef: 'إبراهيم ١١', toRef: 'النحل ٢٦', juzLabel: 'الجزء ١٣ – ١٤' },
  { fromRef: 'النحل ٢٧', toRef: 'الإسراء ١٧', juzLabel: 'الجزء ١٤ – ١٥' },
  { fromRef: 'الإسراء ١٨', toRef: 'الكهف ٢٧', juzLabel: 'الجزء ١٥' },
  { fromRef: 'الكهف ٢٨', toRef: 'مريم ٩٨', juzLabel: 'الجزء ١٥ – ١٦' },
  { fromRef: 'طه ١', toRef: 'الأنبياء ٧٢', juzLabel: 'الجزء ١٦ – ١٧' },
  { fromRef: 'الأنبياء ٧٣', toRef: 'الحج ٧٨', juzLabel: 'الجزء ١٧' },
  { fromRef: 'المؤمنون ١', toRef: 'النور ٥٨', juzLabel: 'الجزء ١٨' },
  { fromRef: 'النور ٥٩', toRef: 'الشعراء ١٣٥', juzLabel: 'الجزء ١٨ – ١٩' },
  { fromRef: 'الشعراء ١٣٦', toRef: 'القصص ١٣', juzLabel: 'الجزء ١٩ – ٢٠' },
  { fromRef: 'القصص ١٤', toRef: 'العنكبوت ٤٥', juzLabel: 'الجزء ٢٠' },
  { fromRef: 'العنكبوت ٤٦', toRef: 'السجدة ٣٠', juzLabel: 'الجزء ٢١' },
  { fromRef: 'الأحزاب ١', toRef: 'سبأ ٣٩', juzLabel: 'الجزء ٢١ – ٢٢' },
  { fromRef: 'سبأ ٤٠', toRef: 'يس ٧٠', juzLabel: 'الجزء ٢٢ – ٢٣' },
  { fromRef: 'يس ٧١', toRef: 'ص ٨٨', juzLabel: 'الجزء ٢٣' },
  { fromRef: 'الزمر ١', toRef: 'غافر ٥٨', juzLabel: 'الجزء ٢٣ – ٢٤' },
  { fromRef: 'غافر ٥٩', toRef: 'الشورى ٣١', juzLabel: 'الجزء ٢٤ – ٢٥' },
  { fromRef: 'الشورى ٣٢', toRef: 'الجاثية ٣٧', juzLabel: 'الجزء ٢٥' },
  { fromRef: 'الأحقاف ١', toRef: 'الفتح ٢٩', juzLabel: 'الجزء ٢٦' },
  { fromRef: 'الحجرات ١', toRef: 'النجم ٦٢', juzLabel: 'الجزء ٢٦ – ٢٧' },
  { fromRef: 'القمر ١', toRef: 'الحديد ٢٩', juzLabel: 'الجزء ٢٧' },
  { fromRef: 'المجادلة ١', toRef: 'الطلاق ١٢', juzLabel: 'الجزء ٢٨' },
  { fromRef: 'التحريم ١', toRef: 'المرسلات ٥٠', juzLabel: 'الجزء ٢٨ – ٢٩' },
  { fromRef: 'النبأ ١', toRef: 'الناس ٦', juzLabel: 'الجزء ٣٠ (ختم القرآن)' },
];

export const KHATMAH_40_DAYS: KhatmahDayPlan[] = KHATMAH_MILESTONES.map(
  (item, idx) => {
    const day = idx + 1;
    const startPage = idx * 15 + 1;
    const endPage = day === 40 ? 604 : day * 15;
    const pagesCount = endPage - startPage + 1;
    return {
      day,
      startPage,
      endPage,
      pagesCount,
      hizbLabel: day === 40 ? '١.٩ حزب' : '١.٥ حزب',
      juzLabel: item.juzLabel,
      rangeTitle: `من ${item.fromRef} إلى ${item.toRef}`,
      fromRef: item.fromRef,
      toRef: item.toRef,
      startSurahNumber: day === 1 ? 1 : 2,
    };
  },
);

export const DAILY_AYAHS: DailyAyah[] = [
  {
    id: 'ayah-sharh-5-6',
    arabicText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    surahName: 'سورة الشرح',
    ayahNumber: 'الآية ٥ – ٦',
    surahNumber: 94,
    reflection:
      'بشارة ربانية تطمئن القلوب بأن اليسر يقارن العسر ولا يفارقه، وأن الفرج يولد من رحم الصبر واليقين.',
  },
  {
    id: 'ayah-baqarah-186',
    arabicText:
      'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    surahName: 'سورة البقرة',
    ayahNumber: 'الآية ١٨٦',
    surahNumber: 2,
    reflection:
      'قربٌ إلهي بلا واسطة؛ يكفي أن يرفع العبد قلبه ويديه بصدق ليجد السكينة والإجابة.',
  },
  {
    id: 'ayah-raad-28',
    arabicText:
      'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    surahName: 'سورة الرعد',
    ayahNumber: 'الآية ٢٨',
    surahNumber: 13,
    reflection:
      'الذكر حياة القلب وطمأنينته وسط ضجيج الأيام، به يزول القلق وتستقر النفس.',
  },
  {
    id: 'ayah-talaq-3',
    arabicText: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ',
    surahName: 'سورة الطلاق',
    ayahNumber: 'الآية ٣',
    surahNumber: 65,
    reflection:
      'التوكل صدق الاعتماد على الله مع الأخذ بالأسباب، ومن كان الله حسبه فلن يضيع.',
  },
];

export const DAILY_HADITHS: DailyHadith[] = [
  {
    id: 'hadith-niyyah',
    arabicText:
      '«إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ فَهِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ»',
    narrator: 'عن عمر بن الخطاب رضي الله عنه',
    source: 'متفق عليه · صحيح البخاري',
    grade: 'صحيح',
    topic: 'الإخلاص والنية',
  },
  {
    id: 'hadith-dhikr-life',
    arabicText:
      '«مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لَا يَذْكُرُ رَبَّهُ، مَثَلُ الحَيِّ وَالمَيِّتِ»',
    narrator: 'عن أبي موسى الأشعري رضي الله عنه',
    source: 'صحيح البخاري · كتاب الدعوات',
    grade: 'صحيح',
    topic: 'فضل الذكر',
  },
  {
    id: 'hadith-quran-best',
    arabicText: '«خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ»',
    narrator: 'عن عثمان بن عفان رضي الله عنه',
    source: 'صحيح البخاري · فضائل القرآن',
    grade: 'صحيح',
    topic: 'القرآن الكريم',
  },
  {
    id: 'hadith-consistency',
    arabicText:
      '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ»',
    narrator: 'عن عائشة رضي الله عنها',
    source: 'صحيح مسلم · صلاة المسافرين',
    grade: 'صحيح',
    topic: 'المداومة على الطاعة',
  },
  {
    id: 'hadith-dua-morning',
    arabicText:
      '«مَا مِنْ عَبْدٍ يَقُولُ فِي صَبَاحِ كُلِّ يَوْمٍ وَمَسَاءِ كُلِّ لَيْلَةٍ: بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ ثَلَاثَ مَرَّاتٍ، لَمْ يَضُرَّهُ شَيْءٌ»',
    narrator: 'عن عثمان بن عفان رضي الله عنه',
    source: 'سنن الترمذي وأبي داود',
    grade: 'حسن صحيح',
    topic: 'أذكار الصباح والمساء',
  },
];

export const ADHKAR_ITEMS: AdhkarItem[] = [
  {
    id: 'morning-kursi',
    period: 'morning',
    title: 'آية الكرسي',
    text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    targetCount: 1,
    virtue: 'من قالها حين يصبح أُجير من الجن حتى يمسي.',
  },
  {
    id: 'morning-sayyid',
    period: 'morning',
    title: 'سيد الاستغفار',
    text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    targetCount: 1,
    virtue: 'من قالها موقناً بها حين يصبح ومات من يومه دخل الجنة.',
  },
  {
    id: 'morning-asbahna',
    period: 'morning',
    title: 'دعاء الإصباح',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    targetCount: 1,
    virtue: 'افتتاح اليوم بالتوحيد والحمد وسؤال خير اليوم.',
  },
  {
    id: 'morning-bismillah',
    period: 'morning',
    title: 'الحفظ والتحصين',
    text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
    targetCount: 3,
    virtue: 'حرزٌ وحفظٌ بإذن الله من كل ضرر طوال اليوم.',
  },
  {
    id: 'morning-tasbih',
    period: 'morning',
    title: 'التسبيح والتحميد',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ.',
    targetCount: 3,
    virtue: 'كلمات يسيرة عظيمة الأجر والميزان.',
  },
  {
    id: 'evening-amsayna',
    period: 'evening',
    title: 'دعاء الإمساء',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا.',
    targetCount: 1,
    virtue: 'سكينة المساء والتوكل على الله في الليل وما بعده.',
  },
  {
    id: 'evening-kalimat',
    period: 'evening',
    title: 'الاستعاذة بكلمات الله',
    text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    targetCount: 3,
    virtue: 'حفظ من الشرور في المساء والليل بإذن الله.',
  },
  {
    id: 'evening-bismillah',
    period: 'evening',
    title: 'التحصين المسائي',
    text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
    targetCount: 3,
    virtue: 'لم يضره شيء حتى يصبح بإذن الله.',
  },
  {
    id: 'evening-rida',
    period: 'evening',
    title: 'الرضا بالله رباً',
    text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.',
    targetCount: 3,
    virtue: 'كان حقاً على الله أن يرضيه يوم القيامة.',
  },
];

export const SURAH_PREVIEWS: SurahPreview[] = [
  {
    number: 1,
    nameAr: 'سورة الفاتحة',
    revelationType: 'مكية',
    ayahCount: 7,
    startPage: 1,
    ayahs: [
      { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
      { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
      { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
      {
        numberInSurah: 7,
        text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
      },
    ],
  },
  {
    number: 94,
    nameAr: 'سورة الشرح',
    revelationType: 'مكية',
    ayahCount: 8,
    startPage: 596,
    ayahs: [
      { numberInSurah: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ' },
      { numberInSurah: 2, text: 'وَوَضَعْنَا عَنكَ وِزْرَكَ' },
      { numberInSurah: 3, text: 'الَّذِي أَنقَضَ ظَهْرَكَ' },
      { numberInSurah: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ' },
      { numberInSurah: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا' },
      { numberInSurah: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا' },
      { numberInSurah: 7, text: 'فَإِذَا فَرَغْتَ فَانصَبْ' },
      { numberInSurah: 8, text: 'وَإِلَىٰ رَبِّكَ فَارْغَب' },
    ],
  },
  {
    number: 112,
    nameAr: 'سورة الإخلاص',
    revelationType: 'مكية',
    ayahCount: 4,
    startPage: 604,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
      { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
      { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
      { numberInSurah: 4, text: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ' },
    ],
  },
  {
    number: 113,
    nameAr: 'سورة الفلق',
    revelationType: 'مكية',
    ayahCount: 5,
    startPage: 604,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ' },
      { numberInSurah: 2, text: 'مِن شَرِّ مَا خَلَقَ' },
      { numberInSurah: 3, text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ' },
      { numberInSurah: 4, text: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ' },
      { numberInSurah: 5, text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
    ],
  },
  {
    number: 114,
    nameAr: 'سورة الناس',
    revelationType: 'مكية',
    ayahCount: 6,
    startPage: 604,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ' },
      { numberInSurah: 2, text: 'مَلِكِ النَّاسِ' },
      { numberInSurah: 3, text: 'إِلَٰهِ النَّاسِ' },
      { numberInSurah: 4, text: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ' },
      { numberInSurah: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ' },
      { numberInSurah: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ' },
    ],
  },
];
