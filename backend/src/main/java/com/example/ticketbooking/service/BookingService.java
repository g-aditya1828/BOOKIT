
package com.example.ticketbooking.service;

import com.example.ticketbooking.config.RazorpayConfig;
import com.example.ticketbooking.dto.*;
import com.example.ticketbooking.model.*;
import com.example.ticketbooking.model.enums.BookingStatus;
import com.example.ticketbooking.model.enums.PaymentStatus;
import com.example.ticketbooking.model.enums.SeatState;
import com.example.ticketbooking.repository.*;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final ShowSeatRepository showSeatRepository;
    private final ShowRepository showRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;
    private final TicketService ticketService;
    private final TicketRepository ticketRepository;
    private final RazorpayConfig razorpayConfig;

    // ---------------------------------------------------------
    // HOLD SEATS
    // ---------------------------------------------------------

    @Transactional
    public SeatLockResponse lockSeats(
            Long showId,
            List<Long> seatIds,
            String userEmail) {

        validateSeatRequest(showId, seatIds, userEmail);

        List<ShowSeat> seats =
                showSeatRepository.findByShowIdAndStateAndIdIn(
                        showId,
                        SeatState.AVAILABLE,
                        seatIds
                );

        if (seats.size() != seatIds.size()) {
            throw new RuntimeException(
                    "One or more selected seats are no longer available."
            );
        }

        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);

        for (ShowSeat seat : seats) {
            seat.setState(SeatState.HELD);
            seat.setHoldExpiresAt(expiresAt);
            seat.setHeldByEmail(userEmail);
        }

        showSeatRepository.saveAll(seats);

        List<Long> lockedIds = seats.stream()
                .map(ShowSeat::getId)
                .toList();

        return new SeatLockResponse(showId, lockedIds, expiresAt);
    }

    // ---------------------------------------------------------
    // CREATE BOOKING AND PAYMENT ORDER
    // ---------------------------------------------------------

    @Transactional
    public BookingResponse createBooking(
            BookingRequest request,
            String userEmail) {

        validateSeatRequest(
                request.showId(),
                request.seatIds(),
                userEmail
        );

        Show show = showRepository.findById(request.showId())
                .orElseThrow(() ->
                        new RuntimeException("Show not found.")
                );

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new RuntimeException("User not found.")
                );

        LocalDateTime now = LocalDateTime.now();

        List<ShowSeat> heldSeats =
                showSeatRepository.findActiveHoldsByOwner(
                        request.showId(),
                        SeatState.HELD,
                        userEmail,
                        now,
                        request.seatIds()
                );

        if (heldSeats.size() != request.seatIds().size()) {
            throw new RuntimeException(
                    "Your seat hold has expired or the seats are unavailable. Please select them again."
            );
        }

        BigDecimal totalAmount = heldSeats.stream()
                .map(ShowSeat::getPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        String bookingRef = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8)
                .toUpperCase();

        Booking booking = Booking.builder()
                .user(user)
                .show(show)
                .bookingRef(bookingRef)
                .totalAmount(totalAmount)
                .status(BookingStatus.PENDING)
                .build();

        booking = bookingRepository.save(booking);

        final Booking savedBooking = booking;

        List<BookingSeat> bookingSeats = heldSeats.stream()
                .map(seat -> BookingSeat.builder()
                        .booking(savedBooking)
                        .showSeat(seat)
                        .build())
                .toList();

        bookingSeatRepository.saveAll(bookingSeats);

        // Creates a demo payment order through PaymentService.
        String razorpayOrderId =
                paymentService.createRazorpayOrder(
                        totalAmount,
                        bookingRef
                );

        if (razorpayOrderId == null || razorpayOrderId.isBlank()) {
            throw new RuntimeException(
                    "Could not create payment order. Please try again."
            );
        }

        Payment payment = Payment.builder()
                .booking(booking)
                .razorpayOrderId(razorpayOrderId)
                .amount(totalAmount)
                .status(PaymentStatus.PENDING)
                .build();

        paymentRepository.save(payment);

        List<String> seatLabels = heldSeats.stream()
                .map(seat ->
                        seat.getSeat().getRowLabel()
                                + seat.getSeat().getSeatNumber()
                )
                .toList();

        Venue venue = show.getScreen().getVenue();

        return new BookingResponse(
                booking.getId(),
                bookingRef,
                show.getContent().getTitle(),
                venue.getName(),
                venue.getCity(),
                show.getShowDate().toString(),
                show.getStartTime().toString(),
                seatLabels,
                totalAmount,
                BookingStatus.PENDING,
                razorpayOrderId,
                razorpayConfig.getKeyId(),
                booking.getCreatedAt()
        );
    }

    // ---------------------------------------------------------
    // VERIFY PAYMENT AND GENERATE TICKET
    // ---------------------------------------------------------

    @Transactional
    public TicketDto verifyPayment(
            PaymentVerifyRequest request,
            String userEmail) {

        if (request == null
                || request.razorpayOrderId() == null
                || request.razorpayPaymentId() == null
                || request.razorpaySignature() == null) {

            throw new RuntimeException(
                    "Incomplete payment verification details."
            );
        }

        Payment payment = paymentRepository
                .findByRazorpayOrderId(request.razorpayOrderId())
                .orElseThrow(() ->
                        new RuntimeException("Payment order not found.")
                );

        Booking booking = payment.getBooking();

        if (!booking.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new RuntimeException(
                    "You are not authorized to verify this payment."
            );
        }

        // Return existing ticket if booking is already confirmed.
        if (payment.getStatus() == PaymentStatus.SUCCESS
                && booking.getStatus() == BookingStatus.CONFIRMED) {

            Ticket existingTicket = ticketRepository
                    .findByBookingId(booking.getId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Confirmed booking has no ticket."
                            )
                    );

            return toTicketDto(existingTicket, booking);
        }

        if (payment.getStatus() != PaymentStatus.PENDING
                || booking.getStatus() != BookingStatus.PENDING) {

            throw new RuntimeException(
                    "This booking is not awaiting payment."
            );
        }

        boolean validSignature = paymentService.verifySignature(
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature()
        );

        if (!validSignature) {
            throw new RuntimeException(
                    "Payment signature verification failed."
            );
        }

        payment.setRazorpayPaymentId(request.razorpayPaymentId());
        payment.setRazorpaySignature(request.razorpaySignature());
        payment.setStatus(PaymentStatus.SUCCESS);

        paymentRepository.save(payment);

        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setConfirmedAt(LocalDateTime.now());

        bookingRepository.save(booking);

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBookingId(booking.getId());

        List<ShowSeat> showSeats = bookingSeats.stream()
                .map(BookingSeat::getShowSeat)
                .toList();

        for (ShowSeat seat : showSeats) {
            seat.setState(SeatState.BOOKED);
            seat.setHoldExpiresAt(null);
            seat.setHeldByEmail(null);
        }

        showSeatRepository.saveAll(showSeats);

        Ticket ticket = ticketService.generateTicket(booking);

        return toTicketDto(ticket, booking);
    }

    // ---------------------------------------------------------
    // GET USER BOOKINGS
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public List<BookingResponse> getUserBookings(String email) {

        return bookingRepository.findByUserEmail(email)
                .stream()
                .map(this::toBookingResponse)
                .toList();
    }

    // ---------------------------------------------------------
    // GET BOOKING BY REFERENCE
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public BookingResponse getBookingByRef(
            String reference,
            String userEmail) {

        Booking booking = bookingRepository
                .findByBookingRef(reference)
                .orElseThrow(() ->
                        new RuntimeException("Booking not found.")
                );

        if (!booking.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new RuntimeException(
                    "You are not authorized to view this booking."
            );
        }

        return toBookingResponse(booking);
    }

    // ---------------------------------------------------------
    // DTO MAPPERS
    // ---------------------------------------------------------

    private BookingResponse toBookingResponse(Booking booking) {

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBookingId(booking.getId());

        List<String> seatLabels = bookingSeats.stream()
                .map(seat ->
                        seat.getShowSeat().getSeat().getRowLabel()
                                + seat.getShowSeat().getSeat().getSeatNumber()
                )
                .toList();

        String orderId = paymentRepository
                .findByBookingId(booking.getId())
                .map(Payment::getRazorpayOrderId)
                .orElse(null);

        Show show = booking.getShow();
        Venue venue = show.getScreen().getVenue();

        return new BookingResponse(
                booking.getId(),
                booking.getBookingRef(),
                show.getContent().getTitle(),
                venue.getName(),
                venue.getCity(),
                show.getShowDate().toString(),
                show.getStartTime().toString(),
                seatLabels,
                booking.getTotalAmount(),
                booking.getStatus(),
                orderId,
                null,
                booking.getCreatedAt()
        );
    }

    private TicketDto toTicketDto(
            Ticket ticket,
            Booking booking) {

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBookingId(booking.getId());

        List<String> seatLabels = bookingSeats.stream()
                .map(seat ->
                        seat.getShowSeat().getSeat().getRowLabel()
                                + seat.getShowSeat().getSeat().getSeatNumber()
                )
                .toList();

        Show show = booking.getShow();
        Venue venue = show.getScreen().getVenue();

        return new TicketDto(
                ticket.getId(),
                ticket.getTicketRef(),
                booking.getBookingRef(),
                show.getContent().getTitle(),
                venue.getName(),
                venue.getCity(),
                show.getShowDate().toString(),
                show.getStartTime().toString(),
                seatLabels,
                booking.getTotalAmount().toString(),
                ticket.getQrCodeBase64(),
                ticket.getIssuedAt()
        );
    }

    // ---------------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------------

    private void validateSeatRequest(
            Long showId,
            List<Long> seatIds,
            String userEmail) {

        if (showId == null || showId <= 0) {
            throw new RuntimeException("Invalid show ID.");
        }

        if (userEmail == null || userEmail.isBlank()) {
            throw new RuntimeException("User authentication required.");
        }

        if (seatIds == null || seatIds.isEmpty()) {
            throw new RuntimeException("Please select at least one seat.");
        }

        if (seatIds.stream().anyMatch(id -> id == null || id <= 0)) {
            throw new RuntimeException("Invalid seat ID.");
        }

        if (new HashSet<>(seatIds).size() != seatIds.size()) {
            throw new RuntimeException("Duplicate seat IDs are not allowed.");
        }
    }
}
