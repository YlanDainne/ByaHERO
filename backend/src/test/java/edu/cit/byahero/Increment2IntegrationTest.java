package edu.cit.byahero;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.cit.byahero.entity.PasswordResetToken;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.repository.PasswordResetTokenRepository;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Increment2IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetTokenRepository tokenRepository;

    @Test
    void profileManagementEnforcesOwnershipAndPersistsEdits() throws Exception {
        // Register User A
        MvcResult regA = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "user.a@cit.edu",
                                "password", "PasswordA123!",
                                "fullName", "User Alpha",
                                "phoneNumber", "09171111111",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie cookieA = regA.getResponse().getCookie("byahero_auth");
        String userAId = objectMapper.readTree(regA.getResponse().getContentAsString()).get("id").asText();

        // Register User B
        MvcResult regB = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "user.b@cit.edu",
                                "password", "PasswordB123!",
                                "fullName", "User Beta",
                                "phoneNumber", "09172222222",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie cookieB = regB.getResponse().getCookie("byahero_auth");

        // User A updates own profile
        mockMvc.perform(put("/api/profile")
                        .cookie(cookieA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "User Alpha Updated",
                                "phoneNumber", "+639179990000"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("User Alpha Updated"))
                .andExpect(jsonPath("$.phoneNumber").value("+639179990000"));

        User updatedA = userRepository.findByInstitutionalEmailIgnoreCase("user.a@cit.edu").orElseThrow();
        assertThat(updatedA.getFullName()).isEqualTo("User Alpha Updated");

        // User B attempts to modify or view User A's profile -> 403 Forbidden
        mockMvc.perform(put("/api/users/" + userAId + "/profile")
                        .cookie(cookieB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Hijacked Name",
                                "phoneNumber", "09170000000"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users/" + userAId + "/profile").cookie(cookieB))
                .andExpect(status().isForbidden());
    }

    @Test
    void changePasswordRequiresCurrentPasswordAndInvalidatesOldPassword() throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "changepass@cit.edu",
                                "password", "InitialPass123!",
                                "fullName", "Change Pass User",
                                "phoneNumber", "09173333333",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie cookie = reg.getResponse().getCookie("byahero_auth");

        // Wrong current password rejected
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "WrongCurrent123!",
                                "newPassword", "NewStrongPass456!",
                                "confirmNewPassword", "NewStrongPass456!"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.currentPassword").exists());

        // Mismatched confirm password rejected
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "InitialPass123!",
                                "newPassword", "NewStrongPass456!",
                                "confirmNewPassword", "Mismatch789!"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.confirmNewPassword").exists());

        // Valid change password succeeds
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "InitialPass123!",
                                "newPassword", "NewStrongPass456!",
                                "confirmNewPassword", "NewStrongPass456!"
                        ))))
                .andExpect(status().isOk());

        // Old password no longer authenticates
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "changepass@cit.edu",
                                "password", "InitialPass123!"
                        ))))
                .andExpect(status().isUnauthorized());

        // New password authenticates cleanly
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "changepass@cit.edu",
                                "password", "NewStrongPass456!"
                        ))))
                .andExpect(status().isOk());
    }

    @Test
    void forgotAndResetPasswordUsesSingleUseExpiringToken() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "institutionalEmail", "reset.user@cit.edu",
                                "password", "OldPassword123!",
                                "fullName", "Reset User",
                                "phoneNumber", "09174444444",
                                "role", "PASSENGER"
                        ))))
                .andExpect(status().isCreated());

        // Request reset token
        MvcResult forgotResult = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "reset.user@cit.edu"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demoResetToken").isNotEmpty())
                .andReturn();

        JsonNode forgotJson = objectMapper.readTree(forgotResult.getResponse().getContentAsString());
        String rawToken = forgotJson.get("demoResetToken").asText();

        // Validate token
        mockMvc.perform(get("/api/auth/reset-password/validate").param("token", rawToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));

        // Reset password with valid single-use token
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", rawToken,
                                "newPassword", "RecoveredPass999!",
                                "confirmNewPassword", "RecoveredPass999!"
                        ))))
                .andExpect(status().isOk());

        // Token cannot be reused (single-use enforcement)
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", rawToken,
                                "newPassword", "AnotherPass888!",
                                "confirmNewPassword", "AnotherPass888!"
                        ))))
                .andExpect(status().isBadRequest());

        // Old password fails, new password succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "reset.user@cit.edu",
                                "password", "OldPassword123!"
                        ))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "reset.user@cit.edu",
                                "password", "RecoveredPass999!"
                        ))))
                .andExpect(status().isOk());

        // Request another token and simulate expiration
        MvcResult forgotAgain = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "reset.user@cit.edu"))))
                .andExpect(status().isOk())
                .andReturn();
        String expiredRawToken = objectMapper.readTree(forgotAgain.getResponse().getContentAsString())
                .get("demoResetToken").asText();

        PasswordResetToken stored = tokenRepository.findAll().stream()
                .filter(t -> t.getUsedAt() == null)
                .findFirst()
                .orElseThrow();
        stored.setExpiresAt(Instant.now().minus(1, ChronoUnit.MINUTES));
        tokenRepository.save(stored);

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", expiredRawToken,
                                "newPassword", "ExpiredAttempt123!",
                                "confirmNewPassword", "ExpiredAttempt123!"
                        ))))
                .andExpect(status().isBadRequest());
    }
}
