import { Establishment } from '../types/orientation';
import { normalizeText } from './geo';

export type SuggestionCategory =
  | 'Commune'
  | 'Établissement'
  | 'Formation'
  | 'Métier'
  | 'Secteur'
  | 'Diplôme'
  | 'Option'
  | 'Mot-clé';

export interface SearchSuggestion {
  value: string;
  category: SuggestionCategory;
  matchCount: number;
  score: number;
}

interface IndexedTerm {
  value: string;
  norm: string;
  clean: string;
  phon: string;
  tokens: string[];
  tokenPhons: string[];
  category: SuggestionCategory;
  categoryWeight: number;
  matchCount: number;
}

export interface SearchVocabularyIndex {
  items: IndexedTerm[];
  haystacks: string[];
}

const CATEGORY_WEIGHT: Record<SuggestionCategory, number> = {
  Commune: 1.06,
  Secteur: 1.05,
  'Mot-clé': 1.04,
  Métier: 1.03,
  Diplôme: 1.02,
  Formation: 1.0,
  Option: 0.99,
  Établissement: 0.98,
};

const STOP_WORDS = new Set([
  'a',
  'au',
  'aux',
  'avec',
  'bac',
  'baccalaureat',
  'cap',
  'capa',
  'cfa',
  'chez',
  'dans',
  'de',
  'des',
  'du',
  'en',
  'et',
  'general',
  'generale',
  'le',
  'la',
  'les',
  'lycee',
  'metier',
  'metiers',
  'option',
  'ou',
  'par',
  'plus',
  'polyvalent',
  'pour',
  'pro',
  'professionnel',
  'professionnelle',
  'sans',
  'section',
  'site',
  'sous',
  'specialite',
  'sur',
  'technologique',
  'tous',
  'tout',
  'une',
  'voie',
]);

function simplifySpaces(text: string): string {
  return normalizeText(text)
    .replace(/[œ]/g, 'oe')
    .replace(/[æ]/g, 'ae')
    .replace(/['’\-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function frenchPhoneticKey(input: string): string {
  let s = simplifySpaces(input);
  if (!s) return '';

  // Common French grapheme normalizations
  s = s
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'k')
    .replace(/q/g, 'k')
    .replace(/ch/g, 'sh')
    .replace(/sch/g, 'sh')
    .replace(/gu([eiy])/g, 'g$1')
    .replace(/c([eiy])/g, 's$1')
    .replace(/c/g, 'k')
    .replace(/tion/g, 'sion')
    .replace(/ssion/g, 'sion')
    .replace(/eau/g, 'o')
    .replace(/au/g, 'o')
    .replace(/ai/g, 'e')
    .replace(/ei/g, 'e')
    .replace(/ou/g, 'u')
    .replace(/an|am|en|em/g, 'an')
    .replace(/in|im|ain|ein|yn/g, 'in')
    .replace(/on|om/g, 'on')
    .replace(/y/g, 'i')
    .replace(/z/g, 's')
    .replace(/h/g, '');

  // Collapse consecutive duplicate characters (e.g. cuisinne -> cuisine)
  s = s.replace(/(.)\1+/g, '$1');

  // Trim trailing silent French letters on words > 3 chars
  s = s
    .split(' ')
    .map((w) => (w.length > 3 ? w.replace(/[estdxr]+$/, '') || w : w))
    .join(' ');

  return s.trim();
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }

  return dp[m][n];
}

function editSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (Math.abs(a.length - b.length) > Math.ceil(maxLen * 0.55)) return 0;
  const dist = damerauLevenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

function bigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const mapA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    mapA.set(bg, (mapA.get(bg) || 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = mapA.get(bg) || 0;
    if (count > 0) {
      intersection++;
      mapA.set(bg, count - 1);
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

function wordSimilarity(
  qClean: string,
  qPhon: string,
  tClean: string,
  tPhon: string
): number {
  if (!qClean || !tClean) return 0;
  if (qClean === tClean) return 1;

  const ed = editSimilarity(qClean, tClean);
  const ph = editSimilarity(qPhon, tPhon);
  const dice = bigramDice(qClean, tClean);

  let prefixBonus = 0;
  if (qClean.length >= 2 && tClean.startsWith(qClean)) {
    prefixBonus = 0.14;
  } else if (
    qClean.length >= 2 &&
    tClean.length >= 2 &&
    qClean.slice(0, 2) === tClean.slice(0, 2)
  ) {
    prefixBonus = 0.05;
  } else if (qPhon.length >= 1 && tPhon.length >= 1 && qPhon[0] === tPhon[0]) {
    prefixBonus = 0.03;
  }

  const combined = Math.max(ed * 0.65 + ph * 0.35, ph * 0.85, dice * 0.72 + ph * 0.28);
  return Math.min(1, combined + prefixBonus);
}

function capitalizeWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function buildEstablishmentHaystack(est: Establishment): string {
  return normalizeText(
    [
      est.name,
      est.uai,
      est.commune,
      est.postalCode,
      est.subType,
      est.rawType || '',
      est.statusDetail || est.status,
      est.academie || '',
      ...est.languages,
      ...est.specialSections,
      ...est.sportSections,
      ...est.modalities,
      ...est.formations.flatMap((f) => [
        f.title,
        ...f.sectors,
        ...f.subSectors,
        f.diploma,
        f.specialitePrecision || '',
        ...f.careers,
        ...f.modalities,
      ]),
    ].join(' ')
  );
}

export function buildSearchVocabularyIndex(
  establishments: Establishment[]
): SearchVocabularyIndex {
  const haystacks = establishments.map(buildEstablishmentHaystack);
  const candidates = new Map<
    string,
    { value: string; category: SuggestionCategory }
  >();

  const register = (raw: string, category: SuggestionCategory) => {
    const trimmed = raw.trim();
    if (trimmed.length < 2) return;
    const norm = normalizeText(trimmed);
    if (!norm || candidates.has(norm)) return;
    candidates.set(norm, { value: trimmed, category });
  };

  for (const est of establishments) {
    register(est.commune, 'Commune');
    est.formations.forEach((f) => {
      f.sectors.forEach((s) => register(s, 'Secteur'));
      register(f.diploma, 'Diplôme');
      f.careers.forEach((c) => register(c, 'Métier'));
      f.subSectors.forEach((sub) => register(sub, 'Métier'));
    });
    est.languages.forEach((l) => register(l, 'Option'));
    est.specialSections.forEach((sp) => register(sp, 'Option'));
    est.sportSections.forEach((sp) => register(sp, 'Option'));
  }

  for (const est of establishments) {
    register(est.name, 'Établissement');
    est.formations.forEach((f) => {
      register(f.title, 'Formation');
      const rawWords = `${f.title} ${f.careers.join(' ')} ${f.subSectors.join(' ')}`
        .split(/[\s,;/()'"’]+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 4 && !/^\d+$/.test(w));

      for (const word of rawWords) {
        const cleanWord = normalizeText(word);
        if (!STOP_WORDS.has(cleanWord) && !candidates.has(cleanWord)) {
          register(capitalizeWord(word), 'Mot-clé');
        }
      }
    });
  }

  const items: IndexedTerm[] = [];
  for (const [norm, { value, category }] of candidates.entries()) {
    let matchCount = 0;
    for (let i = 0; i < haystacks.length; i++) {
      if (haystacks[i].includes(norm)) {
        matchCount++;
      }
    }
    if (matchCount === 0) continue;

    const clean = simplifySpaces(value);
    const tokens = clean.split(' ').filter((t) => t.length >= 2);
    items.push({
      value,
      norm,
      clean,
      phon: frenchPhoneticKey(value),
      tokens,
      tokenPhons: tokens.map((t) => frenchPhoneticKey(t)),
      category,
      categoryWeight: CATEGORY_WEIGHT[category],
      matchCount,
    });
  }

  return { items, haystacks };
}

export function hasExactQueryMatch(
  index: SearchVocabularyIndex,
  query: string
): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  for (let i = 0; i < index.haystacks.length; i++) {
    if (index.haystacks[i].includes(q)) {
      return true;
    }
  }
  return false;
}

export function getSpellingSuggestions(
  index: SearchVocabularyIndex,
  query: string,
  limit = 6
): SearchSuggestion[] {
  const qNorm = normalizeText(query);
  const qClean = simplifySpaces(query);
  if (qClean.length < 2) return [];

  const qPhon = frenchPhoneticKey(query);
  const qTokens = qClean.split(' ').filter((t) => t.length >= 2);
  const qTokenPhons = qTokens.map((t) => frenchPhoneticKey(t));

  const scored: SearchSuggestion[] = [];

  for (const item of index.items) {
    if (item.norm === qNorm) continue;

    let baseScore = wordSimilarity(qClean, qPhon, item.clean, item.phon);

    if (qTokens.length <= 1) {
      // Single-word query compared against individual tokens of multi-word entries
      for (let i = 0; i < item.tokens.length; i++) {
        const tokenScore = wordSimilarity(
          qClean,
          qPhon,
          item.tokens[i],
          item.tokenPhons[i]
        );
        // Slightly prefer standalone words over matching one word inside a long name
        const adjusted =
          item.tokens.length === 1 ? tokenScore : tokenScore * 0.95;
        if (adjusted > baseScore) {
          baseScore = adjusted;
        }
      }
    } else if (item.tokens.length >= 2) {
      // Multi-word query compared token-by-token
      let tokenSum = 0;
      for (let i = 0; i < qTokens.length; i++) {
        let bestForToken = 0;
        for (let j = 0; j < item.tokens.length; j++) {
          const s = wordSimilarity(
            qTokens[i],
            qTokenPhons[i],
            item.tokens[j],
            item.tokenPhons[j]
          );
          if (s > bestForToken) bestForToken = s;
        }
        tokenSum += bestForToken;
      }
      const multiScore = tokenSum / qTokens.length;
      if (multiScore > baseScore) {
        baseScore = multiScore;
      }
    }

    const minThreshold = qClean.length <= 3 ? 0.65 : 0.56;
    if (baseScore < minThreshold) continue;

    const popularityBonus = Math.min(0.04, Math.log10(item.matchCount + 1) * 0.02);
    const finalScore = baseScore * item.categoryWeight + popularityBonus;

    scored.push({
      value: item.value,
      category: item.category,
      matchCount: item.matchCount,
      score: finalScore,
    });
  }

  scored.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.015) return b.score - a.score;
    return b.matchCount - a.matchCount;
  });

  // Deduplicate near-identical labels
  const results: SearchSuggestion[] = [];
  const seenClean = new Set<string>();
  for (const entry of scored) {
    const key = simplifySpaces(entry.value);
    if (seenClean.has(key)) continue;
    seenClean.add(key);
    results.push(entry);
    if (results.length >= limit) break;
  }

  return results;
}
