package edu.cit.byahero.service;

import edu.cit.byahero.dto.DriverProfileDto;
import edu.cit.byahero.dto.UpdateProfileRequest;
import edu.cit.byahero.dto.UserResponse;
import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import edu.cit.byahero.exception.ResourceNotFoundException;
import edu.cit.byahero.repository.DriverProfileRepository;
import edu.cit.byahero.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;

    public ProfileService(UserRepository userRepository, DriverProfileRepository driverProfileRepository) {
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getOwnProfile(UUID authenticatedUserId) {
        User user = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User profile not found."));
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateOwnProfile(UUID authenticatedUserId, UpdateProfileRequest request) {
        User user = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User profile not found."));

        user.setFullName(request.getFullName().trim());
        user.setPhoneNumber(request.getPhoneNumber().trim());

        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional(readOnly = true)
    public UserResponse getProfileForTarget(UUID targetUserId, UUID authenticatedUserId) {
        enforceOwnership(targetUserId, authenticatedUserId);
        return getOwnProfile(authenticatedUserId);
    }

    @Transactional
    public UserResponse updateProfileForTarget(
            UUID targetUserId, UUID authenticatedUserId, UpdateProfileRequest request) {
        enforceOwnership(targetUserId, authenticatedUserId);
        return updateOwnProfile(authenticatedUserId, request);
    }

    private void enforceOwnership(UUID targetUserId, UUID authenticatedUserId) {
        if (!targetUserId.equals(authenticatedUserId)) {
            throw new AccessDeniedException("You are not authorized to access or modify another user's profile.");
        }
    }

    private UserResponse toUserResponse(User user) {
        DriverProfileDto driverProfileDto = null;
        if (user.getRole() == UserRole.DRIVER) {
            driverProfileDto = driverProfileRepository.findByUserId(user.getId())
                    .map(DriverProfileDto::fromEntity)
                    .orElse(null);
        }
        return UserResponse.fromEntity(user, driverProfileDto);
    }
}
