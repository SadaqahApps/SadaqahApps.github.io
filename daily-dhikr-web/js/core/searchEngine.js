/**
 * Port of AdhkarSearchEngine.kt — multilingual search across all 269 built-in adhkar
 * plus custom adhkar across all 15 supported languages simultaneously.
 * Supports: single/multiple words, "exact phrase" in quotes, topic matching,
 * stop-word filtering, and relevance-ranked results.
 */
import { getLoadedPacks, resolveCanonicalKey } from './i18n.js';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'of', 'in', 'on', 'at', 'to', 'for', 'from',
  'with', 'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its', 'that',
  'this', 'these', 'those', 'who', 'whom', 'whose', 'which', 'what', 'when', 'where', 'why',
  'how', 'my', 'your', 'our', 'his', 'her', 'their', 'me', 'you', 'us', 'him', 'them', 'we',
  'i', 'he', 'she', 'they', 'so', 'not', 'no', 'nor', 'than', 'then', 'too', 'very',
  'de', 'la', 'le', 'les', 'des', 'du', 'un', 'une', 'et', 'en', 'el', 'los', 'las', 'y',
  'der', 'die', 'das', 'und', 'ist', 'ein', 'eine', 'في', 'من', 'على', 'إلى', 'و', 'عن',
]);

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^\p{L}\p{N}\s"]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseQuery(rawQuery) {
  const phrases = [];
  let rest = String(rawQuery || '');
  rest = rest.replace(/"([^"]+)"/g, (_, p) => {
    const np = normalize(p);
    if (np) phrases.push(np);
    return ' ';
  });
  const allTokens = normalize(rest).split(' ').filter(Boolean);
  const meaningfulTokens = allTokens.filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return { phrases, tokens: meaningfulTokens, rawTokens: allTokens };
}

function getAllSearchableTexts(item, activeLang, categoryTitleMap) {
  const packs = getLoadedPacks();
  const cKey = resolveCanonicalKey(item.id);
  const titleParts = [item.title || ''];
  const bodyParts = [item.translation || '', item.transliteration || '', item.benefits || '', item.reference || ''];
  const arabic = item.arabic || '';
  const catLabel = categoryTitleMap[item.hisnulCategoryId || item.category] || item.category || '';

  if (!item.isCustom) {
    for (const [, pack] of packs.entries()) {
      if (pack.titles) {
        const t = pack.titles[item.id] || pack.titles[cKey];
        if (t) titleParts.push(t);
      }
      if (pack.translations) {
        const tr = pack.translations[item.id] || pack.translations[cKey];
        if (tr) bodyParts.push(tr);
      }
      if (pack.benefits) {
        const b = pack.benefits[item.id] || pack.benefits[cKey];
        if (b) bodyParts.push(b);
      }
    }
  }

  // Active language prioritized title/translation (preserve user custom content verbatim)
  const activePack = item.isCustom ? null : packs.get(activeLang);
  const displayTitle = item.isCustom
    ? (item.title || '')
    : ((activePack?.titles?.[item.id] || activePack?.titles?.[cKey]) || item.title);
  const displayBody = item.isCustom
    ? (item.translation || item.arabic || '')
    : (activeLang === 'ar'
      ? item.arabic
      : (activePack?.translations?.[item.id] || activePack?.translations?.[cKey]) || item.translation || '');

  return {
    titleNorm: normalize(titleParts.join(' ')),
    bodyNorm: normalize(bodyParts.join(' ')),
    arabicNorm: normalize(arabic),
    catNorm: normalize(catLabel),
    displayTitle,
    displayBody,
    catLabel,
  };
}

export function searchAdhkar(rawQuery, allItems, activeLang, categoryTitleMap = {}) {
  const { phrases, tokens } = parseQuery(rawQuery);
  if (phrases.length === 0 && tokens.length === 0) return [];

  const results = [];
  for (const item of allItems) {
    const s = getAllSearchableTexts(item, activeLang, categoryTitleMap);
    const fullHaystack = `${s.titleNorm} ${s.bodyNorm} ${s.arabicNorm} ${s.catNorm}`;

    let score = 0;
    let allPhrasesMatched = true;
    for (const p of phrases) {
      if (s.titleNorm.includes(p)) score += 120;
      else if (s.arabicNorm.includes(p)) score += 100;
      else if (s.bodyNorm.includes(p)) score += 70;
      else if (s.catNorm.includes(p)) score += 50;
      else {
        allPhrasesMatched = false;
        break;
      }
    }
    if (!allPhrasesMatched) continue;

    let tokenHits = 0;
    for (const tok of tokens) {
      let hit = false;
      if (s.titleNorm.includes(tok)) {
        score += 45;
        hit = true;
      }
      if (s.arabicNorm.includes(tok)) {
        score += 38;
        hit = true;
      }
      if (s.catNorm.includes(tok)) {
        score += 30;
        hit = true;
      }
      if (s.bodyNorm.includes(tok)) {
        score += 18;
        hit = true;
      }
      if (!hit && fullHaystack.includes(tok)) {
        score += 8;
        hit = true;
      }
      if (hit) tokenHits++;
    }

    if (tokens.length > 0 && tokenHits === 0 && phrases.length === 0) continue;
    if (tokens.length > 0 && phrases.length === 0 && tokenHits < tokens.length) {
      // Allow partial matches with reduced score if at least half matched
      if (tokenHits * 2 < tokens.length) continue;
      score = Math.round(score * 0.6);
    }

    if (score > 0) {
      results.push({
        item,
        score,
        displayTitle: s.displayTitle,
        displayBody: s.displayBody,
        categoryLabel: s.catLabel,
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}
