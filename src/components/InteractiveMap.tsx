import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import type { GeoJsonObject } from 'geojson';
import departmentsGeoJson from '../data/departmentsGeoJson.json';
import { DEPARTMENTS } from '../data/sectorsAndEnvies';
import { DepartmentCode, Establishment, EstablishmentCategory } from '../types/orientation';

interface InteractiveMapProps {
  establishments: Establishment[];
  selectedId: string | null;
  onSelectEstablishment: (est: Establishment) => void;
  selectedDepartment: DepartmentCode | 'all';
  homeCoords: { lat: number; lng: number; label: string } | null;
  radiusKm: number | null;
  selectedSelectionIds: string[];
  showSelectionOnlyOnMap: boolean;
  hasActiveSearch: boolean;
  resetViewKey?: number;
}

const CATEGORY_COLORS: Record<EstablishmentCategory, { hex: string; label: string }> = {
  lycee_gt: { hex: '#2563EB', label: 'Lycée général et technologique' },
  lycee_pro: { hex: '#D97706', label: 'Lycée professionnel / EREA' },
  cfa: { hex: '#059669', label: 'CFA (Apprentissage)' },
  mixte: { hex: '#7C3AED', label: 'Établissement polyvalent / agricole / MFR' },
};

const DEPARTMENT_LABEL_COORDS: Record<DepartmentCode, [number, number]> = {
  '80': [49.97, 2.28],
  '02': [49.55, 3.55],
  '60': [49.41, 2.42],
  '51': [48.95, 4.18],
  '77': [48.62, 2.95],
};

function computeAcademieAmiensOuterRing(): L.LatLngTuple[] {
  const amiensFeatures = (
    departmentsGeoJson as {
      features: Array<{
        properties?: { code?: string };
        geometry: {
          type: string;
          coordinates: number[][][] | number[][][][];
        };
      }>;
    }
  ).features.filter((f) => ['02', '60', '80'].includes(f.properties?.code ?? ''));

  const edgeKey = (a: number[], b: number[]) =>
    `${a[0]},${a[1]}->${b[0]},${b[1]}`;
  const revKey = (a: number[], b: number[]) =>
    `${b[0]},${b[1]}->${a[0]},${a[1]}`;

  const edgeMap = new Map<string, [number[], number[]]>();
  const collectRing = (ring: number[][]) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i];
      const b = ring[i + 1];
      const rk = revKey(a, b);
      if (edgeMap.has(rk)) {
        edgeMap.delete(rk);
      } else {
        edgeMap.set(edgeKey(a, b), [a, b]);
      }
    }
  };

  for (const feature of amiensFeatures) {
    if (feature.geometry.type === 'Polygon') {
      (feature.geometry.coordinates as number[][][]).forEach(collectRing);
    } else if (feature.geometry.type === 'MultiPolygon') {
      (feature.geometry.coordinates as number[][][][]).forEach((poly) =>
        poly.forEach(collectRing)
      );
    }
  }

  const byStart = new Map<string, Array<[number[], number[], string]>>();
  for (const [k, [a, b]] of edgeMap.entries()) {
    const sk = `${a[0]},${a[1]}`;
    const list = byStart.get(sk);
    if (list) {
      list.push([a, b, k]);
    } else {
      byStart.set(sk, [[a, b, k]]);
    }
  }

  const used = new Set<string>();
  let mainLoop: number[][] = [];

  for (const [k, [a, b]] of edgeMap.entries()) {
    if (used.has(k)) continue;
    const ring: number[][] = [a];
    let curr = b;
    used.add(k);

    while (true) {
      ring.push(curr);
      if (curr[0] === a[0] && curr[1] === a[1]) break;
      const sk = `${curr[0]},${curr[1]}`;
      const nexts = (byStart.get(sk) || []).filter((e) => !used.has(e[2]));
      if (nexts.length === 0) break;
      used.add(nexts[0][2]);
      curr = nexts[0][1];
    }

    if (ring.length > mainLoop.length) {
      mainLoop = ring;
    }
  }

  return mainLoop.map(([lng, lat]) => [lat, lng] as L.LatLngTuple);
}

