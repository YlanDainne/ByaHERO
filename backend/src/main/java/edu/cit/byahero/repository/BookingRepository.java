package edu.cit.byahero.repository;

import edu.cit.byahero.entity.Booking;
import edu.cit.byahero.entity.BookingStatus;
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

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") UUID id);

    @EntityGraph(attributePaths = {"ride", "ride.driver", "waypoint", "passenger"})
    List<Booking> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId);

    @EntityGraph(attributePaths = {"ride", "ride.driver", "waypoint", "passenger"})
    Page<Booking> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId, Pageable pageable);

    @EntityGraph(attributePaths = {"passenger", "waypoint"})
    List<Booking> findByRideIdOrderByCreatedAtDesc(UUID rideId);

    @EntityGraph(attributePaths = {"passenger", "waypoint"})
    List<Booking> findByRideIdAndStatusIn(UUID rideId, List<BookingStatus> statuses);

    boolean existsByRideIdAndPassengerIdAndStatusIn(UUID rideId, UUID passengerId, List<BookingStatus> statuses);

    long countByPassengerIdAndStatusIn(UUID passengerId, List<BookingStatus> statuses);

    long countByPassengerIdAndStatus(UUID passengerId, BookingStatus status);

    long countByRideDriverIdAndStatus(UUID driverId, BookingStatus status);
}
