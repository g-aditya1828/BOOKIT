# BOOKIT: Booking Engine, Payments, Tickets, Testing and Deployment

**Team member:** Akanksha Thakur (1024160019)
**Project:** BOOKIT, Movie & Live Shows Booking Platform
**Role:** Seat-lock and booking engine, Razorpay payment, QR tickets, automated testing, Docker deployment, project documentation

---

## 1. Overview

This part handles the critical moment of the platform: turning a customer's seat selection into a paid, confirmed booking without double booking. It owns the 5-minute seat hold, the booking state machine, payment verification with Razorpay (test mode), and the QR-code ticket. It also owns the quality and delivery side: tests, Docker and documentation.

The guiding rule is **zero trust in the client**. Seat availability, lock ownership and the payable amount are always checked and recalculated on the server.

## 2. Responsibilities

| Area | What is delivered |
|---|---|
| Seat locks | Atomic 5-minute holds on chosen seats; automatic expiry |
| Booking engine | Booking created only from an active lock owned by the same user; state changes Available, Held, Booked |
| Payments | Razorpay order creation, signature verification, payment status |
| Tickets | Unique booking reference and QR-code ticket after confirmed payment |
| Booking history | Customer's past and upcoming bookings |
| Testing | JUnit 5, Mockito and Testcontainers (PostgreSQL); target 80% or more coverage for services and controllers |
| Deployment | `Dockerfile`, `docker-compose.yml` for backend, frontend and PostgreSQL |
| Documentation | Main `README.md` and the project report |

## 3. Files and Packages Owned

```
backend/
  Dockerfile                                  container image for the API
  src/main/java/com/example/ticketbooking/
    controller/ , service/ , repository/      seat-lock, booking, payment and ticket classes
    entity/ , model/ , dto/                   classes for the same features
  src/test/                                   unit and integration tests
docker-compose.yml                            runs PostgreSQL, backend and frontend together
README.md                                     project documentation
```

## 4. API Endpoints

| Domain | Endpoint | Purpose |
|---|---|---|
| Seats | `/api/shows/{id}/seats` | Live seat states for a show |
| Seat locks | `/api/seat-locks` | Acquire a 5-minute hold; conflict if a seat is taken |
| Bookings | `/api/bookings*` | Create a booking from an active lock; booking history |
| Payments | `/api/payments*` | Create Razorpay order; verify payment signature |
| Tickets | `/api/tickets/{ref}` | Confirmed booking and QR ticket data |

## 5. Seat State Machine

```
                 valid lock request              payment verified
  AVAILABLE ---------------------------> HELD ---------------------> BOOKED
      ^                                   |
      |   5-minute timeout / payment fail |
      +-----------------------------------+
```

Only the server moves a seat between states. A seat that is Held or Booked can never be locked by another user.

## 6. Key Flows

### 6.1 Acquiring a seat lock

```
[POST /api/seat-locks with show id and seat ids]
          |
          v
[Start database transaction]
          |
          v
[Check every seat is Available (or its old lock expired)]
          |-- any seat Held or Booked --> [Roll back, return 409 Conflict]
          v
[Create locks for this user, expiry = now + 5 minutes]
          |
          v
[Commit, return lock id and expiry time]
```

### 6.2 Payment and ticket

```
Frontend            Backend                 Razorpay
   |                   |                       |
   | create payment    |                       |
   |------------------>| check lock is active  |
   |                   | recalculate amount    |
   |                   | create order -------->|
   |<-- order details -|<----- order id -------|
   |                                           |
   | customer pays in Razorpay checkout ------>|
   |<------ payment id + signature ------------|
   |                   |                       |
   | verify payment    |                       |
   |------------------>| verify signature      |
   |                   | seats -> Booked       |
   |                   | create ticket + QR    |
   |<-- confirmation --|                       |
```

### 6.3 Lock expiry

```
[Scheduled cleanup runs]
          |
          v
[Find locks past their expiry time]
          |
          v
[Release seats -> Available]
```

## 7. Testing

```bash
cd backend
mvn clean test
```

| Test area | What it proves |
|---|---|
| Concurrency | Two users locking the same seat at the same time: exactly one succeeds |
| Lock expiry | Expired locks release seats; expired locks cannot be used to book |
| Booking rules | Booking requires an active lock owned by the same user |
| Payment | Wrong signature is rejected; amount is recalculated on the server |
| Ticket | Reference is unique; QR data matches the booking |

## 8. Deployment

```bash
docker compose up --build        # PostgreSQL + backend + frontend
```

Secrets (database credentials, Razorpay keys) are passed through environment variables, never committed.

## 9. Testing Checklist

- [ ] No double booking under simultaneous lock requests
- [ ] Locks expire after 5 minutes and seats return to Available
- [ ] Payment cannot be marked successful without a valid signature
- [ ] Ticket is issued only after verified payment
- [ ] `docker compose up --build` starts all three services
- [ ] Coverage is at or above 80% for services and controllers

## 10. Hand-offs to Other Team Members

| Member | What is exchanged |
|---|---|
| Aditya Gupta (Backend foundation) | Receives show, seat and price data and the logged-in user's identity; provides booking and payment data for admin views |
| Parvesh Lamba (Frontend) | Provides lock, booking, payment and ticket endpoints with clear error codes; the frontend follows the server's answers |

## 11. Future Scope

- Fraud and anomaly detection on rapid locking and payment retries
- Event-driven seat-availability alerts when locks expire
