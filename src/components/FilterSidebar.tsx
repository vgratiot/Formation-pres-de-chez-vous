import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ALL_DIPLOMAS,
  ALL_LANGUAGES,
  ALL_SECTORS,
  ALL_SPECIAL_OPTIONS,
  ALL_SPORT_SECTIONS,
  DEPARTMENTS,
} from '../data/sectorsAndEnvies';
import {
  DepartmentCode,
  DiplomaLevel,
  EstablishmentFilterGroup,
  EstablishmentStatus,
  InternatStatus,
  ProfessionalSector,
  SearchFilters,
  TrainingModality,
} from '../types/orientation';

interface FilterSidebarProps {
  filters: SearchFilters;
  onApply: (next: SearchFilters) => void;
  onReset: () => void;
  resultCount: number;
  onLocateHome: (query: string) => Promise<boolean>;
  homeLabel: string | null;
  homeLookupError: string | null;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onApply,
  onReset,
  resultCount,
  onLocateHome,
  homeLabel,
  homeLookupError,
}) => {
  const [draftFilters, setDraftFilters] = useState<SearchFilters>(filters);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [homeInput, setHomeInput] = useState(filters.homeLocation);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setDraftFilters(filters);
    setHomeInput(filters.homeLocation);
  }, [filters]);

  const update = <K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleHomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocating(true);
    const ok = await onLocateHome(homeInput);
    setLocating(false);
    if (ok) {
      const trimmed = homeInput.trim();
      setDraftFilters((prev) => ({
        ...prev,
        homeLocation: trimmed,
        radiusKm: trimmed ? (prev.radiusKm ?? 30) : null,
      }));
    }
  };

  const activeFiltersCount = [
    draftFilters.department !== 'all',
    draftFilters.filterGroup !== 'all',
    draftFilters.status !== 'all',
    draftFilters.internat !== 'all',
    draftFilters.diploma !== 'all',
    draftFilters.modality !== 'all',
    draftFilters.sector !== 'all' ||
      (draftFilters.sectors !== undefined && draftFilters.sectors.length > 0),
    draftFilters.career !== '',
    draftFilters.language !== 'all',
    draftFilters.sportSection !== 'all',
    draftFilters.specialOption !== 'all',
    draftFilters.radiusKm !== null && homeLabel !== null,
  ].filter(Boolean).length;

  return (
    <aside
      className="bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full lg:min-h-0"
      aria-label="Filtres de recherche multicritères"
    >
      {/* Header du panneau filtres */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal
            className="w-4 h-4 text-blue-700 shrink-0"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-900 truncate">
            Filtres combinables
          </h2>
          {activeFiltersCount > 0 && (
            <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
              ({activeFiltersCount})
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {resultCount} résultat{resultCount > 1 ? 's' : ''}
          </span>
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setHomeInput('');
                onReset();
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* Corps des filtres */}
      <div className="p-4 space-y-4 overflow-y-auto flex-1">
        {/* Département */}
        <div>
          <label
            htmlFor="filter-dept"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Département
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => update('department', 'all')}
              className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                draftFilters.department === 'all'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Tous (5)
            </button>
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept.code}
                type="button"
                onClick={() => update('department', dept.code as DepartmentCode)}
                className={`px-2 py-2 text-xs font-medium rounded-md border transition-colors truncate cursor-pointer ${
                  draftFilters.department === dept.code
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
                title={`${dept.code} - ${dept.name}`}
              >
                {dept.code} · {dept.name}
              </button>
            ))}
          </div>
        </div>

        {/* Secteur professionnel */}
        <div>
          <label
            htmlFor="filter-sector"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Secteur professionnel
          </label>
          <select
            id="filter-sector"
            value={draftFilters.sector}
            onChange={(e) =>
              setDraftFilters((prev) => ({
                ...prev,
                sector: e.target.value as ProfessionalSector | 'all',
                sectors: undefined,
              }))
            }
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600"
          >
            <option value="all">Tous les secteurs (17)</option>
            {ALL_SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Diplôme / Formation */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="filter-diploma"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Diplôme / Niveau
            </label>
            <select
              id="filter-diploma"
              value={draftFilters.diploma}
              onChange={(e) =>
                update('diploma', e.target.value as DiplomaLevel | 'all')
              }
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600"
            >
              <option value="all">Tous diplômes</option>
              {ALL_DIPLOMAS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-modality"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Modalité
            </label>
            <select
              id="filter-modality"
              value={draftFilters.modality}
              onChange={(e) =>
                update('modality', e.target.value as TrainingModality | 'all')
              }
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600"
            >
              <option value="all">Toutes voies</option>
              <option value="Voie scolaire">Voie scolaire</option>
              <option value="Apprentissage">Apprentissage</option>
            </select>
          </div>
        </div>

        {/* Type d'établissement & Statut */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="filter-type"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Établissement
            </label>
            <select
              id="filter-type"
              value={draftFilters.filterGroup}
              onChange={(e) =>
                update(
                  'filterGroup',
                  e.target.value as EstablishmentFilterGroup | 'all'
                )
              }
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600"
            >
              <option value="all">Lycées & CFA</option>
              <option value="Lycée">Lycée</option>
              <option value="CFA">CFA</option>
              <option value="Mixte">Mixte (Polyvalent / Agricole / MFR)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Statut
            </label>
            <select
              id="filter-status"
              value={draftFilters.status}
              onChange={(e) =>
                update('status', e.target.value as EstablishmentStatus | 'all')
              }
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600"
            >
              <option value="all">Public & Privé</option>
              <option value="Public">Public</option>
              <option value="Privé">Privé</option>
            </select>
          </div>
        </div>

        {/* Internat */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Internat
          </span>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'Oui', 'Non', 'Indéterminé'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => update('internat', opt as InternatStatus | 'all')}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  draftFilters.internat === opt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt === 'all' ? 'Indifférent' : opt}
              </button>
            ))}
          </div>
        </div>

        {/* Distance & Rayon géographique */}
        <div className="pt-2 border-t border-slate-200">
          <div className="flex items-center gap-1.5 mb-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-700">
              Distance depuis ma commune
            </span>
          </div>
          <form onSubmit={handleHomeSubmit} className="flex gap-1.5">
            <input
              type="text"
              value={homeInput}
              onChange={(e) => setHomeInput(e.target.value)}
              placeholder="Commune ou code postal (ex: Amiens)"
              aria-label="Commune ou code postal de domicile"
              className="flex-1 min-w-0 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={locating}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {locating ? '...' : 'Calculer'}
            </button>
          </form>

          {homeLabel && (
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
              <span className="truncate">Départ : {homeLabel}</span>
              <select
                aria-label="Rayon de recherche en kilomètres"
                value={draftFilters.radiusKm ?? ''}
                onChange={(e) =>
                  update(
                    'radiusKm',
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-mono tabular-nums"
              >
                <option value="">Tout rayon</option>
                <option value="15">≤ 15 km</option>
                <option value="30">≤ 30 km</option>
                <option value="50">≤ 50 km</option>
                <option value="80">≤ 80 km</option>
              </select>
            </div>
          )}

          {homeLookupError && (
            <p className="mt-1.5 text-xs text-amber-700">{homeLookupError}</p>
          )}
        </div>

        {/* Enseignements particuliers (Langues, Sports, Options) */}
        <div className="pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 py-1 cursor-pointer"
          >
            <span>Langues, sections sportives & options</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-2.5 space-y-2.5">
              <div>
                <label
                  htmlFor="filter-language"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Langue vivante
                </label>
                <select
                  id="filter-language"
                  value={draftFilters.language}
                  onChange={(e) => update('language', e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="all">Toutes les langues</option>
                  {ALL_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-sport"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Section sportive
                </label>
                <select
                  id="filter-sport"
                  value={draftFilters.sportSection}
                  onChange={(e) => update('sportSection', e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="all">Indifférent</option>
                  {ALL_SPORT_SECTIONS.map((sp) => (
                    <option key={sp} value={sp}>
                      Avec {sp.toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-option"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Enseignement ou dispositif particulier
                </label>
                <select
                  id="filter-option"
                  value={draftFilters.specialOption}
                  onChange={(e) => update('specialOption', e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="all">Tous dispositifs</option>
                  {ALL_SPECIAL_OPTIONS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pied de panneau : bouton Appliquer les filtres */}
      <div className="p-4 border-t border-slate-200 bg-slate-50 shrink-0">
        <button
          type="button"
          onClick={() => onApply(draftFilters)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          Appliquer les filtres
        </button>
      </div>
    </aside>
  );
};
