package edu.cit.byahero.dto;

import edu.cit.byahero.entity.RideStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class RideActionDtos {

    public static class RideStatusUpdateRequest {
        @NotNull(message = "Target ride status is required.")
        private RideStatus status;

        public RideStatus getStatus() {
            return status;
        }

        public void setStatus(RideStatus status) {
            this.status = status;
        }
    }

    public static class BookingDecisionRequest {
        @NotNull(message = "Decision (accept true/false) is required.")
        private Boolean accept;

        public Boolean getAccept() {
            return accept;
        }

        public void setAccept(Boolean accept) {
            this.accept = accept;
        }
    }

    public static class VerifyBoardingRequest {
        @NotBlank(message = "4-digit boarding code is required.")
        private String boardingCode;

        public String getBoardingCode() {
            return boardingCode;
        }

        public void setBoardingCode(String boardingCode) {
            this.boardingCode = boardingCode;
        }
    }
}
