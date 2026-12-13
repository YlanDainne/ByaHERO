package edu.cit.byahero.dto;

import edu.cit.byahero.entity.Booking;
import edu.cit.byahero.entity.BookingStatus;
import edu.cit.byahero.entity.RideStatus;
import java.time.Instant;
import java.util.UUID;

public record BookingDto(
        UUID id,
        UUID rideId,
        UUID passengerId,
        String passengerName,
        String passengerPhone,
        UUID waypointId,
        String waypointName,
        double waypointLat,
        double waypointLng,
        Instant waypointEstimatedArrival,
        int seatsReserved,
        BookingStatus status,
        String boardingCode,
        boolean boarded,
        Instant createdAt,
        String originName,
        String destinationCampus,
        Instant departureTime,
        RideStatus rideStatus,
        String driverName,
        String driverPhone,
        String vehicleSummary
) {
    public static BookingDto fromEntity(Booking booking, boolean includeBoardingCode, String vehicleSummary) {
        return new BookingDto(
                booking.getId(),
                booking.getRide().getId(),
                booking.getPassenger().getId(),
                booking.getPassenger().getFullName(),
                booking.getPassenger().getPhoneNumber(),
                booking.getWaypoint().getId(),
                booking.getWaypoint().getStopName(),
                booking.getWaypoint().getLatitude(),
                booking.getWaypoint().getLongitude(),
                booking.getWaypoint().getEstimatedArrival(),
                booking.getSeatsReserved(),
                booking.getStatus(),
                includeBoardingCode ? booking.getBoardingCode() : null,
                booking.isBoarded(),
                booking.getCreatedAt(),
                booking.getRide().getOriginName(),
                booking.getRide().getDestinationCampus(),
                booking.getRide().getDepartureTime(),
                booking.getRide().getStatus(),
                booking.getRide().getDriver().getFullName(),
                booking.getRide().getDriver().getPhoneNumber(),
                vehicleSummary
        );
    }
}
