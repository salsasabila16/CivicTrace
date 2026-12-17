import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin } from 'lucide-react';

function createPinIcon() {
  return L.divIcon({
    className: 'ct-report-pin-icon',
    html: `<div style="width:28px;height:36px;display:flex;align-items:center;justify-content:center;">
      <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 1C6.82 1 1 6.82 1 14C1 23.25 14 35 14 35C14 35 27 23.25 27 14C27 6.82 21.18 1 14 1Z" fill="#0E2F5A" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="14" cy="14" r="5" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [28, 36],
    iconAnchor: [14, 36],
  });
}

export function ReportLocationMap({ lat, lng, locationName, address, district }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const numLat = Number(lat);
  const numLng = Number(lng);
  const hasCoords =
    Number.isFinite(numLat) &&
    Number.isFinite(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180;

  useEffect(() => {
    if (!hasCoords || !containerRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [numLat, numLng],
      zoom: 16,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false,
    });

    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
    }).addTo(map);

    L.marker([numLat, numLng], { icon: createPinIcon() }).addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [hasCoords, numLat, numLng]);

  if (!hasCoords) return null;

  const coordLabel = `${numLat.toFixed(5)}, ${numLng.toFixed(5)}`;
  const googleMapsUrl = `https://www.google.com/maps?q=${numLat},${numLng}`;
  const locationSubtitle = [address, district].filter(Boolean).join(' · ');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
          Titik Lokasi GPS Pelapor
        </h3>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E2F5A] hover:underline"
        >
          <span>Buka Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="relative z-0 isolate overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <div ref={containerRef} className="h-[175px] w-full" />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFBFD] px-3.5 py-2 text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0E2F5A]" />
            <span className="truncate font-medium text-[#0B1B31]">
              {locationName || locationSubtitle || 'Lokasi terpilih'}
            </span>
          </span>
          <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-slate-500">
            {coordLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

export default ReportLocationMap;
