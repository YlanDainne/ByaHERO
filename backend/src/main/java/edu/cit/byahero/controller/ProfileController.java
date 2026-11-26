package edu.cit.byahero.controller;

import edu.cit.byahero.dto.UpdateProfileRequest;
import edu.cit.byahero.dto.UserResponse;
import edu.cit.byahero.security.UserPrincipal;
import edu.cit.byahero.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> getOwnProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(profileService.getOwnProfile(principal.getId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateOwnProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(profileService.updateOwnProfile(principal.getId(), request));
    }

    @GetMapping("/users/{userId}/profile")
    public ResponseEntity<UserResponse> getUserProfile(
            @PathVariable UUID userId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(profileService.getProfileForTarget(userId, principal.getId()));
    }

    @PutMapping("/users/{userId}/profile")
    public ResponseEntity<UserResponse> updateUserProfile(
            @PathVariable UUID userId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(profileService.updateProfileForTarget(userId, principal.getId(), request));
    }
}
