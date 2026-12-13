package edu.cit.byahero.service;

import edu.cit.byahero.dto.BookingDto;
import edu.cit.byahero.dto.CreateBookingRequest;
import edu.cit.byahero.dto.PagedResponse;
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

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class BookingService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final RideRepository rideRepository;
    private final WaypointRepository waypointRepository;
    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final SmsNotificationRepository smsNotificationRepository;
    private final SmsDispatchService smsDispatchService;

    public BookingService(
            BookingRepository bookingRepository,
            RideRepository rideRepository,
            WaypointRepository waypointRepository,
            UserRepository userRepository,
            DriverProfileRepository driverProfileRepository,
            SmsNotificationRepository smsNotificationRepository,
            SmsDispatchService smsDispatchService) {
        this.bookingRepository = bookingRepository;
        this.rideRepository = rideRepository;
        this.waypointRepository = waypointRepository;
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.smsNotificationRepository = smsNotificationRepository;
        this.smsDispatchService = smsDispatchService;
    }

    /**
     * Requests a seat reservation with database row-level locking (SELECT ... FOR UPDATE) per SRS FR-4.2.
     */
    @Transactional
    public BookingDto requestBooking(UUID passengerId, CreateBookingRequest request) {
        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new ResourceNotFoundException("Passenger account not found."));

        // Acquire PESSIMISTIC_WRITE row lock on the Ride record to prevent concurrent overbooking
        Ride ride = rideRepository.findByIdForUpdate(request.getRideId())
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));

        if (ride.getDriver().getId().equals(passengerId)) {
            throw new ValidationException(
                    "Drivers cannot book seats on their own ride.",
                    Map.of("rideId", "Cannot reserve a seat on your own scheduled ride."));
        }

        if (ride.getStatus() != RideStatus.SCHEDULED && ride.getStatus() != RideStatus.DEPARTING_SOON) {
            throw new ConflictException("This ride is no longer accepting seat reservations (" + ride.getStatus() + ").");
        }

        boolean alreadyBooked = bookingRepository.existsByRideIdAndPassengerIdAndStatusIn(
                ride.getId(), passengerId, List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
        if (alreadyBooked) {
            throw new ConflictException("You already have an active seat request on this ride.");
        }

        Waypoint waypoint = waypointRepository.findByIdAndRideId(request.getWaypointId(), ride.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected pickup waypoint was not found on this ride."));

        if (ride.getAvailableSeats() < request.getSeatsReserved()) {
            throw new ValidationException(
                    "Not enough seats available on this ride.",
                    Map.of("seatsReserved", "Only " + ride.getAvailableSeats() + " seat(s) remaining."));
        }

        // Atomic seat deduction inside the locked transaction
        ride.setAvailableSeats(ride.getAvailableSeats() - request.getSeatsReserved());
        rideRepository.save(ride);

        Booking booking = new Booking();
        booking.setRide(ride);
        booking.setPassenger(passenger);
        booking.setWaypoint(waypoint);
        booking.setSeatsReserved(request.getSeatsReserved());
        booking.setStatus(BookingStatus.PENDING);

        Booking saved = bookingRepository.save(booking);
        DriverProfile dp = driverProfileRepository.findByUserId(ride.getDriver().getId()).orElse(null);
        return BookingDto.fromEntity(saved, true, formatVehicleSummary(dp));
    }

    @Transactional
    public BookingDto respondToBooking(UUID driverId, UUID bookingId, boolean accept) {
        Booking lookup = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        // Consistent global lock order: Ride -> Booking to prevent lock-order inversion
        Ride ride = rideRepository.findByIdForUpdate(lookup.getRide().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        if (!ride.getDriver().getId().equals(driverId)) {
            throw new AccessDeniedException("You do not have permission to manage bookings for this ride.");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ConflictException("Only PENDING booking requests can be accepted or declined.");
        }

        if (accept) {
            booking.setStatus(BookingStatus.CONFIRMED);
            booking.setBoardingCode(generateFourDigitCode());
            Booking saved = bookingRepository.save(booking);
            smsDispatchService.sendBookingConfirmedAlert(saved);
            DriverProfile dp = driverProfileRepository.findByUserId(driverId).orElse(null);
            return BookingDto.fromEntity(saved, false, formatVehicleSummary(dp));
        } else {
            booking.setStatus(BookingStatus.DECLINED);
            ride.setAvailableSeats(Math.min(ride.getTotalSeats(), ride.getAvailableSeats() + booking.getSeatsReserved()));
            rideRepository.save(ride);
            Booking saved = bookingRepository.save(booking);
            DriverProfile dp = driverProfileRepository.findByUserId(driverId).orElse(null);
            return BookingDto.fromEntity(saved, false, formatVehicleSummary(dp));
        }
    }

    @Transactional
    public BookingDto cancelBooking(UUID passengerId, UUID bookingId) {
        Booking lookup = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        // Consistent global lock order: Ride -> Booking
        Ride ride = rideRepository.findByIdForUpdate(lookup.getRide().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found."));
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        if (!booking.getPassenger().getId().equals(passengerId)) {
            throw new AccessDeniedException("You do not have permission to cancel another user's booking.");
        }

        if (booking.getStatus() != BookingStatus.PENDING && booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ConflictException("This booking is already " + booking.getStatus() + ".");
        }

        if (ride.getStatus() == RideStatus.COMPLETED || ride.getStatus() == RideStatus.CANCELLED) {
            throw new ConflictException("Cannot cancel a booking for a completed or cancelled ride.");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        ride.setAvailableSeats(Math.min(ride.getTotalSeats(), ride.getAvailableSeats() + booking.getSeatsReserved()));
        rideRepository.save(ride);

        Booking saved = bookingRepository.save(booking);
        DriverProfile dp = driverProfileRepository.findByUserId(ride.getDriver().getId()).orElse(null);
        return BookingDto.fromEntity(saved, true, formatVehicleSummary(dp));
    }

    @Transactional(readOnly = true)
    public PagedResponse<BookingDto> getPassengerBookings(UUID passengerId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<Booking> bookingPage = bookingRepository.findByPassengerIdOrderByCreatedAtDesc(
                passengerId, PageRequest.of(safePage, safeSize));
        Page<BookingDto> dtoPage = bookingPage.map(b -> {
            DriverProfile dp = driverProfileRepository.findByUserId(b.getRide().getDriver().getId()).orElse(null);
            return BookingDto.fromEntity(b, true, formatVehicleSummary(dp));
        });
        return PagedResponse.fromPage(dtoPage);
    }

    @Transactional(readOnly = true)
    public PagedResponse<SmsNotificationDto> getPassengerSmsInbox(UUID passengerId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<SmsNotification> smsPage = smsNotificationRepository.findByRecipientIdOrderByCreatedAtDesc(
                passengerId, PageRequest.of(safePage, safeSize));
        return PagedResponse.fromPage(smsPage.map(SmsNotificationDto::fromEntity));
    }

    private String generateFourDigitCode() {
        int number = 1000 + SECURE_RANDOM.nextInt(9000);
        return String.valueOf(number);
    }

    private String formatVehicleSummary(DriverProfile dp) {
        if (dp == null) return "";
        return String.format("%s %s (%s · %s)",
                dp.getVehicleMake(), dp.getVehicleModel(), dp.getVehicleColor(), dp.getPlateNumber());
    }
}
