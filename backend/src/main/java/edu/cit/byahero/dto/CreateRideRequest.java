package edu.cit.byahero.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public class CreateRideRequest {

    @NotBlank(message = "Origin name is required.")
    @Size(max = 180, message = "Origin name cannot exceed 180 characters.")
    private String originName;

    @NotNull(message = "Origin latitude is required.")
    @DecimalMin(value = "-90.0", message = "Origin latitude must be >= -90.")
    @DecimalMax(value = "90.0", message = "Origin latitude must be <= 90.")
    private Double originLat;

    @NotNull(message = "Origin longitude is required.")
    @DecimalMin(value = "-180.0", message = "Origin longitude must be >= -180.")
    @DecimalMax(value = "180.0", message = "Origin longitude must be <= 180.")
    private Double originLng;

    @NotBlank(message = "Destination campus gate is required.")
    @Size(max = 160, message = "Destination campus gate cannot exceed 160 characters.")
    private String destinationCampus;

    @NotNull(message = "Destination latitude is required.")
    @DecimalMin(value = "-90.0", message = "Destination latitude must be >= -90.")
    @DecimalMax(value = "90.0", message = "Destination latitude must be <= 90.")
    private Double destinationLat;

    @NotNull(message = "Destination longitude is required.")
    @DecimalMin(value = "-180.0", message = "Destination longitude must be >= -180.")
    @DecimalMax(value = "180.0", message = "Destination longitude must be <= 180.")
    private Double destinationLng;

    @NotNull(message = "Departure time is required.")
    @Future(message = "Departure date and time must be in the future.")
    private Instant departureTime;

    @Min(value = 1, message = "Available seats must be at least 1.")
    @Max(value = 8, message = "Available seats cannot exceed 8.")
    private int totalSeats;

    @NotBlank(message = "Vehicle type is required.")
    @Size(max = 40, message = "Vehicle type cannot exceed 40 characters.")
    private String vehicleType;

    @Size(max = 500, message = "Travel guidelines cannot exceed 500 characters.")
    private String travelGuidelines;

    @Min(value = 1, message = "Estimated duration must be at least 1 minute.")
    @Max(value = 600, message = "Estimated duration cannot exceed 600 minutes.")
    private int estimatedDurationMinutes = 30;

    @Size(max = 100000, message = "Route polyline payload is too large.")
    private String routePolyline;

    @NotEmpty(message = "At least one pickup waypoint is required.")
    @Size(max = 15, message = "Cannot exceed 15 pickup waypoints per ride.")
    @Valid
    private List<WaypointInput> waypoints;

    public static class WaypointInput {
        @NotBlank(message = "Waypoint name is required.")
        @Size(max = 180, message = "Waypoint name cannot exceed 180 characters.")
        private String stopName;

        @NotNull(message = "Waypoint latitude is required.")
        @DecimalMin(value = "-90.0", message = "Waypoint latitude must be >= -90.")
        @DecimalMax(value = "90.0", message = "Waypoint latitude must be <= 90.")
        private Double latitude;

        @NotNull(message = "Waypoint longitude is required.")
        @DecimalMin(value = "-180.0", message = "Waypoint longitude must be >= -180.")
        @DecimalMax(value = "180.0", message = "Waypoint longitude must be <= 180.")
        private Double longitude;

        private Instant estimatedArrival;

        public String getStopName() {
            return stopName;
        }

        public void setStopName(String stopName) {
            this.stopName = stopName;
        }

        public Double getLatitude() {
            return latitude;
        }

        public void setLatitude(Double latitude) {
            this.latitude = latitude;
        }

        public Double getLongitude() {
            return longitude;
        }

        public void setLongitude(Double longitude) {
            this.longitude = longitude;
        }

        public Instant getEstimatedArrival() {
            return estimatedArrival;
        }

        public void setEstimatedArrival(Instant estimatedArrival) {
            this.estimatedArrival = estimatedArrival;
        }
    }

    public String getOriginName() {
        return originName;
    }

    public void setOriginName(String originName) {
        this.originName = originName;
    }

    public Double getOriginLat() {
        return originLat;
    }

    public void setOriginLat(Double originLat) {
        this.originLat = originLat;
    }

    public Double getOriginLng() {
        return originLng;
    }

    public void setOriginLng(Double originLng) {
        this.originLng = originLng;
    }

    public String getDestinationCampus() {
        return destinationCampus;
    }

    public void setDestinationCampus(String destinationCampus) {
        this.destinationCampus = destinationCampus;
    }

    public Double getDestinationLat() {
        return destinationLat;
    }

    public void setDestinationLat(Double destinationLat) {
        this.destinationLat = destinationLat;
    }

    public Double getDestinationLng() {
        return destinationLng;
    }

    public void setDestinationLng(Double destinationLng) {
        this.destinationLng = destinationLng;
    }

    public Instant getDepartureTime() {
        return departureTime;
    }

    public void setDepartureTime(Instant departureTime) {
        this.departureTime = departureTime;
    }

    public int getTotalSeats() {
        return totalSeats;
    }

    public void setTotalSeats(int totalSeats) {
        this.totalSeats = totalSeats;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }

    public String getTravelGuidelines() {
        return travelGuidelines;
    }

    public void setTravelGuidelines(String travelGuidelines) {
        this.travelGuidelines = travelGuidelines;
    }

    public int getEstimatedDurationMinutes() {
        return estimatedDurationMinutes;
    }

    public void setEstimatedDurationMinutes(int estimatedDurationMinutes) {
        this.estimatedDurationMinutes = estimatedDurationMinutes;
    }

    public String getRoutePolyline() {
        return routePolyline;
    }

    public void setRoutePolyline(String routePolyline) {
        this.routePolyline = routePolyline;
    }

    public List<WaypointInput> getWaypoints() {
        return waypoints;
    }

    public void setWaypoints(List<WaypointInput> waypoints) {
        this.waypoints = waypoints;
    }
}
