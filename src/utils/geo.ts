import { COMMUNE_COORDS } from '../data/sectorsAndEnvies';
import { CommuneCoord, Establishment } from '../types/orientation';

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function resolveLocalCommune(
  query: string,
  establishments: Establishment[]
): { lat: number; lng: number; label: string } | null {
  const clean = normalizeText(query);
  if (!clean) return null;

  const exactCommune = COMMUNE_COORDS.find(
    (c: CommuneCoord) =>
      normalizeText(c.name) === clean ||
      c.postalCode === clean ||
      normalizeText(`${c.name} ${c.postalCode}`) === clean ||
      normalizeText(`${c.postalCode} ${c.name}`) === clean
  );
  if (exactCommune) {
    return {
      lat: exactCommune.lat,
      lng: exactCommune.lng,
      label: `${exactCommune.name} (${exactCommune.postalCode})`,
    };
  }

  const partialCommune = COMMUNE_COORDS.find(
    (c: CommuneCoord) =>
      normalizeText(c.name).includes(clean) || c.postalCode.startsWith(clean)
  );
  if (partialCommune) {
    return {
      lat: partialCommune.lat,
      lng: partialCommune.lng,
      label: `${partialCommune.name} (${partialCommune.postalCode})`,
    };
  }

  const estMatch = establishments.find(
    (e) =>
      normalizeText(e.commune).includes(clean) || e.postalCode.startsWith(clean)
  );
  if (estMatch) {
    return {
      lat: estMatch.lat,
      lng: estMatch.lng,
      label: `${estMatch.commune} (${estMatch.postalCode})`,
    };
  }

  return null;
}

export async function lookupCommuneOnline(
  query: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;

  try {
    const isPostal = /^\d{5}$/.test(trimmed);
    const param = isPostal
      ? `codePostal=${encodeURIComponent(trimmed)}`
      : `nom=${encodeURIComponent(trimmed)}`;
    const url = `https://geo.api.gouv.fr/communes?${param}&fields=nom,codesPostaux,centre,codeDepartement&limit=5`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const preferred =
      data.find((d) => ['02', '51', '60', '77', '80'].includes(d.codeDepartement)) ||
      data[0];

    if (preferred?.centre?.coordinates?.length === 2) {
      const [lng, lat] = preferred.centre.coordinates;
      const cp = preferred.codesPostaux?.[0] || preferred.codeDepartement || '';
      return {
        lat,
        lng,
        label: `${preferred.nom}${cp ? ` (${cp})` : ''}`,
      };
    }
    return null;
  } catch {
    return null;
  }
}
