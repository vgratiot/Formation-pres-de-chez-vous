import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { EnviesExplorer } from './components/EnviesExplorer';
import { EstablishmentDetailDrawer } from './components/EstablishmentDetailDrawer';
import { FilterSidebar } from './components/FilterSidebar';
import { InteractiveMap } from './components/InteractiveMap';
import { MySelectionView } from './components/MySelectionView';
import { SourcesAndPrivacyView } from './components/SourcesAndPrivacyView';
import { INITIAL_ESTABLISHMENTS } from './data/establishments';
import { DEPARTMENTS } from './data/sectorsAndEnvies';
import {
  DiplomaLevel,
  Establishment,
  ProfessionalSector,
  SearchFilters,
  SelectionEntry,
} from './types/orientation';
import { getMatchingFormationsForDrawer } from './utils/formationFilter';
import {
  calculateDistanceKm,
  lookupCommuneOnline,
  normalizeText,
  resolveLocalCommune,
} from './utils/geo';
import {
  buildSearchVocabularyIndex,
  getSpellingSuggestions,
  hasExactQueryMatch,
} from './utils/searchSuggestions';

type ActiveTab = 'map' | 'envies' | 'selection' | 'sources';
type MapLayoutMode = 'map' | 'list';

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  department: 'all',
  filterGroup: 'all',
  status: 'all',
  internat: 'all',
  diploma: 'all',
  modality: 'all',
  sector: 'all',
  sectors: undefined,
  career: '',
  language: 'all',
  sportSection: 'all',
  specialOption: 'all',
  homeLocation: '',
  radiusKm: null,
};

const STORAGE_SELECTION_KEY = 'orientation_3e_selection_v1';

