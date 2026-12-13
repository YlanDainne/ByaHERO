package edu.cit.byahero.controller;

import edu.cit.byahero.dto.BookingDto;
import edu.cit.byahero.dto.CreateBookingRequest;
import edu.cit.byahero.dto.PagedResponse;
import edu.cit.byahero.dto.RideActionDtos.BookingDecisionRequest;
import edu.cit.byahero.dto.SmsNotificationDto;
import edu.cit.byahero.security.UserPrincipal;
import edu.cit.byahero.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PASSENGER')")
    public ResponseEntity<BookingDto> requestBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateBookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.requestBooking(principal.getId(), request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('PASSENGER')")
    public ResponseEntity<PagedResponse<BookingDto>> getMyBookings(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(bookingService.getPassengerBookings(principal.getId(), page, size));
    }

    @GetMapping("/sms")
    @PreAuthorize("hasRole('PASSENGER')")
    public ResponseEntity<PagedResponse<SmsNotificationDto>> getMySmsInbox(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(bookingService.getPassengerSmsInbox(principal.getId(), page, size));
    }

    @PatchMapping("/{bookingId}/respond")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<BookingDto> respondToBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID bookingId,
            @Valid @RequestBody BookingDecisionRequest request) {
        return ResponseEntity.ok(
                bookingService.respondToBooking(principal.getId(), bookingId, Boolean.TRUE.equals(request.getAccept())));
    }

    @PostMapping("/{bookingId}/cancel")
    @PreAuthorize("hasRole('PASSENGER')")
    public ResponseEntity<BookingDto> cancelBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID bookingId) {
        return ResponseEntity.ok(bookingService.cancelBooking(principal.getId(), bookingId));
    }
}
