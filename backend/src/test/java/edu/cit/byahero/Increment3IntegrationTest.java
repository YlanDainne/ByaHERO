package edu.cit.byahero;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Increment3IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullCarpoolLifecycleAtomicBookingAndSmsBoardingFlow() throws Exception {
        // 1. Register a Driver (starts PENDING)
        MvcResult driverReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("institutionalEmail", "inc3.driver@cit.edu"),
                                Map.entry("password", "DriverPass123!"),
                                Map.entry("fullName", "Carlos Driver"),
                                Map.entry("phoneNumber", "09175550001"),
                                Map.entry("role", "DRIVER"),
                                Map.entry("licenseNumber", "G01-23-777888"),
                                Map.entry("orCrNumber", "ORCR-556677"),
                                Map.entry("plateNumber", "CEB 4321"),
                                Map.entry("vehicleMake", "Honda"),
                                Map.entry("vehicleModel", "City"),
                                Map.entry("vehicleColor", "White")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie driverCookie = driverReg.getResponse().getCookie("byahero_auth");
        String driverProfileId = objectMapper.readTree(driverReg.getResponse().getContentAsString())
                .get("driverProfile").get("id").asText();

        Map<String, Object> ridePayload = Map.ofEntries(
                Map.entry("originName", "Cebu IT Park (Lahug)"),
                Map.entry("originLat", 10.3304),
                Map.entry("originLng", 123.9061),
                Map.entry("destinationCampus", "CIT-U Main Gate (N. Bacalso Ave)"),
                Map.entry("destinationLat", 10.2945),
                Map.entry("destinationLng", 123.8811),
                Map.entry("departureTime", Instant.now().plus(2, ChronoUnit.HOURS).toString()),
                Map.entry("totalSeats", 3),
                Map.entry("vehicleType", "Sedan"),
                Map.entry("travelGuidelines", "No smoking inside vehicle"),
                Map.entry("estimatedDurationMinutes", 25),
                Map.entry("waypoints", List.of(
                        Map.of("stopName", "Ayala Center Cebu", "latitude", 10.3173, "longitude", 123.9056),
                        Map.of("stopName", "Fuente Osmeña Circle", "latitude", 10.3103, "longitude", 123.8935)
                ))
        );

        // 2. PENDING driver cannot publish ride (FR-1.3 -> 403 Forbidden)
        mockMvc.perform(post("/api/rides")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ridePayload)))
                .andExpect(status().isForbidden());

        // 3. Admin verifies the driver
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@cit.edu",
                                "password", "ByaHeroAdmin!2026"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Cookie adminCookie = adminLogin.getResponse().getCookie("byahero_auth");

        mockMvc.perform(patch("/api/admin/drivers/" + driverProfileId + "/verification")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "VERIFIED"))))
                .andExpect(status().isOk());

        // 4. VERIFIED driver publishes ride
        MvcResult createRideRes = mockMvc.perform(post("/api/rides")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ridePayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.availableSeats").value(3))
                .andExpect(jsonPath("$.waypoints.length()").value(2))
                .andReturn();

        JsonNode rideJson = objectMapper.readTree(createRideRes.getResponse().getContentAsString());
        String rideId = rideJson.get("id").asText();
        String firstWaypointId = rideJson.get("waypoints").get(0).get("id").asText();

        // 5. Register Passenger and search rides with filters
        MvcResult passReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "inc3.passenger@cit.edu",
                                "password", "PassPass123!",
                                "fullName", "Elena Passenger",
                                "phoneNumber", "09175550002",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie passengerCookie = passReg.getResponse().getCookie("byahero_auth");

        mockMvc.perform(get("/api/rides")
                        .cookie(passengerCookie)
                        .param("vehicleType", "Sedan")
                        .param("minSeats", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(rideId));

        // 6. Overbooking rejected (requesting 4 seats when only 3 available)
        mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", firstWaypointId,
                                "seatsReserved", 4
                        ))))
                .andExpect(status().isBadRequest());

        // 7. Reserve 2 seats atomically -> availableSeats becomes 1
        MvcResult bookingRes = mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", firstWaypointId,
                                "seatsReserved", 2
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        String bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString())
                .get("id").asText();

        mockMvc.perform(get("/api/rides").cookie(passengerCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].availableSeats").value(1));

        // 8. Driver confirms booking -> generates 4-digit boarding code and SMS alert
        mockMvc.perform(patch("/api/bookings/" + bookingId + "/respond")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accept", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        MvcResult myBookingsRes = mockMvc.perform(get("/api/bookings/my").cookie(passengerCookie))
                .andExpect(status().isOk())
                .andReturn();
        String boardingCode = objectMapper.readTree(myBookingsRes.getResponse().getContentAsString())
                .get("content").get(0).get("boardingCode").asText();
        assertThat(boardingCode).matches("\\d{4}");

        // 9. Driver transitions ride lifecycle and validates boarding code
        mockMvc.perform(patch("/api/rides/" + rideId + "/status")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "DEPARTING_SOON"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DEPARTING_SOON"));

        // Wrong boarding code rejected
        mockMvc.perform(post("/api/rides/" + rideId + "/bookings/" + bookingId + "/verify-boarding")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("boardingCode", "0000"))))
                .andExpect(status().isBadRequest());

        // Correct boarding code succeeds
        mockMvc.perform(post("/api/rides/" + rideId + "/bookings/" + bookingId + "/verify-boarding")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("boardingCode", boardingCode))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.boarded").value(true));

        // Complete lifecycle
        for (String nextState : List.of("EN_ROUTE", "ARRIVED", "COMPLETED")) {
            mockMvc.perform(patch("/api/rides/" + rideId + "/status")
                            .cookie(driverCookie)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("status", nextState))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(nextState));
        }

        // Passenger SMS inbox contains confirmation + 15m departure + arrival alerts (3 total)
        mockMvc.perform(get("/api/bookings/sms").cookie(passengerCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(3));
    }

    @Test
    void cancellationRestoresReservedSeatsAtomically() throws Exception {
        // Register & verify driver
        MvcResult driverReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("institutionalEmail", "cancel.driver@cit.edu"),
                                Map.entry("password", "DriverPass123!"),
                                Map.entry("fullName", "Cancel Test Driver"),
                                Map.entry("phoneNumber", "09176660001"),
                                Map.entry("role", "DRIVER"),
                                Map.entry("licenseNumber", "G01-23-999111"),
                                Map.entry("orCrNumber", "ORCR-112233"),
                                Map.entry("plateNumber", "CEB 9988"),
                                Map.entry("vehicleMake", "Toyota"),
                                Map.entry("vehicleModel", "Wigo"),
                                Map.entry("vehicleColor", "Red")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie driverCookie = driverReg.getResponse().getCookie("byahero_auth");
        String dpId = objectMapper.readTree(driverReg.getResponse().getContentAsString())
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

        MvcResult rideRes = mockMvc.perform(post("/api/rides")
                        .cookie(driverCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("originName", "SM City Cebu"),
                                Map.entry("originLat", 10.3119),
                                Map.entry("originLng", 123.9182),
                                Map.entry("destinationCampus", "CIT-U Back Gate (Tres de Abril)"),
                                Map.entry("destinationLat", 10.2962),
                                Map.entry("destinationLng", 123.8798),
                                Map.entry("departureTime", Instant.now().plus(3, ChronoUnit.HOURS).toString()),
                                Map.entry("totalSeats", 2),
                                Map.entry("vehicleType", "Hatchback"),
                                Map.entry("estimatedDurationMinutes", 20),
                                Map.entry("waypoints", List.of(
                                        Map.of("stopName", "Colon Street", "latitude", 10.2968, "longitude", 123.8984)
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode rideNode = objectMapper.readTree(rideRes.getResponse().getContentAsString());
        String rideId = rideNode.get("id").asText();
        String wpId = rideNode.get("waypoints").get(0).get("id").asText();

        Cookie passengerCookie = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "cancel.pass@cit.edu",
                                "password", "PassPass123!",
                                "fullName", "Cancel Test Passenger",
                                "phoneNumber", "09176660002",
                                "role", "PASSENGER"
                        ))))
                .andReturn().getResponse().getCookie("byahero_auth");

        MvcResult bookRes = mockMvc.perform(post("/api/bookings")
                        .cookie(passengerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rideId", rideId,
                                "waypointId", wpId,
                                "seatsReserved", 2
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String bookingId = objectMapper.readTree(bookRes.getResponse().getContentAsString())
                .get("id").asText();

        // Cancel booking -> releases 2 seats back
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel").cookie(passengerCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/rides")
                        .cookie(passengerCookie)
                        .param("query", "SM City Cebu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].availableSeats").value(2));
    }
}
