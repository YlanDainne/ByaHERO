package edu.cit.byahero;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import edu.cit.byahero.repository.DriverProfileRepository;
import edu.cit.byahero.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndRbacIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DriverProfileRepository driverProfileRepository;

    @Test
    void passengerRegistrationLoginLogoutAndRbacFlow() throws Exception {
        Map<String, Object> registerPayload = Map.of(
                "institutionalEmail", "juan.delacruz@cit.edu",
                "password", "SecurePass123!",
                "fullName", "Juan Dela Cruz",
                "phoneNumber", "09171234567",
                "role", "PASSENGER"
        );

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerPayload)))
                .andExpect(status().isCreated())
                .andExpect(cookie().exists("byahero_auth"))
                .andExpect(cookie().httpOnly("byahero_auth", true))
                .andExpect(jsonPath("$.institutionalEmail").value("juan.delacruz@cit.edu"))
                .andExpect(jsonPath("$.role").value("PASSENGER"))
                .andExpect(jsonPath("$.dashboardRoute").value("/passenger/dashboard"))
                .andReturn();

        // Password must be BCrypt hashed in DB
        User saved = userRepository.findByInstitutionalEmailIgnoreCase("juan.delacruz@cit.edu").orElseThrow();
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(saved.getPasswordHash()).isNotEqualTo("SecurePass123!");

        // Duplicate registration must be rejected with 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerPayload)))
                .andExpect(status().isConflict());

        // Login with wrong password returns 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "juan.delacruz@cit.edu",
                                "password", "WrongPassword!"
                        ))))
                .andExpect(status().isUnauthorized());

        // Login with valid credentials sets cookie and works for passenger dashboard
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "juan.delacruz@cit.edu",
                                "password", "SecurePass123!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("byahero_auth"))
                .andReturn();

        Cookie authCookie = loginResult.getResponse().getCookie("byahero_auth");
        assertThat(authCookie).isNotNull();

        // Allowed on passenger dashboard
        mockMvc.perform(get("/api/passenger/dashboard").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("PASSENGER"));

        // Forbidden on driver and admin endpoints (RBAC)
        mockMvc.perform(get("/api/driver/dashboard").cookie(authCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/dashboard").cookie(authCookie))
                .andExpect(status().isForbidden());

        // Unauthenticated request rejected with 401
        mockMvc.perform(get("/api/passenger/dashboard"))
                .andExpect(status().isUnauthorized());

        // Logout clears auth cookie
        mockMvc.perform(post("/api/auth/logout").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge("byahero_auth", 0));
    }

    @Test
    void driverVerificationLifecycleAndAdminRbac() throws Exception {
        // Register a driver
        Map<String, Object> driverPayload = Map.ofEntries(
                Map.entry("institutionalEmail", "maria.driver@cit.edu"),
                Map.entry("password", "DriverPass123!"),
                Map.entry("fullName", "Maria Clara"),
                Map.entry("phoneNumber", "+639181112222"),
                Map.entry("role", "DRIVER"),
                Map.entry("licenseNumber", "G01-22-001234"),
                Map.entry("orCrNumber", "ORCR-998877"),
                Map.entry("plateNumber", "GAA 1234"),
                Map.entry("vehicleMake", "Toyota"),
                Map.entry("vehicleModel", "Vios"),
                Map.entry("vehicleColor", "Silver")
        );

        MvcResult driverReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("DRIVER"))
                .andExpect(jsonPath("$.driverProfile.verificationStatus").value("PENDING"))
                .andReturn();

        Cookie driverCookie = driverReg.getResponse().getCookie("byahero_auth");
        JsonNode driverJson = objectMapper.readTree(driverReg.getResponse().getContentAsString());
        String driverProfileId = driverJson.get("driverProfile").get("id").asText();

        // Driver starts PENDING and cannot publish rides (SRS FR-1.3)
        mockMvc.perform(get("/api/driver/dashboard").cookie(driverCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canPublishRides").value(false));

        // Login as seeded Admin
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@cit.edu",
                                "password", "ByaHeroAdmin!2026"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andReturn();

        Cookie adminCookie = adminLogin.getResponse().getCookie("byahero_auth");

        // Admin verifies driver
        mockMvc.perform(patch("/api/admin/drivers/" + driverProfileId + "/verification")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "VERIFIED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));

        // Driver can now publish rides
        mockMvc.perform(get("/api/driver/dashboard").cookie(driverCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canPublishRides").value(true));
    }

    @Test
    void publicRegistrationCannotCreateAdminAccount() throws Exception {
        Map<String, Object> adminAttempt = Map.of(
                "institutionalEmail", "fake.admin@cit.edu",
                "password", "AdminPass123!",
                "fullName", "Fake Admin",
                "phoneNumber", "09179998888",
                "role", "ADMIN"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminAttempt)))
                .andExpect(status().isBadRequest());
    }
}
