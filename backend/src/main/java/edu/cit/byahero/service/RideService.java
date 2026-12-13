package edu.cit.byahero.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.cit.byahero.dto.BookingDto;
import edu.cit.byahero.dto.CreateRideRequest;
import edu.cit.byahero.dto.PagedResponse;
import edu.cit.byahero.dto.RideDto;
import edu.cit.byahero.dto.SmsNotificationDto;
import edu.cit.byahero.entity.*;
import edu.cit.byahero.exception.ConflictException;
import edu.cit.byahero.exception.ResourceNotFoundException;
import edu.cit.byahero.exception.ValidationException;
import edu.cit.byahero.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class RideService {

    private static final List<RideStatus> ACTIVE_UPCOMING_STATUSES = List.of(
            RideStatus.SCHEDULED,
            RideStatus.DEPARTING_SOON,
            RideStatus.EN_ROUTE,
            RideStatus.ARRIVED
    );

    private final RideRepository rideRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final SmsNotificationRepository smsNotificationRepository;
    private final SmsDispatchService smsDispatchService;
    private final ObjectMapper objectMapper;

    public RideService(
            RideRepository rideRepository,
            BookingRepository bookingRepository,
            UserRepository userRepository,
            DriverProfileRepository driverProfileRepository,
            SmsNotificationRepository smsNotificationRepository,
            SmsDispatchService smsDispatchService,
            ObjectMapper objectMapper) {
        this.rideRepository = rideRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.smsNotificationRepository = smsNotificationRepository;
        this.smsDispatchService = smsDispatchService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public RideDto createRide(UUID driverId, CreateRideRequest request) {
        User driver = userRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver account not found."));

        DriverProfile driverProfile = driverProfileRepository.findByUserId(driverId)
                .orElseThrow(() -> new AccessDeniedException("Driver profile not found."));

        // Enforce SRS FR-1.3: prevent ride posting unless VERIFIED by Campus Safety Admin
        if (driverProfile.getVerificationStatus() != VerificationStatus.VERIFIED) {
            throw new AccessDeniedException(
                    "Only VERIFIED drivers may publish carpool rides. Current status: "
                            + driverProfile.getVerificationStatus());
        }

        if (!request.getDepartureTime().isAfter(Instant.now())) {
            throw new ValidationException(
                    "Departure date and time cannot be in the past.",
                    Map.of("departureTime", "Please select a future departure date and time."));
        }

        Ride ride = new Ride();
        ride.setDriver(driver);
        ride.setOriginName(request.getOriginName().trim());
        ride.setOriginLat(request.getOriginLat());
        ride.setOriginLng(request.getOriginLng());
        ride.setDestinationCampus(request.getDestinationCampus().trim());
        ride.setDestinationLat(request.getDestinationLat());
        ride.setDestinationLng(request.getDestinationLng());
        ride.setDepartureTime(request.getDepartureTime());
        ride.setTotalSeats(request.getTotalSeats());
        ride.setAvailableSeats(request.getTotalSeats());
        ride.setVehicleType(request.getVehicleType().trim());
        ride.setTravelGuidelines(request.getTravelGuidelines() != null ? request.getTravelGuidelines().trim() : null);
        ride.setEstimatedDurationMinutes(request.getEstimatedDurationMinutes());
        ride.setStatus(RideStatus.SCHEDULED);

        List<Waypoint> waypoints = new ArrayList<>();
        int totalStops = request.getWaypoints().size();
        for (int i = 0; i < totalStops; i++) {
            CreateRideRequest.WaypointInput wpInput = request.getWaypoints().get(i);
            Waypoint wp = new Waypoint();
            wp.setRide(ride);
            wp.setStopName(wpInput.getStopName().trim());
            wp.setLatitude(wpInput.getLatitude());
            wp.setLongitude(wpInput.getLongitude());
            wp.setStopOrder(i + 1);
            if (wpInput.getEstimatedArrival() != null) {
                wp.setEstimatedArrival(wpInput.getEstimatedArrival());
            } else {
                long offsetMins = Math.round(((double) (i + 1) / (totalStops + 1)) * request.getEstimatedDurationMinutes());
                wp.setEstimatedArrival(request.getDepartureTime().plus(offsetMins, ChronoUnit.MINUTES));
            }
            waypoints.add(wp);
        }
        ride.setWaypoints(waypoints);

        String polyline = request.getRoutePolyline();
        if (polyline == null || polyline.isBlank() || "[]".equals(polyline.trim())) {
            polyline = buildFallbackPolyline(ride, waypoints);
        }
        ride.setRoutePolyline(polyline);

        Ride saved = rideRepository.save(ride);
        long completedTrips = rideRepository.countByDriverIdAndStatus(driverId, RideStatus.COMPLETED);
        return RideDto.fromEntity(saved, driverProfile, completedTrips, List.of());
    }

    @Transactional(readOnly = true)
    public PagedResponse<RideDto> searchActiveRides(
            String destinationCampus,
            String vehicleType,
            Integer minSeats,
            Instant departureAfter,
            Instant departureBefore,
            String query,
            int page,
            int size) {
        List<Ride> rides = rideRepository.findByStatusInOrderByDepartureTimeAsc(ACTIVE_UPCOMING_STATUSES);

        List<RideDto> filtered = rides.stream()
                .filter(r -> destinationCampus == null || destinationCampus.isBlank()
                        || r.getDestinationCampus().toLowerCase().contains(destinationCampus.trim().toLowerCase()))
                .filter(r -> vehicleType == null || vehicleType.isBlank() || vehicleType.equalsIgnoreCase("ALL")
                        || r.getVehicleType().equalsIgnoreCase(vehicleType.trim()))
                .filter(r -> minSeats == null || r.getAvailableSeats() >= minSeats)
                .filter(r -> departureAfter == null || !r.getDepartureTime().isBefore(departureAfter))
                .filter(r -> departureBefore == null || !r.getDepartureTime().isAfter(departureBefore))
                .filter(r -> query == null || query.isBlank() || matchesQuery(r, query.trim().toLowerCase()))
                .map(r -> {
                    DriverProfile dp = driverProfileRepository.findByUserId(r.getDriver().getId()).orElse(null);
                    long completedTrips = rideRepository.countByDriverIdAndStatus(r.getDriver().getId(), RideStatus.COMPLETED);
                    // Omit driverPhone during public discovery until passenger books
                    return RideDto.fromEntity(r, dp, completedTrips, null, false);
                })
                .toList();

        return PagedResponse.ofList(filtered, page, size);
    }

    @Transactional(readOnly = true)
    public PagedResponse<RideDto> getDriverRides(UUID driverId, int page, int size) {
        DriverProfile dp = driverProfileRepository.findByUserId(driverId).orElse(null);
        long completedTrips = rideRepository.countByDriverIdAndStatus(driverId, RideStatus.COMPLETED);
        String vehicleSummary = formatVehicleSummary(dp);

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<Ride> ridePage = rideRepository.findByDriverIdOrderByDepartureTimeDesc(
                driverId, PageRequest.of(safePage, safeSize));

        Page<RideDto> dtoPage = ridePage.map(ride -> {
            List<BookingDto> bookingDtos = bookingRepository.findByRideIdOrderByCreatedAtDesc(ride.getId())
                    .stream()
                    .map(b -> BookingDto.fromEntity(b, false, vehicleSummary))
                    .toList();
            return RideDto.fromEntity(ride, dp, completedTrips, bookingDtos);
        });
        return PagedResponse.fromPage(dtoPage);
    }

    @Transactional
    public RideDto transitionRideStatus(UUID driverId, UUID rideId, RideStatus targetStatus) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));

        if (!ride.getDriver().getId().equals(driverId)) {
            throw new AccessDeniedException("You do not have permission to update this ride.");
        }

        validateStateTransition(ride.getStatus(), targetStatus);
        ride.setStatus(targetStatus);

        if (targetStatus == RideStatus.CANCELLED) {
            List<Booking> openBookings = bookingRepository.findByRideIdAndStatusIn(
                    rideId, List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
            for (Booking b : openBookings) {
                b.setStatus(BookingStatus.CANCELLED);
                ride.setAvailableSeats(Math.min(ride.getTotalSeats(), ride.getAvailableSeats() + b.getSeatsReserved()));
                bookingRepository.save(b);
            }
        } else if (targetStatus == RideStatus.DEPARTING_SOON) {
            List<Booking> confirmed = bookingRepository.findByRideIdAndStatusIn(rideId, List.of(BookingStatus.CONFIRMED));
            confirmed.forEach(smsDispatchService::sendDepartingSoonAlert);
        } else if (targetStatus == RideStatus.ARRIVED) {
            List<Booking> confirmed = bookingRepository.findByRideIdAndStatusIn(rideId, List.of(BookingStatus.CONFIRMED));
            confirmed.forEach(smsDispatchService::sendArrivedAtWaypointAlert);
        }

        Ride saved = rideRepository.save(ride);
        DriverProfile dp = driverProfileRepository.findByUserId(driverId).orElse(null);
        long completedTrips = rideRepository.countByDriverIdAndStatus(driverId, RideStatus.COMPLETED);
        String vehicleSummary = formatVehicleSummary(dp);
        List<BookingDto> bookings = bookingRepository.findByRideIdOrderByCreatedAtDesc(rideId).stream()
                .map(b -> BookingDto.fromEntity(b, false, vehicleSummary))
                .toList();
        return RideDto.fromEntity(saved, dp, completedTrips, bookings);
    }

    @Transactional
    public BookingDto verifyBoardingCode(UUID driverId, UUID rideId, UUID bookingId, String submittedCode) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));

        if (!ride.getDriver().getId().equals(driverId)) {
            throw new AccessDeniedException("You do not have permission to validate boarding for this ride.");
        }

        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        if (!booking.getRide().getId().equals(rideId)) {
            throw new IllegalArgumentException("Booking does not belong to this ride.");
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ConflictException("Only confirmed bookings can be verified for boarding.");
        }
        if (booking.getBoardingCode() == null || !booking.getBoardingCode().equalsIgnoreCase(submittedCode.trim())) {
            throw new ValidationException(
                    "Invalid 4-digit boarding code.",
                    Map.of("boardingCode", "The entered boarding code does not match."));
        }

        booking.setBoarded(true);
        Booking saved = bookingRepository.save(booking);
        DriverProfile dp = driverProfileRepository.findByUserId(driverId).orElse(null);
        return BookingDto.fromEntity(saved, false, formatVehicleSummary(dp));
    }

    @Transactional(readOnly = true)
    public List<SmsNotificationDto> getRideSmsLogs(UUID driverId, UUID rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));
        if (!ride.getDriver().getId().equals(driverId)) {
            throw new AccessDeniedException("You do not have permission to view SMS logs for this ride.");
        }
        return smsNotificationRepository.findByRideIdOrderByCreatedAtDesc(rideId).stream()
                .map(SmsNotificationDto::fromEntity)
                .toList();
    }

    private void validateStateTransition(RideStatus current, RideStatus next) {
        if (current == RideStatus.COMPLETED || current == RideStatus.CANCELLED) {
            throw new ConflictException("Completed or cancelled rides cannot transition further.");
        }
        if (next == RideStatus.CANCELLED) {
            return;
        }
        Map<RideStatus, RideStatus> expectedNext = Map.of(
                RideStatus.SCHEDULED, RideStatus.DEPARTING_SOON,
                RideStatus.DEPARTING_SOON, RideStatus.EN_ROUTE,
                RideStatus.EN_ROUTE, RideStatus.ARRIVED,
                RideStatus.ARRIVED, RideStatus.COMPLETED
        );
        RideStatus allowed = expectedNext.get(current);
        if (allowed != next) {
            throw new ConflictException(
                    "Invalid trip state transition from " + current + " to " + next + ". Expected next: " + allowed);
        }
    }

    private boolean matchesQuery(Ride ride, String q) {
        if (ride.getOriginName().toLowerCase().contains(q)
                || ride.getDestinationCampus().toLowerCase().contains(q)
                || ride.getDriver().getFullName().toLowerCase().contains(q)) {
            return true;
        }
        return ride.getWaypoints().stream().anyMatch(w -> w.getStopName().toLowerCase().contains(q));
    }

    private String buildFallbackPolyline(Ride ride, List<Waypoint> waypoints) {
        List<double[]> points = new ArrayList<>();
        points.add(new double[]{ride.getOriginLat(), ride.getOriginLng()});
        for (Waypoint wp : waypoints) {
            points.add(new double[]{wp.getLatitude(), wp.getLongitude()});
        }
        points.add(new double[]{ride.getDestinationLat(), ride.getDestinationLng()});
        try {
            return objectMapper.writeValueAsString(points);
        } catch (JsonProcessingException ex) {
            return "[]";
        }
    }

    private String formatVehicleSummary(DriverProfile dp) {
        if (dp == null) return "";
        return String.format("%s %s (%s · %s)",
                dp.getVehicleMake(), dp.getVehicleModel(), dp.getVehicleColor(), dp.getPlateNumber());
    }
}
