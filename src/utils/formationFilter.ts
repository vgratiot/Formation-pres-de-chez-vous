import { Establishment, Formation, SearchFilters } from '../types/orientation';
import { normalizeText } from './geo';

export function hasFormationLevelFilters(filters: SearchFilters): boolean {
  return (
    filters.sector !== 'all' ||
    (filters.sectors !== undefined && filters.sectors.length > 0) ||
    filters.diploma !== 'all' ||
    filters.modality !== 'all' ||
    filters.career.trim() !== '' ||
    filters.query.trim() !== ''
  );
}

export function formationMatchesStructuredFilters(
  f: Formation,
  filters: SearchFilters
): boolean {
  if (filters.sector !== 'all' && !f.sectors.includes(filters.sector)) {
    return false;
  }
  if (
    filters.sectors &&
    filters.sectors.length > 0 &&
    !f.sectors.some((s) => filters.sectors!.includes(s))
  ) {
    return false;
  }
  if (filters.diploma !== 'all' && f.diploma !== filters.diploma) {
    return false;
  }
  if (filters.modality !== 'all' && !f.modalities.includes(filters.modality)) {
    return false;
  }
  const careerFilter = normalizeText(filters.career);
  if (
    careerFilter !== '' &&
    !f.careers.some((c) => normalizeText(c).includes(careerFilter)) &&
    !normalizeText(f.title).includes(careerFilter) &&
    !f.subSectors.some((s) => normalizeText(s).includes(careerFilter))
  ) {
    return false;
  }
  return true;
}

export function formationMatchesQuery(f: Formation, query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const haystack = normalizeText(
    [
      f.title,
      ...f.sectors,
      ...f.subSectors,
      f.diploma,
      f.specialitePrecision || '',
      ...f.careers,
      ...f.modalities,
    ].join(' ')
  );
  return haystack.includes(q);
}

export function getMatchingFormationsForDrawer(
  establishment: Establishment,
  filters?: SearchFilters
): Formation[] {
  if (!filters || !hasFormationLevelFilters(filters)) {
    return establishment.formations;
  }

  const structuredMatches = establishment.formations.filter((f) =>
    formationMatchesStructuredFilters(f, filters)
  );

  const q = normalizeText(filters.query);
  if (!q) {
    return structuredMatches;
  }

  const queryMatches = structuredMatches.filter((f) =>
    formationMatchesQuery(f, filters.query)
  );

  // If the text query targeted a formation/sector/diploma present in this establishment,
  // show only those matching formations. If the query matched the establishment name/commune/UAI
  // rather than a specific formation, keep all formations satisfying the structured filters.
  return queryMatches.length > 0 ? queryMatches : structuredMatches;
}
