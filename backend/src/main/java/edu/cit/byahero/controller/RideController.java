package edu.cit.byahero.controller;

import edu.cit.byahero.dto.BookingDto;
import edu.cit.byahero.dto.CreateRideRequest;
import edu.cit.byahero.dto.PagedResponse;
import edu.cit.byahero.dto.RideActionDtos.RideStatusUpdateRequest;
import edu.cit.byahero.dto.RideActionDtos.VerifyBoardingRequest;
import edu.cit.byahero.dto.RideDto;
import edu.cit.byahero.dto.SmsNotificationDto;
import edu.cit.byahero.security.UserPrincipal;
import edu.cit.byahero.service.RideService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rideService;

    public RideController(RideService rideService) {
        this.rideService = rideService;
    }

    @PostMapping
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<RideDto> createRide(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateRideRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(rideService.createRide(principal.getId(), request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<RideDto>> searchRides(
            @RequestParam(required = false) String destinationCampus,
            @RequestParam(required = false) String vehicleType,
            @RequestParam(required = false) Integer minSeats,
            @RequestParam(required = false) Instant departureAfter,
            @RequestParam(required = false) Instant departureBefore,
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                rideService.searchActiveRides(
                        destinationCampus, vehicleType, minSeats, departureAfter, departureBefore, query, page, size));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<PagedResponse<RideDto>> getMyRides(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(rideService.getDriverRides(principal.getId(), page, size));
    }

    @PatchMapping("/{rideId}/status")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<RideDto> updateRideStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID rideId,
            @Valid @RequestBody RideStatusUpdateRequest request) {
        return ResponseEntity.ok(rideService.transitionRideStatus(principal.getId(), rideId, request.getStatus()));
    }

    @PostMapping("/{rideId}/bookings/{bookingId}/verify-boarding")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<BookingDto> verifyBoardingCode(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID rideId,
            @PathVariable UUID bookingId,
            @Valid @RequestBody VerifyBoardingRequest request) {
        return ResponseEntity.ok(
                rideService.verifyBoardingCode(principal.getId(), rideId, bookingId, request.getBoardingCode()));
    }

    @GetMapping("/{rideId}/sms-logs")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<List<SmsNotificationDto>> getRideSmsLogs(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID rideId) {
        return ResponseEntity.ok(rideService.getRideSmsLogs(principal.getId(), rideId));
    }
}
