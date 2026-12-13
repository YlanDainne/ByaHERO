package edu.cit.byahero.dto;

import edu.cit.byahero.entity.Waypoint;
import java.time.Instant;
import java.util.UUID;

public record WaypointDto(
        UUID id,
        String stopName,
        double latitude,
        double longitude,
        int stopOrder,
        Instant estimatedArrival
) {
    public static WaypointDto fromEntity(Waypoint waypoint) {
        return new WaypointDto(
                waypoint.getId(),
                waypoint.getStopName(),
                waypoint.getLatitude(),
                waypoint.getLongitude(),
                waypoint.getStopOrder(),
                waypoint.getEstimatedArrival()
        );
    }
}
