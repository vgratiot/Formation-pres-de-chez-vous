import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  BedDouble,
  Bookmark,
  BookmarkCheck,
  Bus,
  ExternalLink,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Printer,
  Utensils,
  X,
} from 'lucide-react';
import { DEPARTMENTS } from '../data/sectorsAndEnvies';
import { Establishment, SearchFilters } from '../types/orientation';
import { getMatchingFormationsForDrawer } from '../utils/formationFilter';

interface EstablishmentDetailDrawerProps {
  establishment: Establishment;
  selectedFormationIds?: string[] | null;
  onToggleSelect: (id: string, formationIds: string[] | null) => void;
  onClose: () => void;
  distanceKm: number | null;
  activeFilters?: SearchFilters;
}

export const EstablishmentDetailDrawer: React.FC<
  EstablishmentDetailDrawerProps
> = ({
  establishment,
  selectedFormationIds,
  onToggleSelect,
  onClose,
  distanceKm,
  activeFilters,
}) => {
  const [showAllFormations, setShowAllFormations] = useState(false);

  useEffect(() => {
    setShowAllFormations(false);
  }, [establishment.id, activeFilters]);

  const dept = DEPARTMENTS.find((d) => d.code === establishment.department);
  const filteredFormations = getMatchingFormationsForDrawer(
    establishment,
    activeFilters
  );
  const isFilteredList =
    !showAllFormations &&
    filteredFormations.length < establishment.formations.length;
  const displayedFormations = showAllFormations
    ? establishment.formations
    : filteredFormations;

  const targetFormationIds: string[] | null = isFilteredList
    ? filteredFormations.map((f) => f.id)
    : null;

  const isEstablishmentInSelection = selectedFormationIds !== undefined;
  const missingTargetFormationIds =
    targetFormationIds !== null && Array.isArray(selectedFormationIds)
      ? targetFormationIds.filter((fid) => !selectedFormationIds.includes(fid))
      : [];
  const hasNewFilteredFormationsToAdd =
    Array.isArray(selectedFormationIds) &&
    targetFormationIds !== null &&
    missingTargetFormationIds.length > 0;
  const showAsSelected =
    isEstablishmentInSelection && !hasNewFilteredFormationsToAdd;

  const allModalities =
    displayedFormations.length > 0
      ? Array.from(new Set(displayedFormations.flatMap((f) => f.modalities))).join(
          ' · '
        )
      : establishment.modalities.join(' · ');
  const primaryExternalUrl = establishment.website || establishment.onisepUrl || '';
  const hasPhone =
    establishment.phone && establishment.phone !== 'Non communiqué';

  return (
    <div
      className="fixed inset-y-0 right-0 z-[1000] w-full max-w-xl bg-white border-l border-slate-200 shadow-2xl flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-est-title"
    >
      {/* En-tête de fiche */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-white">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500 mb-1">
            {establishment.subType} · {establishment.statusDetail || establishment.status} · UAI{' '}
            <span className="font-mono">{establishment.uai}</span>
          </div>
          <h2
            id="drawer-est-title"
            className="text-xl font-bold text-slate-900 leading-snug"
          >
            {establishment.name}
          </h2>
          <p className="text-sm text-slate-600 mt-1 flex items-start gap-1.5">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {establishment.address}
              {establishment.postalCode ? `, ${establishment.postalCode}` : ''}{' '}
              {establishment.commune} ({establishment.department} ·{' '}
              {dept?.name})
            </span>
          </p>
          {establishment.isApproxCoords && (
            <p className="text-xs text-amber-700 mt-1">
              Localisation approximative sur la carte (coordonnées GPS à confirmer).
            </p>
          )}
          {distanceKm !== null && (
            <p className="text-xs font-mono tabular-nums font-medium text-blue-700 mt-1">
              À {distanceKm} km à vol d’oiseau de votre commune
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche de l'établissement"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Barre d'actions principales */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onToggleSelect(establishment.id, targetFormationIds)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            showAsSelected
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
              : 'bg-blue-700 hover:bg-blue-800 text-white'
          }`}
        >
          {showAsSelected ? (
            <>
              <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
              {Array.isArray(selectedFormationIds)
                ? `Dans ma sélection (${selectedFormationIds.length} formation${selectedFormationIds.length > 1 ? 's' : ''})`
                : 'Dans ma sélection'}
            </>
          ) : hasNewFilteredFormationsToAdd ? (
            <>
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              {`Ajouter à ma sélection (+${missingTargetFormationIds.length} formation${missingTargetFormationIds.length > 1 ? 's' : ''})`}
            </>
          ) : (
            <>
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              {isFilteredList
                ? `Ajouter à ma sélection (${filteredFormations.length} formation${filteredFormations.length > 1 ? 's' : ''})`
                : 'Ajouter à ma sélection'}
            </>
          )}
        </button>

        {primaryExternalUrl && (
          <a
            href={primaryExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-slate-600" aria-hidden="true" />
            {establishment.website
              ? 'Voir le site de l’établissement'
              : 'Voir la fiche ONISEP'}
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </a>
        )}

        {establishment.website && establishment.onisepUrl && (
          <a
            href={establishment.onisepUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg transition-colors whitespace-nowrap"
          >
            Fiche ONISEP
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer no-print"
        >
          <Printer className="w-4 h-4 text-slate-500" aria-hidden="true" />
          Imprimer
        </button>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Coordonnées & Accès */}
        <section>
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Coordonnées et accueil
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1.5">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                Téléphone
              </div>
              {hasPhone ? (
                <a
                  href={`tel:${establishment.phone.replace(/\s+/g, '')}`}
                  className="text-blue-700 hover:underline font-mono tabular-nums block"
                >
                  {establishment.phone}
                </a>
              ) : (
                <span className="text-slate-500 block">Non communiqué</span>
              )}
              {establishment.email && (
                <div className="pt-1 flex items-center gap-1.5 text-slate-600 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${establishment.email}`}
                    className="hover:underline truncate"
                  >
                    {establishment.email}
                  </a>
                </div>
              )}
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1.5">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <BedDouble className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                Internat : {establishment.internat}
              </div>
              <p className="text-slate-600">
                {establishment.internatDetails
                  ? establishment.internatDetails
                  : establishment.internat === 'Non'
                    ? 'Pas d’internat signalé dans cet établissement'
                    : establishment.internat === 'Oui'
                      ? 'Internat présent (modalités d’accueil à vérifier auprès de l’établissement)'
                      : 'Information à vérifier auprès de l’établissement'}
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                Restauration scolaire
              </div>
              <p className="text-slate-600">{establishment.restauration}</p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Accessibility className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                Accessibilité handicap
              </div>
              <p className="text-slate-600">{establishment.accessibility}</p>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 flex items-start gap-2">
            <Bus className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold text-slate-800">Transports : </span>
              {establishment.transport}
            </div>
          </div>
        </section>

        {/* Formations proposées */}
        <section className="pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-blue-700" aria-hidden="true" />
              {isFilteredList
                ? `Formations correspondant aux filtres (${displayedFormations.length} sur ${establishment.formations.length})`
                : `Formations proposées (${displayedFormations.length})`}
            </h3>
            <div className="flex items-center gap-2.5">
              {isFilteredList && (
                <button
                  type="button"
                  onClick={() => setShowAllFormations(true)}
                  className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  Voir toutes ({establishment.formations.length})
                </button>
              )}
              {showAllFormations &&
                filteredFormations.length < establishment.formations.length && (
                  <button
                    type="button"
                    onClick={() => setShowAllFormations(false)}
                    className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    Filtrer ({filteredFormations.length})
                  </button>
                )}
              <span className="text-xs text-slate-500">{allModalities}</span>
            </div>
          </div>

          {displayedFormations.length === 0 ? (
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 space-y-1.5">
              <p className="font-medium text-slate-900">
                {establishment.formations.length > 0
                  ? 'Aucune formation détaillée ne correspond directement aux filtres sélectionnés dans cette fiche.'
                  : establishment.filterGroup === 'CFA'
                    ? 'Centre de formation d’apprentis (apprentissage).'
                    : 'Établissement recensé sans détail de formations dans cet export ONISEP.'}
              </p>
              <p className="text-slate-600">
                Consulte directement{' '}
                {primaryExternalUrl ? (
                  <a
                    href={primaryExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 font-semibold hover:underline"
                  >
                    la fiche officielle de l’établissement
                  </a>
                ) : (
                  'l’établissement'
                )}{' '}
                pour découvrir l’ensemble des diplômes et spécialités proposés.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedFormations.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-lg border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-700">
                      {f.diploma} · {f.qualificationLevel} · {f.duration}
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {f.modalities.join(' / ')}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                    {f.title}
                  </h4>

                  {f.specialitePrecision && (
                    <div className="text-xs text-slate-700">
                      <span className="font-medium text-slate-800">
                        Précision / option :{' '}
                      </span>
                      {f.specialitePrecision}
                    </div>
                  )}

                  <div className="text-xs text-slate-600">
                    <span className="font-medium text-slate-800">Secteur : </span>
                    {f.sectors.join(' · ')}
                  </div>

                  {f.subSectors.length > 0 && (
                    <div className="text-xs text-slate-600">
                      <span className="font-medium text-slate-800">
                        Domaines / métiers associés :{' '}
                      </span>
                      {f.subSectors.join(', ')}
                    </div>
                  )}

                  {f.voieScolaireNote && (
                    <div className="text-xs text-slate-600">
                      <span className="font-medium text-slate-800">
                        Voie scolaire :{' '}
                      </span>
                      {f.voieScolaireNote}
                    </div>
                  )}

                  {f.apprentissageNote && (
                    <div className="text-xs text-slate-600">
                      <span className="font-medium text-slate-800">
                        Apprentissage :{' '}
                      </span>
                      {f.apprentissageNote}
                    </div>
                  )}

                  {f.onisepUrl && (
                    <div className="pt-1">
                      <a
                        href={f.onisepUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                      >
                        Fiche formation détaillée (ONISEP)
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Enseignements et dispositifs particuliers */}
        <section className="pt-4 border-t border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Langues, options et dispositifs particuliers
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="flex flex-col sm:flex-row sm:gap-2">
              <dt className="font-semibold text-slate-700 sm:w-44 shrink-0">
                Langues vivantes :
              </dt>
              <dd className="text-slate-600">
                {establishment.languages.length > 0
                  ? establishment.languages.join(' · ')
                  : 'Non renseigné dans la base'}
              </dd>
            </div>

            <div className="flex flex-col sm:flex-row sm:gap-2">
              <dt className="font-semibold text-slate-700 sm:w-44 shrink-0">
                Sections & dispositifs :
              </dt>
              <dd className="text-slate-600">
                {establishment.specialSections.length > 0
                  ? establishment.specialSections.join(' · ')
                  : 'Aucun dispositif spécifique signalé'}
              </dd>
            </div>

            <div className="flex flex-col sm:flex-row sm:gap-2">
              <dt className="font-semibold text-slate-700 sm:w-44 shrink-0">
                Section sportive :
              </dt>
              <dd className="text-slate-600">
                {establishment.sportSections.length > 0
                  ? 'Section sportive présente (discipline à confirmer auprès de l’établissement)'
                  : 'Non signalée'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Source & Fiabilité */}
        <section className="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div>
            <span className="font-medium text-slate-700">Source : </span>
            {establishment.source}
            {establishment.academie ? ` · Académie de ${establishment.academie}` : ''}
          </div>
          {establishment.ministere && (
            <div>
              <span className="font-medium text-slate-700">Tutelle : </span>
              {establishment.ministere}
            </div>
          )}
          <div>
            <span className="font-medium text-slate-700">
              Dernière collecte :{' '}
            </span>
            <span className="font-mono">{establishment.lastVerified}</span> ·{' '}
            {establishment.reliability}
          </div>
        </section>
      </div>
    </div>
  );
};
