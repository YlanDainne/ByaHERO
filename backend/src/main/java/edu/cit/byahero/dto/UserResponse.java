package edu.cit.byahero.dto;

import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String institutionalEmail,
        String fullName,
        String phoneNumber,
        UserRole role,
        boolean verified,
        boolean institutionalDomain,
        String dashboardRoute,
        Instant createdAt,
        DriverProfileDto driverProfile
) {
    public static UserResponse fromEntity(User user, DriverProfileDto driverProfile) {
        String email = user.getInstitutionalEmail() == null ? "" : user.getInstitutionalEmail().toLowerCase();
        boolean isInstitutional = email.endsWith("@cit.edu") || email.endsWith(".edu.ph");
        String route = switch (user.getRole()) {
            case PASSENGER -> "/passenger/dashboard";
            case DRIVER -> "/driver/dashboard";
            case ADMIN -> "/admin/dashboard";
        };
        return new UserResponse(
                user.getId(),
                user.getInstitutionalEmail(),
                user.getFullName(),
                user.getPhoneNumber(),
                user.getRole(),
                user.isVerified(),
                isInstitutional,
                route,
                user.getCreatedAt(),
                driverProfile
        );
    }
}
