package edu.cit.byahero.service;

import edu.cit.byahero.dto.ChangePasswordRequest;
import edu.cit.byahero.dto.ForgotPasswordRequest;
import edu.cit.byahero.dto.ResetPasswordRequest;
import edu.cit.byahero.entity.PasswordResetToken;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.exception.ValidationException;
import edu.cit.byahero.repository.PasswordResetTokenRepository;
import edu.cit.byahero.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class PasswordService {

    private static final Logger log = LoggerFactory.getLogger(PasswordService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final long expirationMinutes;
    private final boolean exposeDemoToken;

    public PasswordService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.password-reset.expiration-minutes:15}") long expirationMinutes,
            @Value("${app.password-reset.expose-demo-token:true}") boolean exposeDemoToken) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.expirationMinutes = expirationMinutes;
        this.exposeDemoToken = exposeDemoToken;
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new ValidationException(
                    "Current password is incorrect.",
                    Map.of("currentPassword", "Current password is incorrect."));
        }

        if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
            throw new ValidationException(
                    "New passwords do not match.",
                    Map.of("confirmNewPassword", "New passwords do not match."));
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new ValidationException(
                    "New password must be different from your current password.",
                    Map.of("newPassword", "New password must be different from your current password."));
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        tokenRepository.invalidateActiveTokensForUser(user.getId(), Instant.now());
    }

    @Transactional
    public Map<String, Object> requestPasswordReset(ForgotPasswordRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        Optional<User> maybeUser = userRepository.findByInstitutionalEmailIgnoreCase(normalizedEmail);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message",
                "If an account exists for that email, a single-use password reset link has been issued.");
        response.put("expiresInMinutes", expirationMinutes);

        if (maybeUser.isEmpty()) {
            return response;
        }

        User user = maybeUser.get();
        Instant now = Instant.now();
        tokenRepository.invalidateActiveTokensForUser(user.getId(), now);

        String rawToken = generateSecureToken();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setTokenHash(sha256Hex(rawToken));
        resetToken.setExpiresAt(now.plus(expirationMinutes, ChronoUnit.MINUTES));
        tokenRepository.save(resetToken);

        log.info("Issued single-use password reset token for user {} (expires in {} minutes)",
                normalizedEmail, expirationMinutes);

        if (exposeDemoToken) {
            response.put("demoResetToken", rawToken);
            response.put("demoResetPath", "/reset-password?token=" + rawToken);
        }

        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> validateResetToken(String rawToken) {
        PasswordResetToken resetToken = findAndValidateActiveToken(rawToken);
        return Map.of(
                "valid", true,
                "maskedEmail", maskEmail(resetToken.getUser().getInstitutionalEmail()),
                "expiresAt", resetToken.getExpiresAt().toString()
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
            throw new ValidationException(
                    "New passwords do not match.",
                    Map.of("confirmNewPassword", "New passwords do not match."));
        }

        PasswordResetToken resetToken = findAndValidateActiveToken(request.getToken());
        User user = resetToken.getUser();

        Instant now = Instant.now();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsedAt(now);
        tokenRepository.save(resetToken);
        tokenRepository.invalidateActiveTokensForUser(user.getId(), now);
    }

    private PasswordResetToken findAndValidateActiveToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ValidationException(
                    "Reset token is required.",
                    Map.of("token", "Reset token is required."));
        }

        String hash = sha256Hex(rawToken.trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ValidationException(
                        "Invalid or expired password reset token.",
                        Map.of("token", "Invalid or expired password reset token.")));

        if (resetToken.getUsedAt() != null) {
            throw new ValidationException(
                    "This password reset token has already been used.",
                    Map.of("token", "This password reset token has already been used."));
        }

        if (resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new ValidationException(
                    "This password reset token has expired. Please request a new one.",
                    Map.of("token", "This password reset token has expired."));
        }

        return resetToken;
    }

    private static String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to hash reset token", ex);
        }
    }

    private static String maskEmail(String email) {
        int atIndex = email.indexOf('@');
        if (atIndex <= 2) {
            return "***" + email.substring(Math.max(0, atIndex));
        }
        return email.substring(0, 2) + "***" + email.substring(atIndex);
    }
}
