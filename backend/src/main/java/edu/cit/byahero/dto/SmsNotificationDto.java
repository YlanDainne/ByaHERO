package edu.cit.byahero.dto;

import edu.cit.byahero.entity.SmsNotification;
import java.time.Instant;
import java.util.UUID;

public record SmsNotificationDto(
        UUID id,
        UUID rideId,
        String recipientPhone,
        String triggerEvent,
        String message,
        String deliveryStatus,
        Instant createdAt
) {
    public static SmsNotificationDto fromEntity(SmsNotification sms) {
        return new SmsNotificationDto(
                sms.getId(),
                sms.getRide().getId(),
                sms.getRecipientPhone(),
                sms.getTriggerEvent(),
                sms.getMessage(),
                sms.getDeliveryStatus(),
                sms.getCreatedAt()
        );
    }
}
