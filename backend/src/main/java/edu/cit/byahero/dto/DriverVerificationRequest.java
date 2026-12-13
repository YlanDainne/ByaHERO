package edu.cit.byahero.dto;

import edu.cit.byahero.entity.VerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class DriverVerificationRequest {

    @NotNull(message = "Verification status is required.")
    private VerificationStatus status;

    @Size(max = 300, message = "Rejection reason cannot exceed 300 characters.")
    private String rejectionReason;

    public VerificationStatus getStatus() {
        return status;
    }

    public void setStatus(VerificationStatus status) {
        this.status = status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }
}