const ACADEMIE_AMIENS_OUTER_RING = computeAcademieAmiensOuterRing();

function isSectionEnseignementProfessionnel(est: Establishment): boolean {
  const normalizedName = est.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const normalizedSubType = est.subType
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    normalizedSubType === 'section professionnelle / lycee' ||
    /section d['’]enseignement professionnel/.test(normalizedName)
  );
}

function createMarkerIcon(est: Establishment, isSelected: boolean, isInList: boolean): L.DivIcon {
  const color = CATEGORY_COLORS[est.category].hex;
  const isPrivate = est.status === 'Privé';
  const size = isSelected ? 32 : 22;
  const ring = isSelected
    ? 'box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.32);'
    : 'box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);';

  const innerSvg = isPrivate
    ? `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#ffffff;border:3px solid ${color};display:flex;align-items:center;justify-content:center;${ring}transition:transform 0.15s ease;">
         <div style="width:${Math.round(size * 0.36)}px;height:${Math.round(size * 0.36)}px;border-radius:50%;background:${color};"></div>
       </div>`
    : `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;${ring}transition:transform 0.15s ease;">
         ${
           isInList
             ? '<span style="color:#ffffff;font-size:10px;font-weight:700;line-height:1;">★</span>'
             : '<div style="width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.85);"></div>'
         }
       </div>`;

  return L.divIcon({
    className: 'custom-marker-wrapper',
    html: innerSvg,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createPopupElement(est: Establishment, onOpen: () => void): HTMLElement {
  const popupEl = document.createElement('div');
  popupEl.className = 'p-3.5 text-slate-900';

  const meta = document.createElement('div');
  meta.className = 'text-xs font-medium text-slate-500 mb-1';
  meta.textContent = `${est.subType} · ${est.statusDetail || est.status}`;
  popupEl.appendChild(meta);

  const title = document.createElement('div');
  title.className = 'font-semibold text-sm text-slate-900 leading-snug mb-1';
  title.textContent = est.name;
  popupEl.appendChild(title);

  const loc = document.createElement('div');
  loc.className = 'text-xs text-slate-600 mb-2';
  loc.textContent = `${est.postalCode ? `${est.postalCode} ` : ''}${est.commune} (${est.department})`;
  popupEl.appendChild(loc);

  const mods = est.modalities.join(' · ');
  const info = document.createElement('div');
  info.className = 'text-xs text-slate-600 mb-3';
  info.textContent = `Internat : ${est.internat} · ${mods} · ${est.formations.length} formation${est.formations.length > 1 ? 's' : ''}`;
  popupEl.appendChild(info);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className =
    'w-full py-1.5 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer';
  btn.textContent = 'Voir la fiche complète';
  btn.addEventListener('click', onOpen);
  popupEl.appendChild(btn);

  return popupEl;
}

function createTooltipElement(est: Establishment): HTMLElement {
  const el = document.createElement('div');
  el.className = 'text-slate-900';

  const nameEl = document.createElement('div');
  nameEl.className = 'text-xs font-semibold text-slate-900 leading-snug';
  nameEl.textContent = est.name;
  el.appendChild(nameEl);

  const statusEl = document.createElement('div');
  statusEl.className = 'text-[11px] text-slate-600 mt-0.5';
  statusEl.textContent = `Statut : ${est.statusDetail || est.status} · ${est.subType}`;
  el.appendChild(statusEl);

  return el;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  establishments,
  selectedId,
  onSelectEstablishment,
  selectedDepartment,
  homeCoords,
  radiusKm,
  selectedSelectionIds,
  showSelectionOnlyOnMap,
  hasActiveSearch,
  resetViewKey = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const deptLayerRef = useRef<L.GeoJSON | null>(null);
  const academieBorderRef = useRef<L.Polyline | null>(null);
  const deptLabelsLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const homeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, { marker: L.Marker; est: Establishment }>>(
    new Map()
  );
  const prevSelectedIdRef = useRef<string | null>(null);
  const isInitialMountViewRef = useRef(true);
  const selectedIdsRef = useRef(selectedSelectionIds);
  selectedIdsRef.current = selectedSelectionIds;
  const onSelectRef = useRef(onSelectEstablishment);
  onSelectRef.current = onSelectEstablishment;

  const mapEstablishments = useMemo(
    () =>
      establishments.filter(
        (est) => !isSectionEnseignementProfessionnel(est)
      ),
    [establishments]
  );

  // Initialize Leaflet map + 5 department polygons once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [49.28, 3.12],
      zoom: 8,
      minZoom: 6,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributeurs',
      maxZoom: 18,
      minZoom: 6,
    }).addTo(map);

    const deptLayer = L.geoJSON(departmentsGeoJson as unknown as GeoJsonObject, {
      style: {
        color: '#1D4ED8',
        weight: 2,
        opacity: 0.8,
        fillColor: '#3B82F6',
        fillOpacity: 0.08,
      },
      interactive: false,
    }).addTo(map);

    const academieBorder =
      ACADEMIE_AMIENS_OUTER_RING.length > 0
        ? L.polyline(ACADEMIE_AMIENS_OUTER_RING, {
            color: '#DC2626',
            weight: 3,
            opacity: 0.9,
            interactive: false,
          }).addTo(map)
        : null;

    const deptLabelsLayer = L.layerGroup().addTo(map);
    DEPARTMENTS.forEach((dept) => {
      const coords = DEPARTMENT_LABEL_COORDS[dept.code];
      const labelIcon = L.divIcon({
        className: 'custom-dept-label',
        html: `<div style="pointer-events:none;white-space:nowrap;font-size:11px;font-weight:700;color:#1E3A8A;background:rgba(255,255,255,0.88);border:1px solid rgba(37,99,235,0.3);border-radius:6px;padding:2px 6px;box-shadow:0 1px 2px rgba(15,23,42,0.08);transform:translate(-50%,-50%);">${dept.code} · ${dept.name}</div>`,
        iconSize: [0, 0],
      });
      L.marker(coords, { icon: labelIcon, interactive: false, zIndexOffset: -500 }).addTo(
        deptLabelsLayer
      );
    });

    const fitAllDepartments = () => {
      const bounds = deptLayer.getBounds();
      if (bounds.isValid() && el.clientWidth > 0 && el.clientHeight > 0) {
        map.invalidateSize(false);
        map.fitBounds(bounds, { padding: [24, 24], animate: false });
      }
    };

    fitAllDepartments();

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize(false);
      if (isInitialMountViewRef.current) {
        const bounds = deptLayer.getBounds();
        if (bounds.isValid() && el.clientWidth > 0 && el.clientHeight > 0) {
          map.fitBounds(bounds, { padding: [24, 24], animate: false });
        }
      }
    });
    resizeObserver.observe(el);

    deptLayerRef.current = deptLayer;
    academieBorderRef.current = academieBorder;
    deptLabelsLayerRef.current = deptLabelsLayer;
    markersLayerRef.current = L.layerGroup().addTo(map);
    homeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      deptLayerRef.current = null;
      academieBorderRef.current = null;
      deptLabelsLayerRef.current = null;
      markerMapRef.current.clear();
    };
  }, []);

  // Style department boundaries and automatically zoom to search results / selected territory
  useEffect(() => {
    const map = mapRef.current;
    const deptLayer = deptLayerRef.current;
    if (!map || !deptLayer) return;

    let selectedDeptBounds: L.LatLngBounds | null = null;
    deptLayer.eachLayer((layer) => {
      const geoLayer = layer as L.Polygon & {
        feature?: { properties?: { code?: string } };
      };
      const code = geoLayer.feature?.properties?.code;
      const isAll = selectedDepartment === 'all';
      const isSelectedDept = !isAll && code === selectedDepartment;

      geoLayer.setStyle({
        color: isAll || isSelectedDept ? '#1D4ED8' : '#64748B',
        weight: isSelectedDept ? 2.5 : isAll ? 2 : 1.25,
        opacity: isAll ? 0.8 : isSelectedDept ? 0.9 : 0.4,
        fillColor: isSelectedDept ? '#2563EB' : '#3B82F6',
        fillOpacity: isSelectedDept ? 0.12 : isAll ? 0.08 : 0.02,
      });

      if (isSelectedDept) {
        selectedDeptBounds = geoLayer.getBounds();
      }
    });

    academieBorderRef.current?.bringToFront();

    if (
      isInitialMountViewRef.current &&
      !hasActiveSearch &&
      !showSelectionOnlyOnMap &&
      selectedDepartment === 'all' &&
      !homeCoords
    ) {
      return;
    }
    isInitialMountViewRef.current = false;

    const visibleList = showSelectionOnlyOnMap
      ? mapEstablishments.filter((e) => selectedIdsRef.current.includes(e.id))
      : mapEstablishments;

    if (hasActiveSearch || showSelectionOnlyOnMap) {
      if (visibleList.length === 1) {
        map.flyTo([visibleList[0].lat, visibleList[0].lng], 13, { duration: 0.6 });
        return;
      }
      if (visibleList.length > 1) {
        const resultsBounds = L.latLngBounds(
          visibleList.map((e) => [e.lat, e.lng] as [number, number])
        );
        if (homeCoords) {
          resultsBounds.extend([homeCoords.lat, homeCoords.lng]);
        }
        if (resultsBounds.isValid()) {
          map.flyToBounds(resultsBounds, {
            padding: [44, 44],
            maxZoom: 13,
            duration: 0.6,
          });
          return;
        }
      }
    }

    if (homeCoords && radiusKm) {
      const zoomLevel = radiusKm <= 15 ? 11 : radiusKm <= 35 ? 10 : 9;
      map.flyTo([homeCoords.lat, homeCoords.lng], zoomLevel, { duration: 0.6 });
      return;
    }

    if (selectedDepartment !== 'all' && selectedDeptBounds) {
      map.flyToBounds(selectedDeptBounds, { padding: [28, 28], duration: 0.6 });
    } else if (!homeCoords) {
      const allBounds = deptLayer.getBounds();
      if (allBounds.isValid()) {
        map.flyToBounds(allBounds, { padding: [24, 24], duration: 0.6 });
      }
    }
  }, [
    mapEstablishments,
    selectedDepartment,
    homeCoords,
    radiusKm,
    showSelectionOnlyOnMap,
    hasActiveSearch,
  ]);

  // Explicitly return to the 5-department general presentation map when requested
  useEffect(() => {
    if (!resetViewKey) return;
    const map = mapRef.current;
    const deptLayer = deptLayerRef.current;
    if (!map || !deptLayer) return;

    map.closePopup();
    map.invalidateSize(false);
    const allBounds = deptLayer.getBounds();
    if (allBounds.isValid()) {
      map.flyToBounds(allBounds, { padding: [24, 24], duration: 0.6 });
    }
  }, [resetViewKey]);

  // Render home marker & radius circle
  useEffect(() => {
    const homeLayer = homeLayerRef.current;
    if (!homeLayer) return;
    homeLayer.clearLayers();

    if (homeCoords) {
      const homeIcon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: `<div style="width:18px;height:18px;border-radius:50%;background:#0F172A;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.4);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      L.marker([homeCoords.lat, homeCoords.lng], { icon: homeIcon })
        .bindTooltip(`Départ : ${homeCoords.label}`, { direction: 'top' })
        .addTo(homeLayer);

      if (radiusKm) {
        L.circle([homeCoords.lat, homeCoords.lng], {
          radius: radiusKm * 1000,
          color: '#2563EB',
          weight: 1.5,
          fillColor: '#2563EB',
          fillOpacity: 0.08,
          dashArray: '6 6',
        }).addTo(homeLayer);
      }
    }
  }, [homeCoords, radiusKm]);

  // Render establishment markers (rebuild only when filtered dataset or selection list changes)
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    markerMapRef.current.clear();

    const selectionSet = new Set(selectedSelectionIds);
    const visibleList = showSelectionOnlyOnMap
      ? mapEstablishments.filter((e) => selectionSet.has(e.id))
      : mapEstablishments;

    visibleList.forEach((est) => {
      const isSelected = est.id === selectedId;
      const isInList = selectionSet.has(est.id);
      const marker = L.marker([est.lat, est.lng], {
        icon: createMarkerIcon(est, isSelected, isInList),
        zIndexOffset: isSelected ? 600 : isInList ? 200 : 0,
      });

      marker.bindTooltip(() => createTooltipElement(est), {
        direction: 'top',
        offset: [0, -12],
        opacity: 0.98,
        className: 'custom-marker-tooltip',
      });

      marker.bindPopup(() =>
        createPopupElement(est, () => onSelectRef.current(est))
      );
      marker.on('click', () => {
        marker.closeTooltip();
        onSelectRef.current(est);
      });

      marker.addTo(layer);
      markerMapRef.current.set(est.id, { marker, est });
    });

    prevSelectedIdRef.current = selectedId;
  }, [mapEstablishments, selectedSelectionIds, showSelectionOnlyOnMap]);

  // Update selected marker icon & pan in O(1) without rebuilding all markers
  useEffect(() => {
    const map = mapRef.current;
    const selectionSet = new Set(selectedSelectionIds);
    const prevId = prevSelectedIdRef.current;

    if (prevId && prevId !== selectedId) {
      const prevEntry = markerMapRef.current.get(prevId);
      if (prevEntry) {
        const isInList = selectionSet.has(prevId);
        prevEntry.marker.setIcon(createMarkerIcon(prevEntry.est, false, isInList));
        prevEntry.marker.setZIndexOffset(isInList ? 200 : 0);
      }
    }

    if (selectedId) {
      const nextEntry = markerMapRef.current.get(selectedId);
      if (nextEntry) {
        const isInList = selectionSet.has(selectedId);
        nextEntry.marker.setIcon(createMarkerIcon(nextEntry.est, true, isInList));
        nextEntry.marker.setZIndexOffset(600);
        if (map) {
          map.panTo([nextEntry.est.lat, nextEntry.est.lng], { animate: true });
        }
      }
    }

    prevSelectedIdRef.current = selectedId;
  }, [selectedId, selectedSelectionIds]);

  return (
    <div className="relative lg:absolute lg:inset-0 w-full h-[540px] lg:h-auto bg-slate-100 overflow-hidden">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0"
        aria-label="Carte interactive des lycées et CFA des départements 02, 51, 60, 77 et 80"
      />

      {/* Map Legend Overlay */}
      <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-3 shadow-sm max-w-xs pointer-events-auto">
        <div className="text-xs font-semibold text-slate-900 mb-2">
          Légende de la carte (
          <span className="font-mono tabular-nums">{mapEstablishments.length}</span>)
        </div>
        <div className="space-y-1.5 text-xs text-slate-700">
          {(Object.keys(CATEGORY_COLORS) as EstablishmentCategory[]).map((key) => (
            <div key={key} className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0 border border-white shadow-xs"
                style={{ backgroundColor: CATEGORY_COLORS[key].hex }}
                aria-hidden="true"
              />
              <span className="truncate">{CATEGORY_COLORS[key].label}</span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center gap-4 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" aria-hidden="true" />
            <span>Public (plein)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-700 inline-block"
              aria-hidden="true"
            />
            <span>Privé (cerclé)</span>
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-200 space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-2.5 rounded-xs border-2 border-blue-700 bg-blue-500/10 inline-block shrink-0"
              aria-hidden="true"
            />
            <span>Territoire : 02, 51, 60, 77, 80</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-0.5 bg-red-600 inline-block shrink-0"
              aria-hidden="true"
            />
            <span>Contour : Académie d'Amiens (02, 60, 80)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
