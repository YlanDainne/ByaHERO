package edu.cit.byahero.service;

import edu.cit.byahero.dto.DriverProfileDto;
import edu.cit.byahero.dto.LoginRequest;
import edu.cit.byahero.dto.RegisterRequest;
import edu.cit.byahero.dto.UserResponse;
import edu.cit.byahero.entity.DriverProfile;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import edu.cit.byahero.entity.VerificationStatus;
import edu.cit.byahero.exception.DuplicateAccountException;
import edu.cit.byahero.exception.ValidationException;
import edu.cit.byahero.repository.DriverProfileRepository;
import edu.cit.byahero.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    public record AuthResult(User user, UserResponse response) {}

    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            DriverProfileRepository driverProfileRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResult register(RegisterRequest request) {
        String normalizedEmail = request.getInstitutionalEmail().trim().toLowerCase();

        if (request.getRole() == UserRole.ADMIN) {
            throw new ValidationException(
                    "Administrator accounts cannot be self-registered.",
                    Map.of("role", "Public registration is limited to Passenger and Driver roles."));
        }

        if (userRepository.existsByInstitutionalEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateAccountException("An account with this email address already exists.");
        }

        if (request.getRole() == UserRole.DRIVER) {
            validateDriverRegistrationFields(request);
        }

        User user = new User();
        user.setInstitutionalEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setPhoneNumber(request.getPhoneNumber().trim());
        user.setRole(request.getRole());
        // Passengers are verified upon registration; drivers require admin credential audit (SRS FR-1.3)
        user.setVerified(request.getRole() == UserRole.PASSENGER);

        User savedUser = userRepository.save(user);

        DriverProfileDto driverProfileDto = null;
        if (request.getRole() == UserRole.DRIVER) {
            DriverProfile profile = new DriverProfile();
            profile.setUser(savedUser);
            profile.setLicenseNumber(request.getLicenseNumber().trim());
            profile.setOrCrNumber(request.getOrCrNumber().trim());
            profile.setPlateNumber(request.getPlateNumber().trim().toUpperCase());
            profile.setVehicleMake(request.getVehicleMake().trim());
            profile.setVehicleModel(request.getVehicleModel().trim());
            profile.setVehicleColor(request.getVehicleColor().trim());
            profile.setVerificationStatus(VerificationStatus.PENDING);

            DriverProfile savedProfile = driverProfileRepository.save(profile);
            driverProfileDto = DriverProfileDto.fromEntity(savedProfile);
        }

        return new AuthResult(savedUser, UserResponse.fromEntity(savedUser, driverProfileDto));
    }

    @Transactional(readOnly = true)
    public AuthResult login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword()));

        User user = userRepository.findByInstitutionalEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("User account could not be loaded."));

        DriverProfileDto driverProfileDto = loadDriverProfileIfDriver(user);
        return new AuthResult(user, UserResponse.fromEntity(user, driverProfileDto));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));
        return UserResponse.fromEntity(user, loadDriverProfileIfDriver(user));
    }

    private DriverProfileDto loadDriverProfileIfDriver(User user) {
        if (user.getRole() != UserRole.DRIVER) {
            return null;
        }
        return driverProfileRepository.findByUserId(user.getId())
                .map(DriverProfileDto::fromEntity)
                .orElse(null);
    }

    private void validateDriverRegistrationFields(RegisterRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (isBlank(request.getLicenseNumber())) {
            errors.put("licenseNumber", "Driver's license number is required.");
        }
        if (isBlank(request.getOrCrNumber())) {
            errors.put("orCrNumber", "Vehicle OR/CR reference number is required.");
        }
        if (isBlank(request.getPlateNumber())) {
            errors.put("plateNumber", "Vehicle plate number is required.");
        }
        if (isBlank(request.getVehicleMake())) {
            errors.put("vehicleMake", "Vehicle make is required.");
        }
        if (isBlank(request.getVehicleModel())) {
            errors.put("vehicleModel", "Vehicle model is required.");
        }
        if (isBlank(request.getVehicleColor())) {
            errors.put("vehicleColor", "Vehicle color is required.");
        }
        if (!errors.isEmpty()) {
            throw new ValidationException("Driver registration requires complete license and vehicle details.", errors);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
