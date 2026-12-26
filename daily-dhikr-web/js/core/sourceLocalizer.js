/**
 * Port of SourceLocalizer.kt — localizes common Hadith/Quran source citations.
 */
const COLLECTION_MAP = {
  ar: { 'Sahih al-Bukhari': 'صحيح البخاري', 'Sahih Muslim': 'صحيح مسلم', 'Sunan Abu Dawud': 'سنن أبي داود', 'Sunan Abi Dawud': 'سنن أبي داود', 'At-Tirmidhi': 'الترمذي', 'Jami` at-Tirmidhi': 'جامع الترمذي', "An-Nasa'i": 'النسائي', 'Ibn Majah': 'ابن ماجه', 'Ahmad': 'أحمد', 'Al-Hakim': 'الحاكم', 'Surah': 'سورة', 'Sahih': 'صحيح', 'Hasan': 'حسن', 'Muslim': 'مسلم' },
  fr: { 'Sahih': 'Authentique', 'Surah': 'Sourate', 'and': 'et' },
  es: { 'Sahih': 'Auténtico', 'Surah': 'Sura', 'and': 'y' },
  de: { 'Sahih': 'Authentisch', 'Surah': 'Sure', 'and': 'und' },
  tr: { 'Sahih al-Bukhari': 'Sahih-i Buhârî', 'Sahih Muslim': 'Sahih-i Müslim', 'Surah': 'Sûre', 'Sahih': 'Sahih' },
  ru: { 'Sahih al-Bukhari': 'Сахих аль-Бухари', 'Sahih Muslim': 'Сахих Муслим', 'Surah': 'Сура', 'Sahih': 'Сахих' },
  ur: { 'Sahih al-Bukhari': 'صحیح بخاری', 'Sahih Muslim': 'صحیح مسلم', 'Surah': 'سورہ', 'Sahih': 'صحیح' },
  fa: { 'Sahih al-Bukhari': 'صحیح بخاری', 'Sahih Muslim': 'صحیح مسلم', 'Surah': 'سوره', 'Sahih': 'صحیح' },
  ps: { 'Sahih al-Bukhari': 'صحیح بخاري', 'Sahih Muslim': 'صحیح مسلم', 'Surah': 'سورت', 'Sahih': 'صحیح' },
  bn: { 'Sahih al-Bukhari': 'সহীহ বুখারী', 'Sahih Muslim': 'সহীহ মুসলিম', 'Surah': 'সূরা', 'Sahih': 'সহীহ' },
};

export function localizeSource(reference, code) {
  if (!reference || code === 'en') return reference || '';
  const dict = COLLECTION_MAP[code];
  if (!dict) return reference;
  let out = reference;
  for (const [en, loc] of Object.entries(dict)) {
    out = out.replaceAll(en, loc);
  }
  return out;
}
