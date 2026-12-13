package edu.cit.byahero;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.cit.byahero.dto.RoutePreviewDtos.CoordinatePoint;
import edu.cit.byahero.dto.RoutePreviewDtos.RoutePreviewResponse;
import edu.cit.byahero.entity.Ride;
import edu.cit.byahero.entity.SmsNotification;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.repository.RideRepository;
import edu.cit.byahero.repository.SmsNotificationRepository;
import edu.cit.byahero.repository.UserRepository;
import edu.cit.byahero.service.RoutingService;
import edu.cit.byahero.service.SmsDispatchService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HardeningIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RideRepository rideRepository;

    @Autowired
    private SmsNotificationRepository smsNotificationRepository;

    private Cookie registerAndVerifyDriver(String email, String plate) throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("institutionalEmail", email),
                                Map.entry("password", "HardPass123!"),
                                Map.entry("fullName", "Hardened Driver"),
                                Map.entry("phoneNumber", "09178880001"),
                                Map.entry("role", "DRIVER"),
                                Map.entry("licenseNumber", "G01-24-112233"),
                                Map.entry("orCrNumber", "ORCR-887766"),
                                Map.entry("plateNumber", plate),
                                Map.entry("vehicleMake", "Honda"),
                                Map.entry("vehicleModel", "Civic"),
                                Map.entry("vehicleColor", "Black")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie driverCookie = reg.getResponse().getCookie("byahero_auth");
        String dpId = objectMapper.readTree(reg.getResponse().getContentAsString())
                .get("driverProfile").get("id").asText();

        Cookie adminCookie = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@cit.edu",
                                "password", "ByaHeroAdmin!2026"
                        ))))
                .andReturn().getResponse().getCookie("byahero_auth");

        mockMvc.perform(patch("/api/admin/drivers/" + dpId + "/verification")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "VERIFIED"))))
                .andExpect(status().isOk());

        return driverCookie;
    }

    private Cookie registerPassenger(String email) throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", email,
                                "password", "HardPass123!",
                                "fullName", "Hardened Passenger",
                                "phoneNumber", "09178880002",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return reg.getResponse().getCookie("byahero_auth");
    }

    private JsonNode publishSampleRide(Cookie driverCookie) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/rides")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("originName", "Ayala Center Cebu"),
                                Map.entry("originLat", 10.3173),
                                Map.entry("originLng", 123.9056),
                                Map.entry("destinationCampus", "CIT-U Main Gate (N. Bacalso Ave)"),
                                Map.entry("destinationLat", 10.2945),
                                Map.entry("destinationLng", 123.8811),
                                Map.entry("departureTime", Instant.now().plus(4, ChronoUnit.HOURS).toString()),
                                Map.entry("totalSeats", 3),
                                Map.entry("vehicleType", "Sedan"),
                                Map.entry("estimatedDurationMinutes", 22),
                                Map.entry("waypoints", List.of(
                                        Map.of("stopName", "Fuente Osmeña", "latitude", 10.3103, "longitude", 123.8935)
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString());
    }

    @Test
    void unauthenticatedRequestsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/rides")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/bookings/my")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/routing/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/drivers")).andExpect(status().isUnauthorized());
    }

    @Test
    void invalidPayloadsAndMalformedIdsReturn400WithoutStackTrace() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.invalid.drv@cit.edu", "HRD 1001");

        // Invalid seats (0) and out-of-range latitude (120.0) -> 400
        mockMvc.perform(post("/api/rides")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("originName", "Ayala"),
                                Map.entry("originLat", 120.0),
                                Map.entry("originLng", 123.9),
                                Map.entry("destinationCampus", "CIT-U"),
                                Map.entry("destinationLat", 10.29),
                                Map.entry("destinationLng", 123.88),
                                Map.entry("departureTime", Instant.now().plus(1, ChronoUnit.HOURS).toString()),
                                Map.entry("totalSeats", 0),
                                Map.entry("vehicleType", "Sedan"),
                                Map.entry("estimatedDurationMinutes", 20),
                                Map.entry("waypoints", List.of())
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.originLat").exists())
                .andExpect(jsonPath("$.errors.totalSeats").exists())
                .andExpect(jsonPath("$.trace").doesNotExist());

        // Malformed UUID path variable -> 400
        mockMvc.perform(patch("/api/rides/not-a-valid-uuid/status")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DEPARTING_SOON\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    void pastDepartureDateIsRejectedWith400() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.pastdate.drv@cit.edu", "HRD 1008");

        for (Instant pastTime : List.of(
                Instant.now().minus(1, ChronoUnit.DAYS),
                Instant.now().minus(2, ChronoUnit.MINUTES))) {
            mockMvc.perform(post("/api/rides")
                            .cookie(driverCookie)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.ofEntries(
                                    Map.entry("originName", "Ayala Center Cebu"),
                                    Map.entry("originLat", 10.3173),
                                    Map.entry("originLng", 123.9056),
                                    Map.entry("destinationCampus", "CIT-U Main Gate (N. Bacalso Ave)"),
                                    Map.entry("destinationLat", 10.2945),
                                    Map.entry("destinationLng", 123.8811),
                                    Map.entry("departureTime", pastTime.toString()),
                                    Map.entry("totalSeats", 3),
                                    Map.entry("vehicleType", "Sedan"),
                                    Map.entry("estimatedDurationMinutes", 20),
                                    Map.entry("waypoints", List.of(
                                            Map.of("stopName", "Fuente Osmeña", "latitude", 10.3103, "longitude", 123.8935)
                                    ))
                            ))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.departureTime").exists());
        }
    }

    @Test
    void nonExistentResourceIdsReturn404() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.404.drv@cit.edu", "HRD 1002");
        Cookie passengerCookie = registerPassenger("hard.404.pass@cit.edu");
        UUID randomId = UUID.randomUUID();

        mockMvc.perform(patch("/api/rides/" + randomId + "/status")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DEPARTING_SOON\"}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/bookings/" + randomId + "/cancel")
                        .cookie(passengerCookie))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", randomId,
                                "waypointId", randomId,
                                "seatsReserved", 1
                        ))))
                .andExpect(status().isNotFound());
    }

    @Test
    void crossUserRecordModificationStrictlyForbidden403() throws Exception {
        Cookie driverACookie = registerAndVerifyDriver("hard.drva@cit.edu", "HRD 1003");
        Cookie driverBCookie = registerAndVerifyDriver("hard.drvb@cit.edu", "HRD 1004");
        Cookie passengerACookie = registerPassenger("hard.passa@cit.edu");
        Cookie passengerBCookie = registerPassenger("hard.passb@cit.edu");

        JsonNode ride = publishSampleRide(driverACookie);
        String rideId = ride.get("id").asText();
        String waypointId = ride.get("waypoints").get(0).get("id").asText();

        MvcResult bookingRes = mockMvc.perform(post("/api/bookings")
                        .cookie(passengerACookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", waypointId,
                                "seatsReserved", 1
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString())
                .get("id").asText();

        // Driver B cannot transition Driver A's ride -> 403
        mockMvc.perform(patch("/api/rides/" + rideId + "/status")
                        .cookie(driverBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DEPARTING_SOON\"}"))
                .andExpect(status().isForbidden());

        // Driver B cannot accept/decline Driver A's booking -> 403
        mockMvc.perform(patch("/api/bookings/" + bookingId + "/respond")
                        .cookie(driverBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\":true}"))
                .andExpect(status().isForbidden());

        // Passenger B cannot cancel Passenger A's booking -> 403
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel")
                        .cookie(passengerBCookie))
                .andExpect(status().isForbidden());
    }

    @Test
    void duplicateBookingAndStateConflictsReturn409() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.conf.drv@cit.edu", "HRD 1005");
        Cookie passengerCookie = registerPassenger("hard.conf.pass@cit.edu");

        JsonNode ride = publishSampleRide(driverCookie);
        String rideId = ride.get("id").asText();
        String waypointId = ride.get("waypoints").get(0).get("id").asText();

        // First booking succeeds
        MvcResult bookingRes = mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", waypointId,
                                "seatsReserved", 1
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString())
                .get("id").asText();

        // Double booking on same ride -> 409 Conflict
        mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", waypointId,
                                "seatsReserved", 1
                        ))))
                .andExpect(status().isConflict());

        // Confirm booking once -> 200, confirming again -> 409 Conflict
        mockMvc.perform(patch("/api/bookings/" + bookingId + "/respond")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/bookings/" + bookingId + "/respond")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\":false}"))
                .andExpect(status().isConflict());
    }

    @Test
    void paginationAndPrivacyMaskingEnforcedOnDiscoveryAndAdminEndpoints() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.page.drv@cit.edu", "HRD 1006");
        Cookie passengerCookie = registerPassenger("hard.page.pass@cit.edu");

        publishSampleRide(driverCookie);
        publishSampleRide(driverCookie);

        // Discovery returns paginated shape and hides driverPhone before booking
        mockMvc.perform(get("/api/rides")
                        .cookie(passengerCookie)
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.content[0].driverPhone").doesNotExist());

        // Admin paginated endpoints enforce ADMIN role and return Page metadata
        mockMvc.perform(get("/api/admin/users").cookie(passengerCookie))
                .andExpect(status().isForbidden());

        Cookie adminCookie = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@cit.edu",
                                "password", "ByaHeroAdmin!2026"
                        ))))
                .andReturn().getResponse().getCookie("byahero_auth");

        mockMvc.perform(get("/api/admin/drivers")
                        .cookie(adminCookie)
                        .param("page", "0")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").isNumber());
    }

    @Test
    void externalOsrmFailureFallsBackGracefullyWithoutCrashing() {
        // Point RoutingService at a non-listening local port with tight 500ms timeouts
        RoutingService failingRoutingService = new RoutingService("http://127.0.0.1:19999", 500, 500);

        CoordinatePoint origin = new CoordinatePoint();
        origin.setLat(10.3173);
        origin.setLng(123.9056);

        CoordinatePoint dest = new CoordinatePoint();
        dest.setLat(10.2945);
        dest.setLng(123.8811);

        RoutePreviewResponse response = failingRoutingService.previewRoute(List.of(origin, dest));

        assertThat(response.fallbackUsed()).isTrue();
        assertThat(response.notice()).contains("unavailable");
        assertThat(response.polyline()).hasSize(2);
        assertThat(response.durationMinutes()).isGreaterThanOrEqualTo(8);
    }

    @Test
    void externalSmsGatewayFailureLogsErrorAndPersistsFailedStatusWithoutCrashing() throws Exception {
        Cookie driverCookie = registerAndVerifyDriver("hard.sms.drv@cit.edu", "HRD 1007");
        JsonNode rideNode = publishSampleRide(driverCookie);
        UUID rideId = UUID.fromString(rideNode.get("id").asText());

        Ride ride = rideRepository.findById(rideId).orElseThrow();
        User recipient = userRepository.findByInstitutionalEmailIgnoreCase("hard.sms.drv@cit.edu").orElseThrow();

        // Point SmsDispatchService with an API key at an unreachable endpoint
        SmsDispatchService failingSmsService = new SmsDispatchService(
                smsNotificationRepository,
                "test-api-key",
                "ByaHERO",
                "http://127.0.0.1:19998/api/v4/messages"
        );

        SmsNotification saved = failingSmsService.sendAlert(
                ride,
                recipient,
                "DEPARTING_SOON_15M",
                "Test alert under gateway failure"
        );

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getDeliveryStatus()).isEqualTo("FAILED");
    }
}
