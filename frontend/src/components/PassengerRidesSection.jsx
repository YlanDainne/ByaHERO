import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CarFront,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { bookingsApi, ridesApi } from '../api/client';
import PaginationBar from './PaginationBar';
import RouteMap from './RouteMap';
import { CITU_GATES, VEHICLE_TYPES } from '../utils/cebuLocations';

export default function PassengerRidesSection({ onBookingCreated }) {
  const [rides, setRides] = useState([]);
  const [page, setPage] = useState(0);
  const [pageMeta, setPageMeta] = useState({ totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Filters (SRS FR-3.2)
  const [query, setQuery] = useState('');
  const [destinationCampus, setDestinationCampus] = useState('');
  const [vehicleType, setVehicleType] = useState('ALL');
  const [minSeats, setMinSeats] = useState('1');
  const [timeWindow, setTimeWindow] = useState('ALL');

  // Selection & booking form
  const [selectedRide, setSelectedRide] = useState(null);
  const [selectedWaypointId, setSelectedWaypointId] = useState('');
  const [seatsReserved, setSeatsReserved] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const loadRides = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        query: query.trim() || undefined,
        destinationCampus: destinationCampus || undefined,
        vehicleType: vehicleType !== 'ALL' ? vehicleType : undefined,
        minSeats: minSeats ? Number(minSeats) : undefined,
      };
      if (timeWindow === 'NEXT_2H') {
        params.departureAfter = new Date().toISOString();
        params.departureBefore = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      } else if (timeWindow === 'TODAY') {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        params.departureAfter = new Date().toISOString();
        params.departureBefore = end.toISOString();
      }

      const listRes = await ridesApi.searchRides({ ...params, page, size: 10 });
      const list = listRes.content || [];
      setRides(list);
      setPageMeta({
        totalPages: listRes.totalPages || 0,
        totalElements: listRes.totalElements || 0,
      });

      if (list.length > 0) {
        setSelectedRide((prevSelected) => {
          const nextSelected =
            (prevSelected && list.find((r) => r.id === prevSelected.id)) || list[0];
          setSelectedWaypointId((prevWp) => {
            if (nextSelected.waypoints?.some((w) => w.id === prevWp)) {
              return prevWp;
            }
            return nextSelected.waypoints?.[0]?.id || '';
          });
          return nextSelected;
        });
      } else {
        setSelectedRide(null);
        setSelectedWaypointId('');
      }
    } catch (err) {
      setError(err.message || 'Unable to load available rides.');
    } finally {
      setLoading(false);
    }
  }, [query, destinationCampus, vehicleType, minSeats, timeWindow, page]);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const handleSelectRide = (ride) => {
    setSelectedRide(ride);
    setSeatsReserved(1);
    setSelectedWaypointId(ride.waypoints?.[0]?.id || '');
    setFeedback('');
    setError('');
  };

  const handleBookSeat = async (e) => {
    e.preventDefault();
    if (!selectedRide || !selectedWaypointId) {
      setError('Please select a ride and pickup waypoint.');
      return;
    }

    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await bookingsApi.requestBooking({
        rideId: selectedRide.id,
        waypointId: selectedWaypointId,
        seatsReserved: Number(seatsReserved),
      });
      setFeedback(
        'Seat reservation submitted! View your booking status and boarding code under My Seat Bookings.'
      );
      await loadRides();
      if (onBookingCreated) onBookingCreated();
    } catch (err) {
      setError(err.message || 'Could not complete seat reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Filter className="h-4 w-4 text-cit-maroon" />
          Filter Campus Carpools
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setPage(0);
                setQuery(e.target.value);
              }}
              placeholder="Origin, waypoint, driver..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-cit-maroon focus:outline-none"
            />
          </div>

          <select
            value={destinationCampus}
            onChange={(e) => {
              setPage(0);
              setDestinationCampus(e.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cit-maroon focus:outline-none"
          >
            <option value="">All CIT-U Gates</option>
            {CITU_GATES.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={vehicleType}
            onChange={(e) => {
              setPage(0);
              setVehicleType(e.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cit-maroon focus:outline-none"
          >
            <option value="ALL">All Vehicle Types</option>
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={minSeats}
            onChange={(e) => {
              setPage(0);
              setMinSeats(e.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cit-maroon focus:outline-none"
          >
            <option value="1">At least 1 seat</option>
            <option value="2">At least 2 seats</option>
            <option value="3">At least 3 seats</option>
            <option value="4">At least 4 seats</option>
          </select>

          <select
            value={timeWindow}
            onChange={(e) => {
              setPage(0);
              setTimeWindow(e.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cit-maroon focus:outline-none"
          >
            <option value="ALL">Any Departure Time</option>
            <option value="NEXT_2H">Next 2 Hours</option>
            <option value="TODAY">Rest of Today</option>
          </select>
        </div>
      </section>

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

      {/* Interactive Map + Ride Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <RouteMap
            mode="discovery"
            rides={rides}
            selectedRideId={selectedRide?.id}
            selectedWaypointId={selectedWaypointId}
            onSelectRide={handleSelectRide}
            onSelectWaypoint={(wpId) => setSelectedWaypointId(wpId)}
            heightClass="h-80 sm:h-96"
          />

          {/* Available Rides Cards */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
              Matching Routes ({pageMeta.totalElements || rides.length})
            </h3>

            {loading && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                Searching active routes...
              </div>
            )}

            {!loading && rides.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No upcoming carpool routes match your filters right now.
              </div>
            )}

            {rides.map((ride) => {
              const isSelected = selectedRide?.id === ride.id;
              return (
                <button
                  key={ride.id}
                  type="button"
                  onClick={() => handleSelectRide(ride)}
                  className={`w-full text-left rounded-2xl border p-4 transition shadow-sm ${
                    isSelected
                      ? 'border-cit-maroon bg-red-50/40 ring-2 ring-cit-maroon/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {ride.originName} &rarr; {ride.destinationCampus}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        ride.availableSeats > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {ride.availableSeats} / {ride.totalSeats} seats left
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-cit-maroon" />
                      {new Date(ride.departureTime).toLocaleString()} ({ride.estimatedDurationMinutes}m)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CarFront className="h-3.5 w-3.5 text-slate-500" />
                      {ride.vehicleMake} {ride.vehicleModel} ({ride.vehicleType})
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {ride.driverVerificationStatus} Driver
                    </span>
                  </div>
                </button>
              );
            })}

            <PaginationBar
              page={page}
              totalPages={pageMeta.totalPages}
              totalElements={pageMeta.totalElements}
              onPageChange={setPage}
            />
          </div>
        </div>

        {/* Selected Ride Inspection & Booking Panel */}
        <div className="lg:col-span-5">
          {!selectedRide ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Select a route on the map or list to inspect driver credentials and reserve a seat.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5 sticky top-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {selectedRide.driverVerificationStatus} Driver
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {selectedRide.driverCompletedTrips} completed trip(s)
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                  {selectedRide.driverName}
                </h3>
                <p className="text-xs text-slate-600">
                  {selectedRide.vehicleMake} {selectedRide.vehicleModel} ({selectedRide.vehicleColor}) · Plate{' '}
                  <strong>{selectedRide.plateNumber}</strong> · {selectedRide.vehicleType}
                </p>
              </div>

              {selectedRide.travelGuidelines && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950">
                  <span className="font-bold">Travel Guidelines:</span> {selectedRide.travelGuidelines}
                </div>
              )}

              <form onSubmit={handleBookSeat} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">
                    Select Pickup Waypoint
                  </label>
                  <div className="space-y-2">
                    {(selectedRide.waypoints || []).map((wp, idx) => (
                      <label
                        key={wp.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition ${
                          selectedWaypointId === wp.id
                            ? 'border-cit-maroon bg-red-50/50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="waypoint"
                            checked={selectedWaypointId === wp.id}
                            onChange={() => setSelectedWaypointId(wp.id)}
                            className="accent-cit-maroon"
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              <MapPin className="inline h-3.5 w-3.5 text-amber-600 mr-1" />
                              P{idx + 1}: {wp.stopName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Est. pickup: {new Date(wp.estimatedArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Seats to Reserve (Available: {selectedRide.availableSeats})
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-400" />
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, selectedRide.availableSeats)}
                      disabled={selectedRide.availableSeats <= 0}
                      value={seatsReserved}
                      onChange={(e) => setSeatsReserved(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cit-maroon focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedRide.availableSeats <= 0}
                  className="w-full rounded-xl bg-cit-maroon px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-cit-maroon-dark transition disabled:opacity-50"
                >
                  {selectedRide.availableSeats <= 0
                    ? 'Ride is Full'
                    : submitting
                    ? 'Reserving Seat...'
                    : 'Request Seat Reservation'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
