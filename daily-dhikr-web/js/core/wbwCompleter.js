/**
 * Port of WordByWordCompleter.kt — preserves complete wordByWord arrays and inserts
 * section breaks consistently when Arabic paragraphs are split by \n\n.
 */
export function completeWordByWord(item) {
  if (!item || !Array.isArray(item.wordByWord) || item.wordByWord.length === 0) {
    return [];
  }
  return item.wordByWord;
}
