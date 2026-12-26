/**
 * Port of TransliterationLocalizer.kt — adapts transliteration script for all 15 languages.
 * Arabic (ar) returns blank (Arabic text is shown directly).
 * Urdu/Farsi/Pashto use RTL Perso-Arabic phonetic rendering from Arabic or digraph adaptation.
 * Russian uses Cyrillic, Bengali uses Bengali script, Latin languages adapt digraphs.
 */
export function usesRtlScript(code) {
  return code === 'ur' || code === 'fa' || code === 'ps' || code === 'ar';
}

const LATIN_TO_CYRILLIC = [
  ['kh', 'х'], ['gh', 'г'], ['sh', 'ш'], ['th', 'с'], ['dh', 'з'],
  ['aa', 'а'], ['ee', 'и'], ['oo', 'у'], ['ou', 'у'], ['ai', 'ай'], ['ay', 'ай'],
  ['a', 'а'], ['b', 'б'], ['c', 'к'], ['d', 'д'], ['e', 'е'], ['f', 'ф'], ['g', 'г'],
  ['h', 'х'], ['i', 'и'], ['j', 'дж'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'],
  ['o', 'о'], ['p', 'п'], ['q', 'к'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'],
  ['v', 'в'], ['w', 'в'], ['x', 'кс'], ['y', 'й'], ['z', 'з'],
];

const LATIN_TO_BENGALI = [
  ['kh', 'খ'], ['gh', 'ঘ'], ['sh', 'শ'], ['th', 'থ'], ['dh', 'য'],
  ['aa', 'আ'], ['ee', 'ঈ'], ['oo', 'ঊ'],
  ['a', 'া'], ['b', 'ব'], ['c', 'ক'], ['d', 'দ'], ['e', 'ে'], ['f', 'ফ'], ['g', 'গ'],
  ['h', 'হ'], ['i', 'ি'], ['j', 'জ'], ['k', 'ক'], ['l', 'ল'], ['m', 'ম'], ['n', 'ন'],
  ['o', 'ো'], ['p', 'প'], ['q', 'ক'], ['r', 'র'], ['s', 'স'], ['t', 'ত'], ['u', 'ু'],
  ['v', 'ভ'], ['w', 'ও'], ['y', 'ই'], ['z', 'য'],
];

function mapByTable(text, table) {
  let out = '';
  let i = 0;
  const lower = text.toLowerCase();
  while (i < text.length) {
    let matched = false;
    for (const [src, dst] of table) {
      if (lower.startsWith(src, i)) {
        out += dst;
        i += src.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += text[i++];
    }
  }
  return out;
}

export function localizeTransliteration(englishTranslit, arabic, code) {
  if (!englishTranslit) return '';
  if (code === 'ar') return '';
  if (code === 'en') return englishTranslit;

  // For Perso-Arabic scripts (ur, fa, ps), render vocalized Arabic cleanly so readers read accurate script
  if (code === 'ur' || code === 'fa' || code === 'ps') {
    return arabic || englishTranslit;
  }
  if (code === 'ru') return mapByTable(englishTranslit, LATIN_TO_CYRILLIC);
  if (code === 'bn') return mapByTable(englishTranslit, LATIN_TO_BENGALI);
  if (code === 'tr') {
    return englishTranslit
      .replace(/sh/gi, 'ş')
      .replace(/kh/gi, 'h')
      .replace(/dh/gi, 'z')
      .replace(/j/g, 'c')
      .replace(/J/g, 'C');
  }
  if (code === 'bs') {
    return englishTranslit
      .replace(/sh/gi, 'š')
      .replace(/ch/gi, 'č')
      .replace(/dh/gi, 'z')
      .replace(/kh/gi, 'h');
  }
  if (code === 'pl') {
    return englishTranslit.replace(/sh/gi, 'sz').replace(/ch/gi, 'cz').replace(/w/gi, 'ł');
  }
  if (code === 'de') {
    return englishTranslit.replace(/sh/gi, 'sch').replace(/kh/gi, 'ch').replace(/y/gi, 'j');
  }
  if (code === 'fr') {
    return englishTranslit.replace(/sh/gi, 'ch').replace(/u(?=[a-z])/gi, 'ou');
  }
  if (code === 'es') {
    return englishTranslit.replace(/kh/gi, 'j');
  }
  // Somali / Hausa retain clear Latin Islamic transliteration
  return englishTranslit;
}
