package edu.cit.byahero.repository;

import edu.cit.byahero.entity.DriverProfile;
import edu.cit.byahero.entity.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DriverProfileRepository extends JpaRepository<DriverProfile, UUID> {
    Optional<DriverProfile> findByUserId(UUID userId);
    long countByVerificationStatus(VerificationStatus status);

    @EntityGraph(attributePaths = "user")
    List<DriverProfile> findAllByOrderBySubmittedAtDesc();

    @EntityGraph(attributePaths = "user")
    Page<DriverProfile> findAllByOrderBySubmittedAtDesc(Pageable pageable);
}
