package edu.cit.byahero.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public class CreateBookingRequest {

    @NotNull(message = "Ride ID is required.")
    private UUID rideId;

    @NotNull(message = "Pickup waypoint is required.")
    private UUID waypointId;

    @Min(value = 1, message = "You must reserve at least 1 seat.")
    @Max(value = 8, message = "Cannot reserve more than 8 seats.")
    private int seatsReserved = 1;

    public UUID getRideId() {
        return rideId;
    }

    public void setRideId(UUID rideId) {
        this.rideId = rideId;
    }

    public UUID getWaypointId() {
        return waypointId;
    }

    public void setWaypointId(UUID waypointId) {
        this.waypointId = waypointId;
    }

    public int getSeatsReserved() {
        return seatsReserved;
    }

    public void setSeatsReserved(int seatsReserved) {
        this.seatsReserved = seatsReserved;
    }
}
