import React, { useState } from 'react';
import {
  Columns3,
  Download,
  ExternalLink,
  Map as MapIcon,
  Trash2,
} from 'lucide-react';
import { DEPARTMENTS } from '../data/sectorsAndEnvies';
import { Establishment } from '../types/orientation';
import { exportSelectionToPdf } from '../utils/pdfExport';

interface MySelectionViewProps {
  selectedEstablishments: Establishment[];
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onOpenEstablishment: (est: Establishment) => void;
  onViewSelectionOnMap: () => void;
  homeLabel: string | null;
}

export const MySelectionView: React.FC<MySelectionViewProps> = ({
  selectedEstablishments,
  onRemove,
  onClearAll,
  onOpenEstablishment,
  onViewSelectionOnMap,
  homeLabel,
}) => {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedList = selectedEstablishments.filter((e) =>
    compareIds.includes(e.id)
  );

  if (selectedEstablishments.length === 0) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Ma sélection d’établissements est vide
        </h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto mb-6">
          Clique sur « Ajouter à ma sélection » sur la fiche d’un lycée ou d’un
          CFA pour préparer ta liste, comparer les formations et exporter le
          récapitulatif en PDF pour ta famille ou ton professeur principal.
        </p>
        <button
          type="button"
          onClick={onViewSelectionOnMap}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          Retourner à la carte interactive
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* En-tête et actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ma sélection d’établissements (
            <span className="font-mono tabular-nums">
              {selectedEstablishments.length}
            </span>
            )
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare les établissements retenus, visualise-les sur la carte ou
            exporte ta liste au format PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={onViewSelectionOnMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="w-4 h-4 text-blue-700" aria-hidden="true" />
            Voir sur la carte
          </button>

          <button
            type="button"
            onClick={() =>
              exportSelectionToPdf(selectedEstablishments, homeLabel)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exporter en PDF
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Tout vider
          </button>
        </div>
      </div>

      {/* Tableau récapitulatif */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                <th className="py-3 px-4 no-print">Comparer</th>
                <th className="py-3 px-4">Établissement</th>
                <th className="py-3 px-4">Commune / Dépt.</th>
                <th className="py-3 px-4">Formations & Diplômes</th>
                <th className="py-3 px-4">Modalité</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4">Internat</th>
                <th className="py-3 px-4 no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {selectedEstablishments.map((est) => {
                const deptName =
                  DEPARTMENTS.find((d) => d.code === est.department)?.name || '';
                const modalities = est.modalities.join(' / ');
                const externalUrl = est.website || est.onisepUrl;
                const isCompared = compareIds.includes(est.id);

                return (
                  <tr key={est.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 no-print">
                      <input
                        type="checkbox"
                        checked={isCompared}
                        onChange={() => toggleCompare(est.id)}
                        aria-label={`Comparer ${est.name}`}
                        className="w-4 h-4 rounded border-slate-300 text-blue-700 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenEstablishment(est)}
                        className="font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                      >
                        {est.name}
                      </button>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {est.subType}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {est.commune}
                      <span className="text-slate-500 font-mono text-xs block">
                        {est.department} · {deptName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      {est.formations.length > 0 ? (
                        <ul className="space-y-1 text-xs text-slate-700">
                          {est.formations.map((f) => (
                            <li key={f.id}>
                              <span className="font-medium text-slate-900">
                                {f.diploma}
                              </span>{' '}
                              — {f.title}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Offre à consulter sur la fiche
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {modalities}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {est.status}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {est.internat}
                    </td>
                    <td className="py-3.5 px-4 no-print">
                      <div className="flex items-center gap-2">
                        {externalUrl && (
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Site officiel ou fiche ONISEP de ${est.name}`}
                            className="p-1.5 text-slate-600 hover:text-blue-700 rounded hover:bg-slate-100"
                          >
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemove(est.id)}
                          aria-label={`Retirer ${est.name} de ma sélection`}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparateur côte-à-côte */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Columns3 className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">
            Comparateur côte-à-côte
          </h2>
          <span className="text-xs text-slate-500">
            (Coche 2 à 4 établissements dans le tableau ci-dessus pour les
            comparer)
          </span>
        </div>

        {comparedList.length >= 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {comparedList.map((est) => (
              <div
                key={est.id}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
              >
                <div>
                  <div className="text-slate-500 font-medium mb-0.5">
                    {est.subType} · {est.status}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {est.name}
                  </h3>
                  <div className="text-slate-600">
                    {est.commune} ({est.department})
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div>
                    <span className="font-semibold text-slate-800">
                      Internat :{' '}
                    </span>
                    {est.internat}
                    {est.internatDetails ? ` (${est.internatDetails})` : ''}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">
                      Restauration :{' '}
                    </span>
                    {est.restauration}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">
                      Transports :{' '}
                    </span>
                    {est.transport}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">
                      Langues :{' '}
                    </span>
                    {est.languages.join(', ')}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">
                      Options / Sports :{' '}
                    </span>
                    {[...est.specialSections, ...est.sportSections].join(', ') ||
                      'Parcours général'}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800 mb-1">
                    Diplômes & Voies :
                  </div>
                  <ul className="space-y-1 text-slate-600">
                    {est.formations.map((f) => (
                      <li key={f.id}>
                        • {f.diploma} : {f.title} ({f.modalities.join(' / ')})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600">
            Sélectionne au moins 2 établissements dans la colonne « Comparer »
            pour afficher le tableau comparatif détaillé.
          </div>
        )}
      </div>
    </section>
  );
};
