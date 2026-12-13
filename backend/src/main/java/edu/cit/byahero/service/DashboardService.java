package edu.cit.byahero.service;

import edu.cit.byahero.dto.DriverProfileDto;
import edu.cit.byahero.dto.DriverProfileUpdateRequest;
import edu.cit.byahero.dto.DriverVerificationRequest;
import edu.cit.byahero.dto.PagedResponse;
import edu.cit.byahero.dto.UserResponse;
import edu.cit.byahero.entity.BookingStatus;
import edu.cit.byahero.entity.DriverProfile;
import edu.cit.byahero.entity.RideStatus;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import edu.cit.byahero.entity.VerificationStatus;
import edu.cit.byahero.exception.ResourceNotFoundException;
import edu.cit.byahero.repository.BookingRepository;
import edu.cit.byahero.repository.DriverProfileRepository;
import edu.cit.byahero.repository.RideRepository;
import edu.cit.byahero.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final RideRepository rideRepository;
    private final BookingRepository bookingRepository;

    public DashboardService(
            UserRepository userRepository,
            DriverProfileRepository driverProfileRepository,
            RideRepository rideRepository,
            BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.rideRepository = rideRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getPassengerDashboard(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        long verifiedDrivers = driverProfileRepository.countByVerificationStatus(VerificationStatus.VERIFIED);
        long totalCommuters = userRepository.countByRole(UserRole.PASSENGER);
        long activeBookings = bookingRepository.countByPassengerIdAndStatusIn(
                userId, List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
        long completedTrips = bookingRepository.findByPassengerIdOrderByCreatedAtDesc(userId).stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED
                        && b.getRide().getStatus() == RideStatus.COMPLETED)
                .count();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("user", UserResponse.fromEntity(user, null));
        payload.put("stats", Map.of(
                "verifiedDriversAvailable", verifiedDrivers,
                "activeCampusCommuters", totalCommuters,
                "activeBookings", activeBookings,
                "completedTrips", completedTrips
        ));
        return payload;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDriverDashboard(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        DriverProfile profile = driverProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Driver profile not found."));

        boolean canPublishRides = profile.getVerificationStatus() == VerificationStatus.VERIFIED;
        long publishedRides = rideRepository.countByDriverIdAndStatusIn(
                userId,
                List.of(RideStatus.SCHEDULED, RideStatus.DEPARTING_SOON, RideStatus.EN_ROUTE, RideStatus.ARRIVED));
        long pendingBookingRequests = bookingRepository.countByRideDriverIdAndStatus(userId, BookingStatus.PENDING);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("user", UserResponse.fromEntity(user, DriverProfileDto.fromEntity(profile)));
        payload.put("canPublishRides", canPublishRides);
        payload.put("stats", Map.of(
                "verificationStatus", profile.getVerificationStatus().name(),
                "publishedRides", publishedRides,
                "pendingBookingRequests", pendingBookingRequests
        ));
        return payload;
    }

    @Transactional
    public DriverProfileDto updateDriverProfile(UUID userId, DriverProfileUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        DriverProfile profile = driverProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Driver profile not found."));

        profile.setLicenseNumber(request.getLicenseNumber().trim());
        profile.setOrCrNumber(request.getOrCrNumber().trim());
        profile.setPlateNumber(request.getPlateNumber().trim().toUpperCase());
        profile.setVehicleMake(request.getVehicleMake().trim());
        profile.setVehicleModel(request.getVehicleModel().trim());
        profile.setVehicleColor(request.getVehicleColor().trim());
        profile.setVerificationStatus(VerificationStatus.PENDING);
        profile.setRejectionReason(null);
        profile.setReviewedAt(null);

        user.setVerified(false);
        userRepository.save(user);
        return DriverProfileDto.fromEntity(driverProfileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAdminDashboard(UUID adminId) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found."));

        List<DriverProfileDto> driverProfiles = driverProfileRepository.findAllByOrderBySubmittedAtDesc()
                .stream()
                .map(DriverProfileDto::fromEntity)
                .toList();

        List<UserResponse> users = userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(u -> UserResponse.fromEntity(u, null))
                .toList();

        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("passengerCount", userRepository.countByRole(UserRole.PASSENGER));
        stats.put("driverCount", userRepository.countByRole(UserRole.DRIVER));
        stats.put("adminCount", userRepository.countByRole(UserRole.ADMIN));
        stats.put("pendingDriverVerifications", driverProfileRepository.countByVerificationStatus(VerificationStatus.PENDING));
        stats.put("verifiedDrivers", driverProfileRepository.countByVerificationStatus(VerificationStatus.VERIFIED));
        stats.put("rejectedDrivers", driverProfileRepository.countByVerificationStatus(VerificationStatus.REJECTED));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("user", UserResponse.fromEntity(admin, null));
        payload.put("stats", stats);
        payload.put("driverProfiles", driverProfiles);
        payload.put("users", users);
        return payload;
    }

    @Transactional
    public DriverProfileDto reviewDriverVerification(UUID driverProfileId, DriverVerificationRequest request) {
        DriverProfile profile = driverProfileRepository.findById(driverProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver profile not found."));

        VerificationStatus targetStatus = request.getStatus();
        if (targetStatus == VerificationStatus.PENDING) {
            throw new IllegalArgumentException("Review decision must be VERIFIED or REJECTED.");
        }

        profile.setVerificationStatus(targetStatus);
        profile.setReviewedAt(Instant.now());
        if (targetStatus == VerificationStatus.REJECTED) {
            String reason = request.getRejectionReason();
            profile.setRejectionReason(reason != null && !reason.isBlank()
                    ? reason.trim()
                    : "Submitted driver credentials did not pass verification.");
            profile.getUser().setVerified(false);
        } else {
            profile.setRejectionReason(null);
            profile.getUser().setVerified(true);
        }

        userRepository.save(profile.getUser());
        return DriverProfileDto.fromEntity(driverProfileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DriverProfileDto> getAdminDrivers(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<DriverProfile> profiles = driverProfileRepository.findAllByOrderBySubmittedAtDesc(
                PageRequest.of(safePage, safeSize));
        return PagedResponse.fromPage(profiles.map(DriverProfileDto::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getAdminUsers(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<User> users = userRepository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(safePage, safeSize));
        return PagedResponse.fromPage(users.map(u -> UserResponse.fromEntity(u, null)));
    }
}
