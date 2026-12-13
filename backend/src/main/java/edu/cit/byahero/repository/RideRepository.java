package edu.cit.byahero.repository;

import edu.cit.byahero.entity.Ride;
import edu.cit.byahero.entity.RideStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RideRepository extends JpaRepository<Ride, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Ride r WHERE r.id = :id")
    Optional<Ride> findByIdForUpdate(@Param("id") UUID id);

    @EntityGraph(attributePaths = {"driver", "waypoints"})
    Page<Ride> findByDriverIdOrderByDepartureTimeDesc(UUID driverId, Pageable pageable);

    @EntityGraph(attributePaths = {"driver", "waypoints"})
    List<Ride> findByStatusInOrderByDepartureTimeAsc(List<RideStatus> statuses);

    long countByDriverIdAndStatus(UUID driverId, RideStatus status);

    long countByDriverIdAndStatusIn(UUID driverId, List<RideStatus> statuses);

    long countByStatusIn(List<RideStatus> statuses);
}
