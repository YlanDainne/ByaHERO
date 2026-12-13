package edu.cit.byahero.repository;

import edu.cit.byahero.entity.SmsNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SmsNotificationRepository extends JpaRepository<SmsNotification, UUID> {
    List<SmsNotification> findByRecipientIdOrderByCreatedAtDesc(UUID recipientId);
    List<SmsNotification> findByRideIdOrderByCreatedAtDesc(UUID rideId);
}
