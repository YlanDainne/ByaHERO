package edu.cit.byahero.repository;

import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByInstitutionalEmailIgnoreCase(String institutionalEmail);
    boolean existsByInstitutionalEmailIgnoreCase(String institutionalEmail);
    long countByRole(UserRole role);
    List<User> findAllByOrderByCreatedAtDesc();
    Page<User> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
