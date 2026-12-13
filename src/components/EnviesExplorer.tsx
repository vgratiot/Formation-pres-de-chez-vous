import React, { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, Check, Compass, Search } from 'lucide-react';
import { INITIAL_ESTABLISHMENTS } from '../data/establishments';
import {
  ALL_DIPLOMAS,
  ALL_SECTORS,
  ENVIE_PATHWAYS,
} from '../data/sectorsAndEnvies';
import { DiplomaLevel, ProfessionalSector } from '../types/orientation';

interface EnviesExplorerProps {
  onApplyPathway: (params: {
    sector?: ProfessionalSector | 'all';
    sectors?: ProfessionalSector[];
    career?: string;
    diploma?: DiplomaLevel | 'all';
  }) => void;
}

type ExplorerTab = 'envies' | 'sectors';

export const EnviesExplorer: React.FC<EnviesExplorerProps> = ({
  onApplyPathway,
}) => {
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>('envies');
  const [selectedEnvieIds, setSelectedEnvieIds] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);

  const [selectedSectors, setSelectedSectors] = useState<ProfessionalSector[]>(
    []
  );
  const [showSectorResults, setShowSectorResults] = useState(false);

  const toggleEnvie = (id: string) => {
    setSelectedEnvieIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      if (next.length === 0) {
        setShowResults(false);
      }
      return next;
    });
  };

  const toggleSector = (sector: ProfessionalSector) => {
    setSelectedSectors((prev) => {
      const next = prev.includes(sector)
        ? prev.filter((item) => item !== sector)
        : [...prev, sector];
      if (next.length === 0) {
        setShowSectorResults(false);
      }
      return next;
    });
  };

  const selectedEnvies = ENVIE_PATHWAYS.filter((envie) =>
    selectedEnvieIds.includes(envie.id)
  );

  const combinedPrimarySectors = Array.from(
    new Set(selectedEnvies.map((envie) => envie.sectors[0]))
  );
  const combinedAllSectors = Array.from(
    new Set(selectedEnvies.flatMap((envie) => envie.sectors))
  );

  const combinedCareers = Array.from(
    new Map(
      selectedEnvies
        .flatMap((envie) => envie.suggestedCareers)
        .map((career) => [career.label, career])
    ).values()
  );

  const combinedDiplomas = Array.from(
    new Set(selectedEnvies.flatMap((envie) => envie.diplomas))
  );

  const sectorSummary = useMemo(() => {
    if (selectedSectors.length === 0) {
      return {
        estCount: 0,
        diplomas: [] as DiplomaLevel[],
        careers: [] as Array<{ label: string; searchTerm: string }>,
      };
    }

    const sectorSet = new Set<ProfessionalSector>(selectedSectors);
    let estCount = 0;
    const diplomaSet = new Set<DiplomaLevel>();

    for (const est of INITIAL_ESTABLISHMENTS) {
      const matchingFormations = est.formations.filter((f) =>
        f.sectors.some((s) => sectorSet.has(s))
      );
      if (matchingFormations.length > 0) {
        estCount += 1;
        for (const f of matchingFormations) {
          diplomaSet.add(f.diploma);
        }
      }
    }

    const orderedDiplomas = ALL_DIPLOMAS.filter((d) => diplomaSet.has(d));

    const matchingPathways = ENVIE_PATHWAYS.filter((p) =>
      p.sectors.some((s) => sectorSet.has(s))
    );
    const careers = Array.from(
      new Map(
        matchingPathways
          .flatMap((p) => p.suggestedCareers)
          .map((c) => [c.label, c])
      ).values()
    );

    return {
      estCount,
      diplomas: orderedDiplomas,
      careers,
    };
  }, [selectedSectors]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
          Rechercher par centre d’intérêt ou secteur professionnel
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
          Tu es au collège et tu ne connais pas encore le nom exact des
          diplômes ? Choisis ton mode de recherche ci-dessous pour découvrir les
          formations et les établissements près de chez toi.
        </p>
      </div>

      {/* Deux onglets de recherche côte à côte */}
      <div
        role="tablist"
        aria-label="Mode de recherche guidée"
        className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 border border-slate-200 rounded-xl mb-8"
      >
        <button
          id="tab-envies"
          type="button"
          role="tab"
          aria-selected={explorerTab === 'envies'}
          aria-controls="panel-envies"
          onClick={() => setExplorerTab('envies')}
          className={`flex items-center justify-center gap-2 px-3 sm:px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            explorerTab === 'envies'
              ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Selon mes envies</span>
        </button>

        <button
          id="tab-sectors"
          type="button"
          role="tab"
          aria-selected={explorerTab === 'sectors'}
          aria-controls="panel-sectors"
          onClick={() => setExplorerTab('sectors')}
          className={`flex items-center justify-center gap-2 px-3 sm:px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            explorerTab === 'sectors'
              ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Selon les secteurs professionnels</span>
        </button>
      </div>

      {/* Onglet 1 : Selon mes envies */}
      {explorerTab === 'envies' && (
        <div id="panel-envies" role="tabpanel" aria-labelledby="tab-envies">
          {/* Barre de validation au-dessus de la liste des sélections */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white border border-slate-200 rounded-xl mb-6">
            <div className="text-sm text-slate-700">
              {selectedEnvies.length === 0 ? (
                <span>
                  Sélectionne une ou plusieurs envies ci-dessous, puis clique sur
                  « Afficher les résultats ».
                </span>
              ) : (
                <span>
                  <strong className="font-mono tabular-nums text-slate-900">
                    {selectedEnvies.length}
                  </strong>{' '}
                  envie{selectedEnvies.length > 1 ? 's' : ''} sélectionnée
                  {selectedEnvies.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {selectedEnvies.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEnvieIds([]);
                    setShowResults(false);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Tout désélectionner
                </button>
              )}
              <button
                type="button"
                disabled={selectedEnvies.length === 0}
                onClick={() => setShowResults(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                Afficher les résultats
              </button>
            </div>
          </div>

          {/* Panneau de restitution métiers & formations (affiché avant la liste, après clic sur "Afficher les résultats") */}
          {showResults && selectedEnvies.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-blue-700 mb-1">
                    Parcours suggéré · {combinedAllSectors.join(' / ')}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedEnvies.length === 1
                      ? selectedEnvies[0].label
                      : `${selectedEnvies.length} envies sélectionnées`}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onApplyPathway({
                      sectors: combinedPrimarySectors,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  Voir les établissements sur la carte
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Pistes & formations à explorer (cliquer pour filtrer la
                    carte)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {combinedCareers.map((career) => (
                      <button
                        key={career.label}
                        type="button"
                        onClick={() =>
                          onApplyPathway({
                            sector: 'all',
                            career: career.searchTerm,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-lg text-xs font-medium text-slate-800 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        <span>{career.label}</span>
                        <ArrowRight
                          className="w-3 h-3 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Diplômes accessibles après la 3e ou la 2de
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {combinedDiplomas.map((diploma) => (
                      <button
                        key={diploma}
                        type="button"
                        onClick={() =>
                          onApplyPathway({
                            sectors: combinedPrimarySectors,
                            diploma,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-400 rounded-lg text-xs font-semibold text-slate-800 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        <span>{diploma}</span>
                        <ArrowRight
                          className="w-3 h-3 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grille des envies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ENVIE_PATHWAYS.map((envie) => {
              const active = selectedEnvieIds.includes(envie.id);
              return (
                <button
                  key={envie.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleEnvie(envie.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50/70 border-blue-600 text-slate-900 ring-1 ring-blue-600/20'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-semibold text-sm leading-snug">
                      {envie.label}
                    </span>
                    {active ? (
                      <Check
                        className="w-4 h-4 shrink-0 mt-0.5 text-blue-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Compass
                        className="w-4 h-4 shrink-0 mt-0.5 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {envie.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Onglet 2 : Selon les secteurs professionnels */}
      {explorerTab === 'sectors' && (
        <div id="panel-sectors" role="tabpanel" aria-labelledby="tab-sectors">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Les 17 secteurs professionnels (référentiel ONISEP)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Sélectionne un ou plusieurs secteurs professionnels, puis clique sur
              « Afficher les résultats ».
            </p>
          </div>

          {/* Barre de validation au-dessus de la liste des secteurs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white border border-slate-200 rounded-xl mb-6">
            <div className="text-sm text-slate-700">
              {selectedSectors.length === 0 ? (
                <span>
                  Sélectionne un ou plusieurs secteurs ci-dessous, puis clique
                  sur « Afficher les résultats ».
                </span>
              ) : (
                <span>
                  <strong className="font-mono tabular-nums text-slate-900">
                    {selectedSectors.length}
                  </strong>{' '}
                  secteur{selectedSectors.length > 1 ? 's' : ''} sélectionné
                  {selectedSectors.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {selectedSectors.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSectors([]);
                    setShowSectorResults(false);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Tout désélectionner
                </button>
              )}
              <button
                type="button"
                disabled={selectedSectors.length === 0}
                onClick={() => setShowSectorResults(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                Afficher les résultats
              </button>
            </div>
          </div>

          {/* Panneau de restitution des secteurs (affiché avant la liste, après clic sur "Afficher les résultats") */}
          {showSectorResults && selectedSectors.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-blue-700 mb-1">
                    {sectorSummary.estCount} établissement
                    {sectorSummary.estCount > 1 ? 's' : ''} recensé
                    {sectorSummary.estCount > 1 ? 's' : ''} ·{' '}
                    {selectedSectors.join(' / ')}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedSectors.length === 1
                      ? selectedSectors[0]
                      : `${selectedSectors.length} secteurs professionnels sélectionnés`}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onApplyPathway({
                      sectors: selectedSectors,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  Voir les établissements sur la carte
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Pistes & formations à explorer (cliquer pour filtrer la
                    carte)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {sectorSummary.careers.map((career) => (
                      <button
                        key={career.label}
                        type="button"
                        onClick={() =>
                          onApplyPathway({
                            sector: 'all',
                            career: career.searchTerm,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-lg text-xs font-medium text-slate-800 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        <span>{career.label}</span>
                        <ArrowRight
                          className="w-3 h-3 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Diplômes accessibles dans {selectedSectors.length > 1 ? 'ces secteurs' : 'ce secteur'}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {sectorSummary.diplomas.map((diploma) => (
                      <button
                        key={diploma}
                        type="button"
                        onClick={() =>
                          onApplyPathway({
                            sectors: selectedSectors,
                            diploma,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-400 rounded-lg text-xs font-semibold text-slate-800 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        <span>{diploma}</span>
                        <ArrowRight
                          className="w-3 h-3 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grille des 17 secteurs professionnels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {ALL_SECTORS.map((sector) => {
              const active = selectedSectors.includes(sector);
              return (
                <button
                  key={sector}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSector(sector)}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50/70 border-blue-600 text-slate-900 ring-1 ring-blue-600/20'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <span className="leading-snug">{sector}</span>
                  {active ? (
                    <Check
                      className="w-4 h-4 text-blue-700 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Briefcase
                      className="w-4 h-4 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
