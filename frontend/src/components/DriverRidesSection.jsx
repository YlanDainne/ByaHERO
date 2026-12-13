import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Route,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { bookingsApi, ridesApi } from '../api/client';
import PaginationBar from './PaginationBar';
import RouteMap from './RouteMap';
import {
  CEBU_CORRIDOR_PRESETS,
  CITU_GATES,
  VEHICLE_TYPES,
  fetchOsrmRoute,
} from '../utils/cebuLocations';

function formatLocalDateTimeInput(dt) {
  const offset = dt.getTimezoneOffset();
  const local = new Date(dt.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

function defaultDepartureLocal() {
  return formatLocalDateTimeInput(new Date(Date.now() + 60 * 60 * 1000));
}

function currentMinDepartureLocal() {
  return formatLocalDateTimeInput(new Date(Date.now() + 60 * 1000));
}

function clampLat(lat) {
  return Math.max(-90, Math.min(90, Number(lat.toFixed(5))));
}

function normalizeLng(lng) {
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return Number(wrapped.toFixed(5));
}

function formatApiError(err, fallback) {
  const fieldMsgs = err?.fieldErrors ? Object.values(err.fieldErrors).filter(Boolean) : [];
  if (fieldMsgs.length > 0) {
    return `${err.message || fallback} (${fieldMsgs.join(' ')})`;
  }
  return err?.message || fallback;
}

const NEXT_STATUS_META = {
  SCHEDULED: {
    next: 'DEPARTING_SOON',
    label: 'Mark Departing Soon (Send 15m SMS)',
    btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  DEPARTING_SOON: {
    next: 'EN_ROUTE',
    label: 'Start Trip (En Route)',
    btnClass: 'bg-blue-700 hover:bg-blue-800 text-white',
  },
  EN_ROUTE: {
    next: 'ARRIVED',
    label: 'Arrived at Pickup (Send Arrival SMS)',
    btnClass: 'bg-indigo-700 hover:bg-indigo-800 text-white',
  },
  ARRIVED: {
    next: 'COMPLETED',
    label: 'Complete Trip',
    btnClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
  },
};

export default function DriverRidesSection({ canPublish, onDataChanged }) {
  const [rides, setRides] = useState([]);
  const [page, setPage] = useState(0);
  const [pageMeta, setPageMeta] = useState({ totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Route Builder State (starts blank so the driver chooses their own origin and waypoints)
  const [clickTarget, setClickTarget] = useState('origin');
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(CITU_GATES[0]);
  const [waypoints, setWaypoints] = useState([]);
  const [customStopName, setCustomStopName] = useState('');
  const [routePolyline, setRoutePolyline] = useState([]);
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(0);
  const [routeNotice, setRouteNotice] = useState('');
  const [routingBusy, setRoutingBusy] = useState(false);

  const [minDepartureLocal, setMinDepartureLocal] = useState(currentMinDepartureLocal);
  const [departureLocal, setDepartureLocal] = useState(defaultDepartureLocal);
  const [totalSeats, setTotalSeats] = useState(4);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]);
  const [travelGuidelines, setTravelGuidelines] = useState(
    'Please arrive at the pickup pin 5 minutes early. Have your 4-digit boarding code ready.'
  );
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [publishFeedback, setPublishFeedback] = useState('');

  // Boarding & SMS state
  const [codeInputs, setCodeInputs] = useState({});
  const [smsLogsByRide, setSmsLogsByRide] = useState({});
  const [busyAction, setBusyAction] = useState('');

  const loadMyRides = useCallback(async (targetPage = page) => {
    try {
      const res = await ridesApi.getMyRides(targetPage, 10);
      setRides(res.content || []);
      setPageMeta({
        totalPages: res.totalPages || 0,
        totalElements: res.totalElements || 0,
      });
    } catch (err) {
      setError(err.message || 'Unable to load your scheduled rides.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadMyRides(page);
  }, [loadMyRides, page]);

  // Recompute route polyline and duration whenever origin, waypoints, or destination change
  useEffect(() => {
    if (!origin || !destination) {
      setRoutePolyline([]);
      setEstimatedDurationMinutes(0);
      setRouteNotice('');
      return;
    }
    let cancelled = false;
    setRoutingBusy(true);

    const pts = [
      { lat: origin.lat, lng: origin.lng },
      ...waypoints.map((w) => ({ lat: w.latitude, lng: w.longitude })),
      { lat: destination.lat, lng: destination.lng },
    ];

    fetchOsrmRoute(pts)
      .then((res) => {
        if (cancelled) return;
        setRoutePolyline(res.polyline);
        setEstimatedDurationMinutes(res.durationMinutes);
        setRouteNotice(res.fallbackUsed && res.notice ? res.notice : '');
      })
      .finally(() => {
        if (!cancelled) setRoutingBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [origin, waypoints, destination]);

  const handleMapClick = ({ lat, lng }) => {
    const roundedLat = clampLat(lat);
    const roundedLng = normalizeLng(lng);
    setPublishError('');
    if (clickTarget === 'origin') {
      setOrigin({
        name: customStopName.trim() || `Custom Origin (${roundedLat}, ${roundedLng})`,
        lat: roundedLat,
        lng: roundedLng,
      });
      setCustomStopName('');
      setClickTarget('waypoint');
    } else {
      const label =
        customStopName.trim() || `Pickup Pin #${waypoints.length + 1} (${roundedLat}, ${roundedLng})`;
      setWaypoints((prev) => [
        ...prev,
        { stopName: label, latitude: roundedLat, longitude: roundedLng },
      ]);
      setCustomStopName('');
    }
  };

  const addPresetWaypoint = (preset) => {
    setPublishError('');
    setWaypoints((prev) => [
      ...prev,
      { stopName: preset.name, latitude: preset.lat, longitude: preset.lng },
    ]);
  };

  const removeWaypoint = (index) => {
    setWaypoints((prev) => prev.filter((_, idx) => idx !== index));
  };

  const departureTimestamp = departureLocal ? new Date(departureLocal).getTime() : NaN;
  const isPastDeparture = Boolean(departureLocal) && (Number.isNaN(departureTimestamp) || departureTimestamp <= Date.now());

  const handlePublishRide = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setPublishError('');
    setPublishFeedback('');
    setMinDepartureLocal(currentMinDepartureLocal());

    if (!origin) {
      const msg = 'Please set your starting origin by clicking the map or choosing from the dropdown.';
      setError(msg);
      setPublishError(msg);
      return;
    }
    if (!destination) {
      const msg = 'Please choose a destination CIT-U campus gate.';
      setError(msg);
      setPublishError(msg);
      return;
    }
    if (waypoints.length === 0) {
      const msg = 'Please add at least one pickup waypoint on the map or from the quick presets above.';
      setError(msg);
      setPublishError(msg);
      return;
    }
    const sanitizedWaypoints = waypoints.map((wp, idx) => ({
      stopName: (wp.stopName || '').trim() || `Pickup Stop #${idx + 1}`,
      latitude: clampLat(Number(wp.latitude)),
      longitude: normalizeLng(Number(wp.longitude)),
    }));

    const parsedDepartureMs = departureLocal ? new Date(departureLocal).getTime() : NaN;
    if (!departureLocal || Number.isNaN(parsedDepartureMs) || parsedDepartureMs <= Date.now()) {
      const msg = 'Departure date and time cannot be in the past. Please choose a future date and time.';
      setError(msg);
      setPublishError(msg);
      return;
    }

    const parsedSeats = Number(totalSeats);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 8) {
      const msg = 'Available seats must be a whole number between 1 and 8.';
      setError(msg);
      setPublishError(msg);
      return;
    }

    const fallbackPoints = [
      [clampLat(origin.lat), normalizeLng(origin.lng)],
      ...sanitizedWaypoints.map((w) => [w.latitude, w.longitude]),
      [clampLat(destination.lat), normalizeLng(destination.lng)],
    ];
    const serializedPolyline = JSON.stringify(
      Array.isArray(routePolyline) && routePolyline.length >= 2 ? routePolyline : fallbackPoints
    );

    setPublishing(true);
    try {
      const departureIso = new Date(parsedDepartureMs).toISOString();
      await ridesApi.createRide({
        originName: origin.name.trim(),
        originLat: clampLat(origin.lat),
        originLng: normalizeLng(origin.lng),
        destinationCampus: destination.name.trim(),
        destinationLat: clampLat(destination.lat),
        destinationLng: normalizeLng(destination.lng),
        departureTime: departureIso,
        totalSeats: parsedSeats,
        vehicleType,
        travelGuidelines: travelGuidelines.trim(),
        estimatedDurationMinutes: Math.min(600, Math.max(1, Math.round(Number(estimatedDurationMinutes) || 15))),
        routePolyline: serializedPolyline,
        waypoints: sanitizedWaypoints,
      });
      const successMsg = 'Carpool ride published! Commuters can now discover your route and reserve seats.';
      setFeedback(successMsg);
      setPublishFeedback(successMsg);
      setOrigin(null);
      setWaypoints([]);
      setRoutePolyline([]);
      setDepartureLocal(defaultDepartureLocal());
      setClickTarget('origin');
      setPage(0);
      await loadMyRides(0);
      if (onDataChanged) onDataChanged();
    } catch (err) {
      const msg = formatApiError(err, 'Could not publish ride.');
      setError(msg);
      setPublishError(msg);
    } finally {
      setPublishing(false);
    }
  };

  const handleBookingDecision = async (bookingId, accept) => {
    if (!accept && !window.confirm('Decline this passenger seat request and release the seat(s)?')) {
      return;
    }
    setBusyAction(bookingId);
    setError('');
    setFeedback('');
    try {
      await bookingsApi.respondToBooking(bookingId, accept);
      setFeedback(
        accept
          ? 'Booking confirmed! A 4-digit boarding code and confirmation SMS have been issued to the passenger.'
          : 'Booking declined and reserved seats released back to availability.'
      );
      await loadMyRides();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message || 'Failed to update booking request.');
    } finally {
      setBusyAction('');
    }
  };

  const handleStatusTransition = async (rideId, nextStatus) => {
    if (
      nextStatus === 'CANCELLED' &&
      !window.confirm('Cancel this scheduled ride? Any active passenger reservations will be cancelled.')
    ) {
      return;
    }
    setBusyAction(rideId);
    setError('');
    setFeedback('');
    try {
      await ridesApi.updateRideStatus(rideId, nextStatus);
      setFeedback(`Trip status updated to ${nextStatus}.`);
      await loadMyRides();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message || 'Could not update trip status.');
    } finally {
      setBusyAction('');
    }
  };

  const handleVerifyBoarding = async (rideId, bookingId) => {
    const code = (codeInputs[bookingId] || '').trim();
    if (!code) {
      setError('Enter the 4-digit boarding code shown by the passenger.');
      return;
    }
    setBusyAction(bookingId);
    setError('');
    setFeedback('');
    try {
      await ridesApi.verifyBoardingCode(rideId, bookingId, code);
      setFeedback('Boarding code verified! Passenger marked as boarded.');
      setCodeInputs((prev) => ({ ...prev, [bookingId]: '' }));
      await loadMyRides();
    } catch (err) {
      setError(err.message || 'Invalid boarding code.');
    } finally {
      setBusyAction('');
    }
  };

  const toggleSmsLogs = async (rideId) => {
    if (smsLogsByRide[rideId]) {
      setSmsLogsByRide((prev) => {
        const next = { ...prev };
        delete next[rideId];
        return next;
      });
      return;
    }
    try {
      const logs = await ridesApi.getRideSmsLogs(rideId);
      setSmsLogsByRide((prev) => ({ ...prev, [rideId]: logs }));
    } catch (err) {
      setError(err.message || 'Unable to fetch SMS logs.');
    }
  };

  if (!canPublish) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm">
        <Lock className="mx-auto h-10 w-10 text-amber-700" />
        <h3 className="mt-3 text-lg font-bold text-amber-950">Ride Publishing Locked</h3>
        <p className="mt-1 max-w-md mx-auto text-sm text-amber-900">
          Your driver credentials must be reviewed and marked as <strong>VERIFIED</strong> by a Campus Safety Administrator before you can schedule routes or accept passengers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Interactive Route Builder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Route className="h-5 w-5 text-cit-maroon" />
              Publish a Campus Carpool Route
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Click the map or use Cebu corridor presets to set your origin, pickup waypoints, and CIT-U gate destination.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            <CalendarClock className="h-3.5 w-3.5 text-cit-maroon" />
            Est. Travel: {routingBusy ? 'Calculating...' : origin ? `${estimatedDurationMinutes} mins` : 'Set origin first'}
          </span>
        </div>

        {/* Map Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setClickTarget('origin')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
              clickTarget === 'origin'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Map Click Mode: Set Origin
          </button>
          <button
            type="button"
            onClick={() => setClickTarget('waypoint')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
              clickTarget === 'waypoint'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Map Click Mode: Add Pickup Waypoint
          </button>
          <input
            type="text"
            value={customStopName}
            onChange={(e) => setCustomStopName(e.target.value)}
            placeholder="Optional label before clicking map..."
            className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-cit-maroon focus:outline-none"
          />
          {(origin || waypoints.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setOrigin(null);
                setWaypoints([]);
                setRoutePolyline([]);
                setClickTarget('origin');
              }}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Route
            </button>
          )}
        </div>

        <RouteMap
          mode="editor"
          origin={origin}
          destination={destination}
          waypoints={waypoints}
          polyline={routePolyline}
          onMapClick={handleMapClick}
          heightClass="h-72 sm:h-80"
        />

        {routeNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            {routeNotice}
          </div>
        )}

        {/* Quick Corridor Presets */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <p className="text-xs font-bold text-slate-700">Starting Origin (or click map)</p>
            <select
              value={origin?.name || ''}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  setOrigin(null);
                  return;
                }
                const found = CEBU_CORRIDOR_PRESETS.find((p) => p.name === val);
                if (found) {
                  setOrigin(found);
                  setClickTarget('waypoint');
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="">-- Click map or select a starting point --</option>
              {origin && !CEBU_CORRIDOR_PRESETS.some((p) => p.name === origin.name) && (
                <option value={origin.name}>{origin.name}</option>
              )}
              {CEBU_CORRIDOR_PRESETS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <p className="text-xs font-bold text-slate-700">Destination Campus Gate</p>
            <select
              value={destination.name}
              onChange={(e) => {
                const found = CITU_GATES.find((g) => g.name === e.target.value);
                if (found) setDestination(found);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {CITU_GATES.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Waypoints Manager */}
        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Pickup Waypoints ({waypoints.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CEBU_CORRIDOR_PRESETS.slice(0, 5).map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => addPresetWaypoint(preset)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Plus className="h-3 w-3" />
                  {preset.name.split(' (')[0]}
                </button>
              ))}
            </div>
          </div>

          {waypoints.length === 0 ? (
            <p className="text-xs text-slate-500">
              No pickup waypoints added yet. Click on the map or choose a quick preset above.
            </p>
          ) : (
            <div className="space-y-2">
              {waypoints.map((wp, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-600 text-[11px] font-extrabold text-white">
                      P{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={wp.stopName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWaypoints((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, stopName: val } : item))
                        );
                      }}
                      className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeWaypoint(idx)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    aria-label="Remove waypoint"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ride Metadata Form */}
        <form onSubmit={handlePublishRide} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Departure Date & Time</label>
            <input
              type="datetime-local"
              required
              min={minDepartureLocal}
              value={departureLocal}
              onFocus={() => setMinDepartureLocal(currentMinDepartureLocal())}
              onChange={(e) => {
                setMinDepartureLocal(currentMinDepartureLocal());
                setDepartureLocal(e.target.value);
                setPublishError('');
              }}
              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm focus:outline-none ${
                isPastDeparture
                  ? 'border-red-400 bg-red-50/40 focus:border-red-600'
                  : 'border-slate-300 focus:border-cit-maroon'
              }`}
            />
            {isPastDeparture && (
              <p className="mt-1 text-xs font-medium text-red-700">
                Past date/time selected. Please choose a future departure time.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Available Seats (1–8)</label>
            <input
              type="number"
              min={1}
              max={8}
              required
              value={totalSeats}
              onChange={(e) => setTotalSeats(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Vehicle Type</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none"
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700">Travel Guidelines</label>
            <input
              type="text"
              maxLength={500}
              value={travelGuidelines}
              onChange={(e) => setTravelGuidelines(e.target.value)}
              placeholder="e.g., No food inside the vehicle, bring exact fuel share if agreed."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  origin ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {origin ? '✓ Origin set' : '1. Set Origin on map/dropdown'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  waypoints.length > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {waypoints.length > 0 ? `✓ ${waypoints.length} pickup waypoint(s)` : '2. Add 1+ pickup waypoint'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  departureLocal && !isPastDeparture
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {departureLocal && !isPastDeparture ? '✓ Future departure time' : '3. Choose future departure time'}
              </span>
            </div>

            {publishError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <span>{publishError}</span>
              </div>
            )}

            {publishFeedback && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                <span>{publishFeedback}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={publishing}
              className="w-full sm:w-auto rounded-xl bg-cit-maroon px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-cit-maroon-dark transition disabled:opacity-60"
            >
              {publishing ? 'Publishing Route...' : 'Publish Scheduled Ride'}
            </button>
          </div>
        </form>
      </section>

      {/* Active & Past Rides List */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">My Scheduled Rides & Passenger Requests</h3>

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Loading your scheduled rides...
          </div>
        )}

        {!loading && rides.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You haven&apos;t published any rides yet. Use the route builder above to schedule your first campus carpool.
          </div>
        )}

        {rides.map((ride) => {
          const transition = NEXT_STATUS_META[ride.status];
          const isTerminal = ride.status === 'COMPLETED' || ride.status === 'CANCELLED';
          const smsLogs = smsLogsByRide[ride.id];

          return (
            <div
              key={ride.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cit-maroon/10 px-2.5 py-0.5 text-xs font-extrabold text-cit-maroon">
                      {ride.status}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {new Date(ride.departureTime).toLocaleString()}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      · {ride.availableSeats}/{ride.totalSeats} seats open
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-base font-bold text-slate-900">
                    {ride.originName} &rarr; {ride.destinationCampus}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pickups: {(ride.waypoints || []).map((w) => w.stopName).join(' • ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {transition && (
                    <button
                      type="button"
                      disabled={busyAction === ride.id}
                      onClick={() => handleStatusTransition(ride.id, transition.next)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:opacity-50 ${transition.btnClass}`}
                    >
                      {transition.label}
                    </button>
                  )}
                  {!isTerminal && (
                    <button
                      type="button"
                      disabled={busyAction === ride.id}
                      onClick={() => handleStatusTransition(ride.id, 'CANCELLED')}
                      className="rounded-xl border border-red-300 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel Ride
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSmsLogs(ride.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    SMS Logs
                  </button>
                </div>
              </div>

              {/* Passenger Bookings for this Ride */}
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Seat Requests ({ride.bookings?.length || 0})
                </p>

                {(!ride.bookings || ride.bookings.length === 0) ? (
                  <p className="text-xs text-slate-500">No passenger requests yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {ride.bookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{b.passengerName}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                              {b.status}
                            </span>
                            {b.boarded && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                <ShieldCheck className="h-3 w-3" />
                                Boarded
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600">
                            <MapPin className="inline h-3 w-3 mr-1 text-amber-600" />
                            Pickup: <strong>{b.waypointName}</strong> · {b.seatsReserved} seat(s) · {b.passengerPhone}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {b.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={busyAction === b.id}
                                onClick={() => handleBookingDecision(b.id, true)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Confirm
                              </button>
                              <button
                                type="button"
                                disabled={busyAction === b.id}
                                onClick={() => handleBookingDecision(b.id, false)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Decline
                              </button>
                            </>
                          )}

                          {b.status === 'CONFIRMED' && !b.boarded && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={4}
                                value={codeInputs[b.id] || ''}
                                onChange={(e) =>
                                  setCodeInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                                }
                                placeholder="4-digit code"
                                className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono focus:border-cit-maroon focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={busyAction === b.id}
                                onClick={() => handleVerifyBoarding(ride.id, b.id)}
                                className="rounded-lg bg-cit-maroon px-3 py-1.5 text-xs font-bold text-white hover:bg-cit-maroon-dark disabled:opacity-50"
                              >
                                Verify
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {smsLogs && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                  <p className="text-xs font-bold text-slate-700">Dispatched SMS Notifications</p>
                  {smsLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No SMS alerts dispatched yet for this ride.</p>
                  ) : (
                    smsLogs.map((log) => (
                      <div key={log.id} className="text-xs text-slate-700 border-t border-slate-200 pt-1.5">
                        <span className="font-bold text-cit-maroon">[{log.triggerEvent}]</span>{' '}
                        <span className="text-slate-500">({log.recipientPhone} · {log.deliveryStatus})</span>:{' '}
                        {log.message}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}

        <PaginationBar
          page={page}
          totalPages={pageMeta.totalPages}
          totalElements={pageMeta.totalElements}
          onPageChange={setPage}
        />
      </section>
    </div>
  );
}
