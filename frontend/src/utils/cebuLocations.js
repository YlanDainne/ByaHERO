export const CITU_GATES = [
  {
    name: 'CIT-U Main Gate (N. Bacalso Ave)',
    lat: 10.2945,
    lng: 123.8811,
  },
  {
    name: 'CIT-U Back Gate (Tres de Abril)',
    lat: 10.2962,
    lng: 123.8798,
  },
  {
    name: 'CIT-U Engineering / GLE Building Gate',
    lat: 10.2951,
    lng: 123.8805,
  },
];

export const CEBU_CORRIDOR_PRESETS = [
  { name: 'Cebu IT Park (Lahug)', lat: 10.3304, lng: 123.9061 },
  { name: 'Ayala Center Cebu', lat: 10.3173, lng: 123.9056 },
  { name: 'SM City Cebu (Mabolo)', lat: 10.3119, lng: 123.9182 },
  { name: 'Fuente Osmeña Circle', lat: 10.3103, lng: 123.8935 },
  { name: 'Colon Street / OSMEÑA Blvd', lat: 10.2968, lng: 123.8984 },
  { name: 'Mambaling Flyover', lat: 10.2901, lng: 123.8707 },
  { name: 'Pardo / Bulacao Junction', lat: 10.2738, lng: 123.8548 },
  { name: 'Talisay Tabunok', lat: 10.2589, lng: 123.8384 },
  { name: 'Talamban / USC-TC', lat: 10.3522, lng: 123.9132 },
  { name: 'Banilad Town Centre', lat: 10.3401, lng: 123.9102 },
];

export const VEHICLE_TYPES = ['Sedan', 'Hatchback', 'SUV', 'MPV / Van', 'Pickup'];

/**
 * Fetches road polyline and estimated travel duration from OSRM.
 * Falls back cleanly to straight-segment distance calculation if OSRM is unreachable.
 */
export async function fetchOsrmRoute(points) {
  if (!points || points.length < 2) {
    return { polyline: points || [], durationMinutes: 15 };
  }

  const coordsParam = points.map((p) => `${p.lng},${p.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates?.length) {
        const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const durationMinutes = Math.max(5, Math.round((route.duration || 900) / 60));
        return { polyline: latLngs, durationMinutes };
      }
    }
  } catch {
    // Graceful fallback below
  }

  const totalKm = points.reduce((acc, pt, idx) => {
    if (idx === 0) return 0;
    return acc + haversineKm(points[idx - 1], pt);
  }, 0);

  return {
    polyline: points.map((p) => [p.lat, p.lng]),
    durationMinutes: Math.max(8, Math.round((totalKm / 22) * 60)),
  };
}

export function parsePolyline(polylineStr) {
  if (!polylineStr) return [];
  try {
    const parsed = JSON.parse(polylineStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
