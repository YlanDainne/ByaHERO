package edu.cit.byahero.dto;

import edu.cit.byahero.entity.DriverProfile;
import edu.cit.byahero.entity.VerificationStatus;

import java.time.Instant;
import java.util.UUID;

public record DriverProfileDto(
        UUID id,
        UUID userId,
        String driverName,
        String driverEmail,
        String driverPhone,
        String licenseNumber,
        String orCrNumber,
        String plateNumber,
        String vehicleMake,
        String vehicleModel,
        String vehicleColor,
        VerificationStatus verificationStatus,
        String rejectionReason,
        Instant submittedAt,
        Instant reviewedAt
) {
    public static DriverProfileDto fromEntity(DriverProfile profile) {
        return new DriverProfileDto(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getFullName(),
                profile.getUser().getInstitutionalEmail(),
                profile.getUser().getPhoneNumber(),
                profile.getLicenseNumber(),
                profile.getOrCrNumber(),
                profile.getPlateNumber(),
                profile.getVehicleMake(),
                profile.getVehicleModel(),
                profile.getVehicleColor(),
                profile.getVerificationStatus(),
                profile.getRejectionReason(),
                profile.getSubmittedAt(),
                profile.getReviewedAt()
        );
    }
}
