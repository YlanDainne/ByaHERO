package edu.cit.byahero.service;

import edu.cit.byahero.entity.Booking;
import edu.cit.byahero.entity.Ride;
import edu.cit.byahero.entity.SmsNotification;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.repository.SmsNotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Dispatches automated SMS alerts via Semaphore (when configured) and records delivery logs.
 */
@Service
public class SmsDispatchService {

    private static final Logger log = LoggerFactory.getLogger(SmsDispatchService.class);

    private final SmsNotificationRepository smsRepository;
    private final String semaphoreApiKey;
    private final String senderName;
    private final String semaphoreUrl;
    private RestClient restClient;

    public SmsDispatchService(
            SmsNotificationRepository smsRepository,
            @Value("${app.sms.semaphore-api-key:}") String semaphoreApiKey,
            @Value("${app.sms.sender-name:ByaHERO}") String senderName,
            @Value("${app.sms.semaphore-url:https://api.semaphore.co/api/v4/messages}") String semaphoreUrl) {
        this.smsRepository = smsRepository;
        this.semaphoreApiKey = semaphoreApiKey == null ? "" : semaphoreApiKey.trim();
        this.senderName = senderName;
        this.semaphoreUrl = semaphoreUrl;
    }

    private RestClient getRestClient() {
        if (restClient == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(3000);
            factory.setReadTimeout(3000);
            restClient = RestClient.builder().requestFactory(factory).build();
        }
        return restClient;
    }

    public SmsNotification sendAlert(Ride ride, User recipient, String triggerEvent, String message) {
        String status = dispatchViaGateway(recipient.getPhoneNumber(), message);

        SmsNotification notification = new SmsNotification();
        notification.setRide(ride);
        notification.setRecipient(recipient);
        notification.setRecipientPhone(recipient.getPhoneNumber());
        notification.setTriggerEvent(triggerEvent);
        notification.setMessage(message);
        notification.setDeliveryStatus(status);

        log.info("SMS [{}] to {} ({}): {}", status, recipient.getPhoneNumber(), triggerEvent, message);
        return smsRepository.save(notification);
    }

    public void sendBookingConfirmedAlert(Booking booking) {
        String msg = String.format(
                "ByaHERO: Seat confirmed (%d seat/s) for %s -> %s. Pickup at %s. Your 4-digit boarding code is %s.",
                booking.getSeatsReserved(),
                booking.getRide().getOriginName(),
                booking.getRide().getDestinationCampus(),
                booking.getWaypoint().getStopName(),
                booking.getBoardingCode()
        );
        sendAlert(booking.getRide(), booking.getPassenger(), "BOOKING_CONFIRMED", msg);
    }

    public void sendDepartingSoonAlert(Booking booking) {
        String msg = String.format(
                "ByaHERO Alert: Your driver %s is ~15 minutes from %s (heading to %s). Keep boarding code %s ready.",
                booking.getRide().getDriver().getFullName(),
                booking.getWaypoint().getStopName(),
                booking.getRide().getDestinationCampus(),
                booking.getBoardingCode()
        );
        sendAlert(booking.getRide(), booking.getPassenger(), "DEPARTING_SOON_15M", msg);
    }

    public void sendArrivedAtWaypointAlert(Booking booking) {
        String msg = String.format(
                "ByaHERO Arrival: Driver %s has arrived near your pickup corridor for %s. Present boarding code %s.",
                booking.getRide().getDriver().getFullName(),
                booking.getWaypoint().getStopName(),
                booking.getBoardingCode()
        );
        sendAlert(booking.getRide(), booking.getPassenger(), "ARRIVED_AT_WAYPOINT", msg);
    }

    private String dispatchViaGateway(String phoneNumber, String message) {
        if (semaphoreApiKey.isEmpty()) {
            return "LOGGED_DEMO";
        }

        // Exponential backoff retry (up to 2 retries per SRS Section 4 reliability)
        long backoffMs = 300L;
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                getRestClient().post()
                        .uri(semaphoreUrl)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of(
                                "apikey", semaphoreApiKey,
                                "number", phoneNumber,
                                "message", message,
                                "sendername", senderName
                        ))
                        .retrieve()
                        .toBodilessEntity();
                return "SENT";
            } catch (Exception ex) {
                log.warn("Semaphore SMS attempt {} failed for {}: {}", attempt, phoneNumber, ex.getMessage());
                if (attempt < 3) {
                    try {
                        Thread.sleep(backoffMs);
                        backoffMs *= 2;
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return "FAILED";
                    }
                }
            }
        }
        return "FAILED";
    }
}