export default function App() {
  const [establishments, setEstablishments] = useState<Establishment[]>(
    INITIAL_ESTABLISHMENTS
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [layoutMode, setLayoutMode] = useState<MapLayoutMode>('map');
  const [isNewSearchActive, setIsNewSearchActive] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [selectedEst, setSelectedEst] = useState<Establishment | null>(null);
  const [showSelectionOnlyOnMap, setShowSelectionOnlyOnMap] = useState(false);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [visibleListCount, setVisibleListCount] = useState(60);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);

  const handleSelectEstablishment = useCallback((est: Establishment) => {
    setSelectedEst(est);
  }, []);

  const [homeCoords, setHomeCoords] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [homeLookupError, setHomeLookupError] = useState<string | null>(null);

  const [selectionEntries, setSelectionEntries] = useState<SelectionEntry[]>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_SELECTION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return [];
          return parsed
            .map((item): SelectionEntry | null => {
              if (typeof item === 'string') {
                return { establishmentId: item, formationIds: null };
              }
              if (
                item &&
                typeof item === 'object' &&
                typeof item.establishmentId === 'string'
              ) {
                return {
                  establishmentId: item.establishmentId,
                  formationIds: Array.isArray(item.formationIds)
                    ? item.formationIds.filter(
                        (fid: unknown): fid is string => typeof fid === 'string'
                      )
                    : null,
                };
              }
              return null;
            })
            .filter((entry): entry is SelectionEntry => entry !== null);
        }
      } catch {
        return [];
      }
      return [];
    }
  );

  const selectionIds = useMemo(
    () => selectionEntries.map((entry) => entry.establishmentId),
    [selectionEntries]
  );

  useEffect(() => {
    setVisibleListCount(60);
  }, [filters, homeCoords]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setSuggestionsDismissed(true);
        setActiveSuggestionIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SELECTION_KEY,
        JSON.stringify(selectionEntries)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [selectionEntries]);

  const toggleSelection = (
    id: string,
    formationIds: string[] | null = null
  ) => {
    setSelectionEntries((prev) => {
      const existing = prev.find((item) => item.establishmentId === id);
      if (!existing) {
        return [...prev, { establishmentId: id, formationIds }];
      }

      if (formationIds === null || existing.formationIds === null) {
        return prev.filter((item) => item.establishmentId !== id);
      }

      const missing = formationIds.filter(
        (fid) => !existing.formationIds!.includes(fid)
      );

      if (missing.length > 0) {
        const merged = Array.from(
          new Set([...existing.formationIds, ...formationIds])
        );
        return prev.map((item) =>
          item.establishmentId === id
            ? { ...item, formationIds: merged }
            : item
        );
      }

      const remaining = existing.formationIds.filter(
        (fid) => !formationIds.includes(fid)
      );
      if (remaining.length === 0) {
        return prev.filter((item) => item.establishmentId !== id);
      }
      return prev.map((item) =>
        item.establishmentId === id
          ? { ...item, formationIds: remaining }
          : item
      );
    });
  };

  const handleLocateHome = async (query: string): Promise<boolean> => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHomeCoords(null);
      setHomeLookupError(null);
      return true;
    }

    setHomeLookupError(null);
    const local = resolveLocalCommune(trimmed, establishments);
    if (local) {
      setHomeCoords(local);
      return true;
    }

    const remote = await lookupCommuneOnline(trimmed);
    if (remote) {
      setHomeCoords(remote);
      return true;
    }

    setHomeCoords(null);
    setHomeLookupError(
      'Commune non trouvée. Essaie une ville ou un code postal des départements 02, 51, 60, 77 ou 80.'
    );
    return false;
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setHomeCoords(null);
    setHomeLookupError(null);
    setShowSelectionOnlyOnMap(false);
  };

  // Filtrage multicritères combinable
  const filteredWithDistances = useMemo(() => {
    const q = normalizeText(filters.query);
    const careerFilter = normalizeText(filters.career);

    const items = establishments
      .map((est) => {
        const dist = homeCoords
          ? calculateDistanceKm(homeCoords.lat, homeCoords.lng, est.lat, est.lng)
          : null;
        return { est, distanceKm: dist };
      })
      .filter(({ est, distanceKm }) => {
        if (
          filters.department !== 'all' &&
          est.department !== filters.department
        ) {
          return false;
        }
        if (
          filters.filterGroup !== 'all' &&
          est.filterGroup !== filters.filterGroup
        ) {
          return false;
        }
        if (filters.status !== 'all' && est.status !== filters.status) {
          return false;
        }
        if (filters.internat !== 'all' && est.internat !== filters.internat) {
          return false;
        }
        if (
          filters.language !== 'all' &&
          !est.languages.some(
            (l) => normalizeText(l) === normalizeText(filters.language)
          )
        ) {
          return false;
        }
        if (
          filters.sportSection !== 'all' &&
          est.sportSections.length === 0 &&
          !est.specialSections.includes('Section sportive')
        ) {
          return false;
        }
        if (
          filters.specialOption !== 'all' &&
          !est.specialSections.some((op) =>
            normalizeText(op).includes(normalizeText(filters.specialOption))
          )
        ) {
          return false;
        }
        if (
          filters.radiusKm !== null &&
          distanceKm !== null &&
          distanceKm > filters.radiusKm
        ) {
          return false;
        }

        // Critères portant sur les formations (cumulables sur la même formation ou l'établissement)
        const hasFormationCriteria =
          filters.sector !== 'all' ||
          (filters.sectors !== undefined && filters.sectors.length > 0) ||
          filters.diploma !== 'all' ||
          careerFilter !== '';

        if (hasFormationCriteria) {
          const matchingFormation = est.formations.some((f) => {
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
            if (
              filters.modality !== 'all' &&
              !f.modalities.includes(filters.modality)
            ) {
              return false;
            }
            if (
              careerFilter !== '' &&
              !f.careers.some((c) => normalizeText(c).includes(careerFilter)) &&
              !normalizeText(f.title).includes(careerFilter) &&
              !f.subSectors.some((s) => normalizeText(s).includes(careerFilter))
            ) {
              return false;
            }
            return true;
          });
          if (!matchingFormation) return false;
        } else if (filters.modality !== 'all') {
          const modalityFilter = filters.modality;
          const hasModality =
            est.modalities.includes(modalityFilter) ||
            est.formations.some((f) => f.modalities.includes(modalityFilter));
          if (!hasModality) return false;
        }

        // Recherche libre texte (nom, UAI, commune, CP, métier, formation, secteur, option)
        if (q) {
          const haystack = normalizeText(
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
          if (!haystack.includes(q)) return false;
        }

        return true;
      });

    if (homeCoords) {
      items.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    return items;
  }, [establishments, filters, homeCoords]);

  const filteredEstablishments = useMemo(
    () => filteredWithDistances.map((item) => item.est),
    [filteredWithDistances]
  );

  const selectedEstablishments = useMemo(
    () =>
      selectionEntries
        .map((entry) => {
          const est = establishments.find(
            (e) => e.id === entry.establishmentId
          );
          if (!est) return null;
          if (entry.formationIds === null || est.formations.length === 0) {
            return est;
          }
          const selectedIdSet = new Set(entry.formationIds);
          const keptFormations = est.formations.filter((f) =>
            selectedIdSet.has(f.id)
          );
          const keptModalities =
            keptFormations.length > 0
              ? Array.from(new Set(keptFormations.flatMap((f) => f.modalities)))
              : est.modalities;
          return {
            ...est,
            formations: keptFormations,
            modalities: keptModalities,
          };
        })
        .filter((e): e is Establishment => e !== null),
    [establishments, selectionEntries]
  );

  const handleApplyPathway = (params: {
    sector?: ProfessionalSector | 'all';
    sectors?: ProfessionalSector[];
    career?: string;
    diploma?: DiplomaLevel | 'all';
  }) => {
    const multiSectors =
      params.sectors && params.sectors.length > 1 ? params.sectors : undefined;
    const singleSector =
      params.sectors && params.sectors.length === 1
        ? params.sectors[0]
        : (params.sector ?? 'all');

    setFilters((prev) => ({
      ...prev,
      sector: multiSectors ? 'all' : singleSector,
      sectors: multiSectors,
      career: '',
      diploma: params.diploma ?? 'all',
      query: params.career ?? '',
    }));
    setShowSelectionOnlyOnMap(false);
    setIsNewSearchActive(true);
    setActiveTab('map');
  };

  const hasActiveSearch =
    filters.query.trim() !== '' ||
    filters.department !== 'all' ||
    filters.filterGroup !== 'all' ||
    filters.status !== 'all' ||
    filters.internat !== 'all' ||
    filters.diploma !== 'all' ||
    filters.modality !== 'all' ||
    filters.sector !== 'all' ||
    (filters.sectors !== undefined && filters.sectors.length > 0) ||
    filters.career !== '' ||
    filters.language !== 'all' ||
    filters.sportSection !== 'all' ||
    filters.specialOption !== 'all' ||
    (filters.radiusKm !== null && homeCoords !== null);

  const searchVocabularyIndex = useMemo(
    () => buildSearchVocabularyIndex(establishments),
    [establishments]
  );

  const queryHasExactMatch = useMemo(
    () => hasExactQueryMatch(searchVocabularyIndex, filters.query),
    [searchVocabularyIndex, filters.query]
  );

  const spellingSuggestions = useMemo(() => {
    if (filters.query.trim().length < 2 || queryHasExactMatch) {
      return [];
    }
    return getSpellingSuggestions(searchVocabularyIndex, filters.query, 6);
  }, [searchVocabularyIndex, filters.query, queryHasExactMatch]);

  const showSpellingSuggestions =
    isNewSearchActive &&
    !suggestionsDismissed &&
    spellingSuggestions.length > 0;

  const handleSelectSuggestion = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      query: value,
      career: '',
    }));
    setSuggestionsDismissed(true);
    setActiveSuggestionIdx(-1);
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 text-slate-900 ${
        activeTab === 'map' ? 'lg:h-dvh lg:overflow-hidden' : ''
      }`}
    >
      {/* Top Bar Contract : 3 zones strictes (Marque | 3-4 liens | 1 action principale) */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 min-h-16 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 xl:gap-x-6 gap-y-2 shrink-0 no-print">
        {/* Zone 1 : Wordmark unique sur une ligne */}
        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className="text-sm sm:text-base xl:text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Mon orientation, près de chez moi
        </button>

        {/* Zone 2 : Navigation textuelle concise */}
        <nav
          className="hidden md:flex order-3 lg:order-2 w-full lg:w-auto lg:flex-1 flex-wrap items-center justify-center gap-x-4 xl:gap-x-5 gap-y-1.5 pt-2 lg:pt-0 border-t border-slate-100 lg:border-t-0 text-xs xl:text-[13px] 2xl:text-sm font-medium text-slate-600 min-w-0"
          aria-label="Navigation principale"
        >
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`py-1 leading-snug text-center border-b-2 transition-colors cursor-pointer ${
              activeTab === 'map'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Rechercher un établissement, une formation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('envies')}
            className={`py-1 leading-snug text-center border-b-2 transition-colors cursor-pointer ${
              activeTab === 'envies'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Rechercher par centre d'intérêt ou secteur professionnel
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sources')}
            className={`py-1 leading-snug whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'sources'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Sources et RGPD
          </button>
        </nav>

        {/* Zone 3 : Action principale */}
        <div className="order-2 lg:order-3 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('selection')}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Ma sélection (
              <span className="font-mono tabular-nums">
                {selectionIds.length}
              </span>
              )
            </span>
          </button>
        </div>
      </header>

      {/* Navigation mobile secondaire compacte */}
      <div className="flex md:hidden items-center justify-around border-b border-slate-200 bg-white px-2 py-1.5 text-xs font-medium no-print">
        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeTab === 'map' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          Carte
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('envies')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeTab === 'envies' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          Mes envies
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeTab === 'sources' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          Sources & RGPD
        </button>
      </div>

      {/* Contenu principal */}
      {activeTab === 'map' && (
        <main className="flex-1 flex flex-col min-h-0">
          {/* Barre de recherche rapide & envies */}
          <div className="relative z-[500] bg-white border-b border-slate-200 px-4 sm:px-6 py-3 space-y-2.5 shrink-0">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              {isNewSearchActive && (
                <div ref={searchBoxRef} className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={filters.query}
                    onFocus={() => {
                      if (spellingSuggestions.length > 0) {
                        setSuggestionsDismissed(false);
                      }
                    }}
                    onChange={(e) => {
                      setFilters((prev) => ({
                        ...prev,
                        query: e.target.value,
                        career: '',
                      }));
                      setSuggestionsDismissed(false);
                      setActiveSuggestionIdx(-1);
                    }}
                    onKeyDown={(e) => {
                      if (!showSpellingSuggestions) return;
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setActiveSuggestionIdx((idx) =>
                          idx < spellingSuggestions.length - 1 ? idx + 1 : 0
                        );
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setActiveSuggestionIdx((idx) =>
                          idx > 0 ? idx - 1 : spellingSuggestions.length - 1
                        );
                      } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
                        e.preventDefault();
                        handleSelectSuggestion(
                          spellingSuggestions[activeSuggestionIdx].value
                        );
                      } else if (e.key === 'Escape') {
                        setSuggestionsDismissed(true);
                        setActiveSuggestionIdx(-1);
                      }
                    }}
                    placeholder="Rechercher un lycée, un CFA, une commune, un métier (ex: cuisine, automobile, paysagiste) ou un diplôme..."
                    aria-label="Rechercher un établissement, une commune, un métier ou une formation"
                    aria-autocomplete="list"
                    aria-expanded={showSpellingSuggestions}
                    aria-controls={
                      showSpellingSuggestions ? 'search-spelling-suggestions' : undefined
                    }
                    aria-activedescendant={
                      showSpellingSuggestions && activeSuggestionIdx >= 0
                        ? `search-suggestion-${activeSuggestionIdx}`
                        : undefined
                    }
                    className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600"
                  />
                  {filters.query && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({
                          ...prev,
                          query: '',
                          career: '',
                        }));
                        setSuggestionsDismissed(false);
                        setActiveSuggestionIdx(-1);
                      }}
                      aria-label="Effacer la recherche"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {showSpellingSuggestions && (
                    <div
                      id="search-spelling-suggestions"
                      role="listbox"
                      aria-label="Propositions de recherche"
                      className="absolute left-0 right-0 top-full mt-1.5 z-[1100] bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
                    >
                      <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        Orthographe proche — sélectionnez une proposition :
                      </div>
                      <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                        {spellingSuggestions.map((item, idx) => {
                          const isHighlighted = idx === activeSuggestionIdx;
                          return (
                            <button
                              key={`${item.category}-${item.value}`}
                              id={`search-suggestion-${idx}`}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handleSelectSuggestion(item.value)}
                              className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                isHighlighted
                                  ? 'bg-blue-50 text-blue-900'
                                  : 'bg-white text-slate-800 hover:bg-blue-50/60'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <Search
                                  className="w-3.5 h-3.5 text-blue-600 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="text-sm font-medium truncate">
                                  {item.value}
                                </span>
                              </span>
                              <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                                {item.category} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {item.matchCount}
                                </span>{' '}
                                étab.
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bascule Vue Carte / Liste, Nouvelle recherche & Bouton filtres */}
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  aria-pressed={isNewSearchActive}
                  onClick={() => {
                    const shouldDeactivate =
                      isNewSearchActive &&
                      !hasActiveSearch &&
                      !showSelectionOnlyOnMap;
                    handleResetFilters();
                    setSelectedEst(null);
                    setLayoutMode('map');
                    setFiltersOpen(false);
                    setMapResetKey((k) => k + 1);
                    setIsNewSearchActive(!shouldDeactivate);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isNewSearchActive
                      ? 'bg-blue-700 border-blue-700 text-white hover:bg-blue-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Nouvelle recherche
                </button>

                {isNewSearchActive && (
                  <button
                    type="button"
                    aria-pressed={filtersOpen}
                    onClick={() => setFiltersOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      filtersOpen
                        ? 'bg-blue-700 border-blue-700 text-white hover:bg-blue-800'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    Filtres
                  </button>
                )}

                <div
                  className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
                  role="group"
                  aria-label="Mode d'affichage"
                >
                  <button
                    type="button"
                    onClick={() => setLayoutMode('map')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      layoutMode === 'map'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    Carte
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('list')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      layoutMode === 'list'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" aria-hidden="true" />
                    Liste
                  </button>
                </div>
              </div>
            </div>

            {filters.sectors && filters.sectors.length > 1 && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
                <span>
                  Secteurs sélectionnés :{' '}
                  <strong>{filters.sectors.join(' · ')}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, sectors: undefined }))
                  }
                  className="font-semibold underline shrink-0 cursor-pointer"
                >
                  Effacer
                </button>
              </div>
            )}

            {showSelectionOnlyOnMap && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
                <span>
                  Affichage restreint aux{' '}
                  <strong>{selectionIds.length}</strong> établissements de « Ma
                  sélection » sur la carte.
                </span>
                <button
                  type="button"
                  onClick={() => setShowSelectionOnlyOnMap(false)}
                  className="font-semibold underline cursor-pointer"
                >
                  Réafficher tous les résultats
                </button>
              </div>
            )}
          </div>

          {/* Zone de travail principale : Filtres + Liste + Carte */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Panneau Filtres (visible uniquement lorsque le bouton "Filtres" est sélectionné) */}
            {isNewSearchActive && filtersOpen && (
              <div className="lg:w-80 shrink-0 lg:h-full lg:min-h-0">
                <FilterSidebar
                  filters={filters}
                  onApply={(nextFilters) => {
                    setFilters((prev) => ({
                      ...nextFilters,
                      query: prev.query,
                      career: prev.career,
                    }));
                    setFiltersOpen(false);
                  }}
                  onReset={handleResetFilters}
                  resultCount={filteredEstablishments.length}
                  onLocateHome={handleLocateHome}
                  homeLabel={homeCoords?.label ?? null}
                  homeLookupError={homeLookupError}
                />
              </div>
            )}

            {/* Liste des résultats */}
            {layoutMode !== 'map' && (
              <div
                className={`${
                  layoutMode === 'list' ? 'flex-1' : 'lg:w-[390px] shrink-0'
                } min-h-0 bg-slate-50 border-r border-slate-200 overflow-y-auto`}
              >
                <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 sticky top-0 z-10">
                  <span>
                    <strong className="font-mono tabular-nums text-slate-900">
                      {filteredEstablishments.length}
                    </strong>{' '}
                    établissement{filteredEstablishments.length > 1 ? 's' : ''}{' '}
                    trouvé{filteredEstablishments.length > 1 ? 's' : ''}
                  </span>
                  {filters.department !== 'all' && (
                    <span className="font-medium text-blue-700">
                      Dépt. {filters.department} ·{' '}
                      {
                        DEPARTMENTS.find((d) => d.code === filters.department)
                          ?.name
                      }
                    </span>
                  )}
                </div>

                {filteredWithDistances.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-900">
                      Aucun établissement ne correspond à tous ces critères.
                    </p>
                    <p className="text-xs text-slate-600">
                      Essaie d’élargir un filtre (par exemple le rayon en km ou
                      l’internat) pour découvrir les établissements les plus
                      proches.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
                    >
                      Réinitialiser les filtres
                    </button>
                  </div>
                ) : (
                  <div
                    className={`p-3 ${
                      layoutMode === 'list'
                        ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
                        : 'space-y-2.5'
                    }`}
                  >
                    {filteredWithDistances
                      .slice(0, visibleListCount)
                      .map(({ est, distanceKm }) => {
                        const isInSelection = selectionIds.includes(est.id);
                        const isActive = selectedEst?.id === est.id;
                        const modalities = est.modalities.join(' / ');
                        const uniqueDiplomas = Array.from(
                          new Set(est.formations.map((f) => f.diploma))
                        );
                        const diplomasText =
                          uniqueDiplomas.length > 0
                            ? `${uniqueDiplomas.join(' · ')} (${est.formations.length})`
                            : est.filterGroup === 'CFA'
                              ? 'Apprentissage (voir fiche ONISEP)'
                              : 'Filières à consulter sur la fiche';
                        const externalUrl = est.website || est.onisepUrl;

                        return (
                          <article
                            key={est.id}
                            className={`bg-white rounded-xl border p-4 transition-colors ${
                              isActive
                                ? 'border-blue-600 ring-1 ring-blue-600/20'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {/* Titre + Métadonnées sans pilules (Zero-Pill Discipline) */}
                            <div className="text-xs text-slate-500 mb-1">
                              {est.subType} · {est.statusDetail || est.status}
                              {distanceKm !== null && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <span className="font-mono tabular-nums text-blue-700 font-semibold">
                                    {distanceKm} km
                                  </span>
                                </>
                              )}
                            </div>

                            <h3 className="text-sm font-bold text-slate-900 leading-snug">
                              <button
                                type="button"
                                onClick={() => setSelectedEst(est)}
                                className="text-left hover:text-blue-700 cursor-pointer"
                              >
                                {est.name}
                              </button>
                            </h3>

                            <div className="text-xs text-slate-600 mt-1">
                              {est.postalCode && (
                                <span className="font-mono">{est.postalCode} </span>
                              )}
                              {est.commune} ({est.department}) · Internat :{' '}
                              <span className="font-medium text-slate-800">
                                {est.internat}
                              </span>
                            </div>

                            <div className="mt-2.5 pt-2.5 border-t border-slate-100 text-xs text-slate-700 space-y-1">
                              <div className="font-medium text-slate-900">
                                {diplomasText}
                              </div>
                              <div className="text-slate-500">
                                Modalité : {modalities}
                              </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedEst(est)}
                                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                Voir la fiche
                              </button>

                              <div className="flex items-center gap-2">
                                {externalUrl && (
                                  <a
                                    href={externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Site web ou fiche ONISEP de ${est.name}`}
                                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                                  >
                                    <ExternalLink
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const matched =
                                      getMatchingFormationsForDrawer(
                                        est,
                                        filters
                                      );
                                    const formationIdsToToggle =
                                      matched.length < est.formations.length
                                        ? matched.map((f) => f.id)
                                        : null;
                                    toggleSelection(
                                      est.id,
                                      formationIdsToToggle
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                                    isInSelection
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                  }`}
                                >
                                  {isInSelection ? (
                                    <>
                                      <BookmarkCheck
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                      Sélectionné
                                    </>
                                  ) : (
                                    <>
                                      <Bookmark
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                      Ajouter
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                )}

                {filteredWithDistances.length > visibleListCount && (
                  <div className="px-4 pb-5 pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleListCount((c) => c + 60)}
                      className="px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-slate-300 hover:border-blue-500 rounded-lg transition-colors cursor-pointer"
                    >
                      Afficher plus ({filteredWithDistances.length - visibleListCount} restants)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Carte interactive centrale */}
            {layoutMode !== 'list' && (
              <div className="flex-1 min-h-[540px] lg:min-h-0 relative">
                <InteractiveMap
                  establishments={filteredEstablishments}
                  selectedId={selectedEst?.id ?? null}
                  onSelectEstablishment={handleSelectEstablishment}
                  selectedDepartment={filters.department}
                  homeCoords={homeCoords}
                  radiusKm={filters.radiusKm}
                  selectedSelectionIds={selectionIds}
                  showSelectionOnlyOnMap={showSelectionOnlyOnMap}
                  hasActiveSearch={hasActiveSearch}
                  resetViewKey={mapResetKey}
                />
              </div>
            )}
          </div>
        </main>
      )}

      {activeTab === 'envies' && (
        <main className="flex-1">
          <EnviesExplorer onApplyPathway={handleApplyPathway} />
        </main>
      )}

      {activeTab === 'selection' && (
        <main className="flex-1">
          <MySelectionView
            selectedEstablishments={selectedEstablishments}
            onRemove={(id) =>
              setSelectionEntries((prev) =>
                prev.filter((item) => item.establishmentId !== id)
              )
            }
            onClearAll={() => setSelectionEntries([])}
            onOpenEstablishment={(est) => setSelectedEst(est)}
            onViewSelectionOnMap={() => {
              if (selectionIds.length > 0) {
                setShowSelectionOnlyOnMap(true);
              }
              setActiveTab('map');
            }}
            homeLabel={homeCoords?.label ?? null}
          />
        </main>
      )}

      {activeTab === 'sources' && (
        <main className="flex-1">
          <SourcesAndPrivacyView
            establishments={establishments}
            onUpdateEstablishments={setEstablishments}
          />
        </main>
      )}

      {/* Fiche détaillée de l'établissement (Drawer latéral) */}
      {selectedEst && (
        <EstablishmentDetailDrawer
          establishment={selectedEst}
          selectedFormationIds={
            selectionEntries.find((s) => s.establishmentId === selectedEst.id)
              ?.formationIds
          }
          onToggleSelect={toggleSelection}
          onClose={() => setSelectedEst(null)}
          activeFilters={activeTab === 'map' ? filters : undefined}
          distanceKm={
            homeCoords
              ? calculateDistanceKm(
                  homeCoords.lat,
                  homeCoords.lng,
                  selectedEst.lat,
                  selectedEst.lng
                )
              : null
          }
        />
      )}
    </div>
  );
}
