package edu.cit.byahero.repository;

import edu.cit.byahero.entity.SmsNotification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SmsNotificationRepository extends JpaRepository<SmsNotification, UUID> {
    Page<SmsNotification> findByRecipientIdOrderByCreatedAtDesc(UUID recipientId, Pageable pageable);
    List<SmsNotification> findByRideIdOrderByCreatedAtDesc(UUID rideId);
}
