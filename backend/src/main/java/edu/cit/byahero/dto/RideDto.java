package edu.cit.byahero.dto;

import edu.cit.byahero.entity.DriverProfile;
import edu.cit.byahero.entity.Ride;
import edu.cit.byahero.entity.RideStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record RideDto(
        UUID id,
        UUID driverId,
        String driverName,
        String driverPhone,
        String driverVerificationStatus,
        long driverCompletedTrips,
        String vehicleMake,
        String vehicleModel,
        String vehicleColor,
        String plateNumber,
        String vehicleType,
        String originName,
        double originLat,
        double originLng,
        String destinationCampus,
        double destinationLat,
        double destinationLng,
        Instant departureTime,
        int totalSeats,
        int availableSeats,
        String travelGuidelines,
        int estimatedDurationMinutes,
        String routePolyline,
        RideStatus status,
        Instant createdAt,
        List<WaypointDto> waypoints,
        List<BookingDto> bookings
) {
    public static RideDto fromEntity(
            Ride ride,
            DriverProfile driverProfile,
            long driverCompletedTrips,
            List<BookingDto> bookings) {
        return fromEntity(ride, driverProfile, driverCompletedTrips, bookings, true);
    }

    public static RideDto fromEntity(
            Ride ride,
            DriverProfile driverProfile,
            long driverCompletedTrips,
            List<BookingDto> bookings,
            boolean includeDriverPhone) {
        List<WaypointDto> waypointDtos = ride.getWaypoints().stream()
                .map(WaypointDto::fromEntity)
                .toList();

        return new RideDto(
                ride.getId(),
                ride.getDriver().getId(),
                ride.getDriver().getFullName(),
                includeDriverPhone ? ride.getDriver().getPhoneNumber() : null,
                driverProfile != null ? driverProfile.getVerificationStatus().name() : "PENDING",
                driverCompletedTrips,
                driverProfile != null ? driverProfile.getVehicleMake() : "",
                driverProfile != null ? driverProfile.getVehicleModel() : "",
                driverProfile != null ? driverProfile.getVehicleColor() : "",
                driverProfile != null ? driverProfile.getPlateNumber() : "",
                ride.getVehicleType(),
                ride.getOriginName(),
                ride.getOriginLat(),
                ride.getOriginLng(),
                ride.getDestinationCampus(),
                ride.getDestinationLat(),
                ride.getDestinationLng(),
                ride.getDepartureTime(),
                ride.getTotalSeats(),
                ride.getAvailableSeats(),
                ride.getTravelGuidelines(),
                ride.getEstimatedDurationMinutes(),
                ride.getRoutePolyline(),
                ride.getStatus(),
                ride.getCreatedAt(),
                waypointDtos,
                bookings
        );
    }
}
