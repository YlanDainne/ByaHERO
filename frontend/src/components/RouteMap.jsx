import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { parsePolyline } from '../utils/cebuLocations';

const CITU_CENTER = [10.2945, 123.8811];

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createBadgeIcon(label, bgColor, borderColor = '#ffffff') {
  return L.divIcon({
    className: 'byahero-map-pin',
    html: `<div style="
      background:${bgColor};
      color:#ffffff;
      border:2px solid ${borderColor};
      border-radius:9999px;
      min-width:26px;
      height:26px;
      padding:0 6px;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:11px;
      font-weight:800;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      white-space:nowrap;
    ">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

/**
 * Interactive Leaflet map supporting both:
 * 1) Driver route planning mode (`mode="editor"`): click map to set origin or add waypoints.
 * 2) Passenger discovery mode (`mode="discovery"`): renders active upcoming rides, polylines, and clickable waypoints.
 */
export default function RouteMap({
  mode = 'discovery',
  // Editor props
  origin = null,
  destination = null,
  waypoints = [],
  polyline = [],
  onMapClick = null,
  // Discovery props
  rides = [],
  selectedRideId = null,
  selectedWaypointId = null,
  onSelectRide = null,
  onSelectWaypoint = null,
  heightClass = 'h-80 sm:h-96',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const clickHandlerRef = useRef(onMapClick);
  const lastFitKeyRef = useRef('');

  useEffect(() => {
    clickHandlerRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CITU_CENTER,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    map.on('click', (e) => {
      if (clickHandlerRef.current) {
        clickHandlerRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints = [];

    if (mode === 'editor') {
      if (polyline && polyline.length >= 2) {
        L.polyline(polyline, {
          color: '#7f1d1d',
          weight: 5,
          opacity: 0.9,
        }).addTo(group);
        polyline.forEach((pt) => boundsPoints.push(pt));
      }

      if (origin) {
        L.marker([origin.lat, origin.lng], {
          icon: createBadgeIcon('START', '#047857'),
        })
          .bindPopup(`<strong>Origin:</strong> ${escapeHtml(origin.name)}`)
          .addTo(group);
        boundsPoints.push([origin.lat, origin.lng]);
      }

      waypoints.forEach((wp, idx) => {
        L.marker([wp.latitude, wp.longitude], {
          icon: createBadgeIcon(`P${idx + 1}`, '#d97706'),
        })
          .bindPopup(`<strong>Pickup #${idx + 1}:</strong> ${escapeHtml(wp.stopName)}`)
          .addTo(group);
        boundsPoints.push([wp.latitude, wp.longitude]);
      });

      if (destination) {
        L.marker([destination.lat, destination.lng], {
          icon: createBadgeIcon('CIT-U', '#7f1d1d'),
        })
          .bindPopup(`<strong>Destination:</strong> ${escapeHtml(destination.name)}`)
          .addTo(group);
        boundsPoints.push([destination.lat, destination.lng]);
      }
    } else {
      // Discovery mode: render all active upcoming rides
      rides.forEach((ride) => {
        const isSelected = ride.id === selectedRideId;
        const pts = parsePolyline(ride.routePolyline);
        const lineCoords =
          pts.length >= 2
            ? pts
            : [
                [ride.originLat, ride.originLng],
                ...(ride.waypoints || []).map((w) => [w.latitude, w.longitude]),
                [ride.destinationLat, ride.destinationLng],
              ];

        const line = L.polyline(lineCoords, {
          color: isSelected ? '#7f1d1d' : '#64748b',
          weight: isSelected ? 6 : 3,
          opacity: isSelected ? 0.95 : 0.5,
          dashArray: isSelected ? null : '6 6',
        }).addTo(group);

        line.on('click', () => {
          if (onSelectRide) onSelectRide(ride);
        });

        if (isSelected || rides.length === 1) {
          lineCoords.forEach((p) => boundsPoints.push(p));

          L.marker([ride.originLat, ride.originLng], {
            icon: createBadgeIcon('START', '#047857'),
          })
            .bindPopup(`<strong>Origin:</strong> ${escapeHtml(ride.originName)}`)
            .addTo(group);

          (ride.waypoints || []).forEach((wp, idx) => {
            const wpSelected = wp.id === selectedWaypointId;
            const marker = L.marker([wp.latitude, wp.longitude], {
              icon: createBadgeIcon(
                `P${idx + 1}`,
                wpSelected ? '#7f1d1d' : '#d97706',
                wpSelected ? '#fde047' : '#ffffff'
              ),
            }).addTo(group);

            marker.bindPopup(
              `<strong>Pickup #${idx + 1}:</strong> ${escapeHtml(wp.stopName)}<br/><span style="font-size:11px">Click to select for booking</span>`
            );
            marker.on('click', () => {
              if (onSelectRide) onSelectRide(ride);
              if (onSelectWaypoint) onSelectWaypoint(wp.id);
            });
          });

          L.marker([ride.destinationLat, ride.destinationLng], {
            icon: createBadgeIcon('CIT-U', '#7f1d1d'),
          })
            .bindPopup(`<strong>Destination:</strong> ${escapeHtml(ride.destinationCampus)}`)
            .addTo(group);
        } else {
          L.marker([ride.originLat, ride.originLng], {
            icon: createBadgeIcon('RIDE', '#475569'),
          })
            .bindPopup(`<strong>${escapeHtml(ride.originName)}</strong> &rarr; ${escapeHtml(ride.destinationCampus)}`)
            .on('click', () => {
              if (onSelectRide) onSelectRide(ride);
            })
            .addTo(group);
        }
      });
    }

    const fitKey =
      mode === 'editor'
        ? `editor:${origin?.lat},${origin?.lng}:${waypoints.length}:${destination?.lat},${destination?.lng}:${polyline.length}`
        : `discovery:${selectedRideId}:${rides.map((r) => r.id).join(',')}`;

    if (fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      if (boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [32, 32], maxZoom: 15 });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14);
      } else {
        map.setView(CITU_CENTER, 13);
      }
    }
  }, [
    mode,
    origin,
    destination,
    waypoints,
    polyline,
    rides,
    selectedRideId,
    selectedWaypointId,
    onSelectRide,
    onSelectWaypoint,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl border border-slate-200 overflow-hidden z-0`}
    />
  );
}
