
package com.example.ticketbooking.controller;

import com.example.ticketbooking.dto.*;
import com.example.ticketbooking.service.BookingService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BookingController {

    private final BookingService bookingService;

    private String authenticatedEmail(Authentication auth) {
        if (auth == null
                || !auth.isAuthenticated()
                || auth.getName() == null
                || "anonymousUser".equals(auth.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to continue."
            );
        }

        return auth.getName();
    }

    // ---------------------------------------------------------
    // HOLD SEATS
    // ---------------------------------------------------------

    @PostMapping("/bookings/lock-seats")
    public ResponseEntity<SeatLockResponse> lockSeats(
            @RequestBody SeatLockRequest request,
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.lockSeats(
                        request.showId(),
                        request.seatIds(),
                        email
                )
        );
    }

    // ---------------------------------------------------------
    // CREATE BOOKING
    // ---------------------------------------------------------

    @PostMapping("/bookings")
    public ResponseEntity<BookingResponse> createBooking(
            @RequestBody BookingRequest request,
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.createBooking(request, email)
        );
    }

    // ---------------------------------------------------------
    // VERIFY RAZORPAY PAYMENT
    // ---------------------------------------------------------

    @PostMapping("/payments/verify")
    public ResponseEntity<TicketDto> verifyPayment(
            @RequestBody PaymentVerifyRequest request,
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.verifyPayment(request, email)
        );
    }

    // ---------------------------------------------------------
    // GET LOGGED-IN USER BOOKINGS
    // ---------------------------------------------------------

    @GetMapping("/bookings/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.getUserBookings(email)
        );
    }

    // ---------------------------------------------------------
    // GET BOOKING BY REFERENCE
    // ---------------------------------------------------------

    @GetMapping("/bookings/{ref}")
    public ResponseEntity<BookingResponse> getBookingByRef(
            @PathVariable String ref,
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.getBookingByRef(ref, email)
        );
    }

    // ---------------------------------------------------------
    // COMPATIBILITY ENDPOINT FOR FRONTEND
    // ---------------------------------------------------------

    @PostMapping("/seat-locks")
    public ResponseEntity<SeatLockResponse> simpleSeatLock(
            @RequestBody SeatLockRequest request,
            Authentication auth) {

        String email = authenticatedEmail(auth);

        return ResponseEntity.ok(
                bookingService.lockSeats(
                        request.showId(),
                        request.seatIds(),
                        email
                )
        );
    }
}
