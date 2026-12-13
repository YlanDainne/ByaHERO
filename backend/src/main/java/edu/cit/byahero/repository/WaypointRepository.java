package edu.cit.byahero.repository;

import edu.cit.byahero.entity.Waypoint;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface WaypointRepository extends JpaRepository<Waypoint, UUID> {
    Optional<Waypoint> findByIdAndRideId(UUID id, UUID rideId);
}
