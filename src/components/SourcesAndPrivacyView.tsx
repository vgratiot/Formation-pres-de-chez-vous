import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DEPARTMENTS } from '../data/sectorsAndEnvies';
import { Establishment } from '../types/orientation';
import { SyncResult, syncWithEducationGouvApi } from '../utils/dataSync';

interface SourcesAndPrivacyViewProps {
  establishments: Establishment[];
  onUpdateEstablishments: (next: Establishment[]) => void;
}

export const SourcesAndPrivacyView: React.FC<SourcesAndPrivacyViewProps> = ({
  establishments,
  onUpdateEstablishments,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const { establishments: next, result } =
        await syncWithEducationGouvApi(establishments);
      onUpdateEstablishments(next);
      setSyncResult(result);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? `${err.message} — La base locale vérifiée reste active et complète.`
          : 'Impossible de joindre data.education.gouv.fr pour le moment.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(establishments, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `etablissements-orientation-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportMessage('Format invalide : un tableau JSON est attendu.');
          return;
        }
        const valid = parsed.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.lat === 'number' &&
            typeof item.lng === 'number'
        );
        if (valid.length === 0) {
          setImportMessage('Aucun établissement valide détecté dans le fichier.');
          return;
        }
        onUpdateEstablishments(valid);
        setImportMessage(
          `Base mise à jour avec succès : ${valid.length} établissements chargés.`
        );
      } catch {
        setImportMessage('Erreur de lecture du fichier JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Sources institutionnelles, mise à jour & confidentialité
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Fiabilité des données d’orientation et protection des données des
          élèves (RGPD).
        </p>
      </div>

      {/* Couverture actuelle */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">
            Couverture géographique et sources officielles
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          {DEPARTMENTS.map((dept) => {
            const count = establishments.filter(
              (e) => e.department === dept.code
            ).length;
            return (
              <div
                key={dept.code}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50"
              >
                <div className="text-xs font-mono font-semibold text-blue-700">
                  {dept.code} · {dept.name}
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {count}
                </div>
                <div className="text-[11px] text-slate-500">{dept.academie}</div>
              </div>
            );
          })}
        </div>

        <div className="text-xs sm:text-sm text-slate-700 space-y-2">
          <p className="font-semibold text-slate-900">
            Base intégrée ({establishments.length} établissements ·{' '}
            {establishments.reduce((acc, e) => acc + e.formations.length, 0)}{' '}
            formations) — Sources institutionnelles croisées :
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-600">
            <li>
              <strong>ONISEP (Structures & Actions de formation)</strong> :
              fiches établissements, 17 secteurs professionnels, langues,
              sections particulières et fiches formations officielles.
            </li>
            <li>
              <strong>Ministère de l’Éducation nationale (data.education.gouv.fr)</strong>{' '}
              : annuaire officiel, codes UAI, géolocalisation, statuts et
              hébergement.
            </li>
            <li>
              <strong>Ministère de l’Agriculture</strong> : lycées agricoles,
              MFR et formations spécialisées (CAPa, Bac Pro, STAV).
            </li>
            <li>
              <strong>Rectorats (Amiens, Reims, Créteil) & Réseaux CFA / CMA</strong>{' '}
              : recensement des CFA, écoles de production, EREA et micro-lycées.
            </li>
          </ul>
        </div>
      </div>

      {/* Dispositif de maintenance et d'actualisation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Actualisation annuelle et évolutivité de la base
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          Les établissements et formations peuvent être synchronisés en direct
          avec l’annuaire officiel du Ministère de l’Éducation nationale ou mis
          à jour par import de base JSON (y compris pour étendre l’outil à
          d’autres départements).
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {syncing
              ? 'Synchronisation en cours...'
              : 'Actualiser via data.education.gouv.fr'}
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exporter la base (JSON)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Importer une mise à jour (JSON)
          </button>
        </div>

        {syncResult && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              Synchronisation effectuée le {syncResult.timestamp} ({syncResult.sourceLabel}) :{' '}
              <strong>{syncResult.updatedCount}</strong> fiche(s) mise(s) à jour et{' '}
              <strong>{syncResult.addedCount}</strong> établissement(s) ajouté(s).
            </div>
          </div>
        )}

        {syncError && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {syncError}
          </div>
        )}

        {importMessage && (
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
            {importMessage}
          </div>
        )}
      </div>

      {/* Protection des données & RGPD mineurs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">
            Protection des données & RGPD (Public mineur)
          </h2>
        </div>
        <ul className="text-xs sm:text-sm text-slate-600 space-y-2 list-disc pl-5">
          <li>
            <strong>Navigation 100 % anonyme :</strong> aucune création de compte,
            aucun nom, prénom ou adresse électronique n’est demandé pour rechercher
            un établissement.
          </li>
          <li>
            <strong>Stockage strictement local :</strong> ta sélection personnelle
            d’établissements (« Ma sélection ») est enregistrée uniquement dans
            ton navigateur (localStorage) et n’est transmise à aucun serveur.
          </li>
          <li>
            <strong>Aucun traceur publicitaire :</strong> l’application respecte
            les exigences du RGPD pour les services numériques destinés aux
            élèves et les recommandations d’accessibilité RGAA.
          </li>
        </ul>
      </div>
    </section>
  );
};
