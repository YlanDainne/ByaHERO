package edu.cit.byahero.controller;

import edu.cit.byahero.dto.DriverProfileDto;
import edu.cit.byahero.dto.DriverProfileUpdateRequest;
import edu.cit.byahero.dto.DriverVerificationRequest;
import edu.cit.byahero.dto.PagedResponse;
import edu.cit.byahero.dto.UserResponse;
import edu.cit.byahero.security.UserPrincipal;
import edu.cit.byahero.service.DashboardService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/passenger/dashboard")
    @PreAuthorize("hasRole('PASSENGER')")
    public ResponseEntity<Map<String, Object>> passengerDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(dashboardService.getPassengerDashboard(principal.getId()));
    }

    @GetMapping("/driver/dashboard")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<Map<String, Object>> driverDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(dashboardService.getDriverDashboard(principal.getId()));
    }

    @PutMapping("/driver/profile")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<DriverProfileDto> updateDriverProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody DriverProfileUpdateRequest request) {
        return ResponseEntity.ok(dashboardService.updateDriverProfile(principal.getId(), request));
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> adminDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(dashboardService.getAdminDashboard(principal.getId()));
    }

    @GetMapping("/admin/drivers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PagedResponse<DriverProfileDto>> adminDrivers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(dashboardService.getAdminDrivers(page, size));
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PagedResponse<UserResponse>> adminUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(dashboardService.getAdminUsers(page, size));
    }

    @PatchMapping("/admin/drivers/{driverProfileId}/verification")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DriverProfileDto> reviewDriverVerification(
            @PathVariable UUID driverProfileId,
            @Valid @RequestBody DriverVerificationRequest request) {
        return ResponseEntity.ok(dashboardService.reviewDriverVerification(driverProfileId, request));
    }
}
