# BOOKIT: Backend Foundation, Catalog, Shows and Admin

**Team member:** Aditya Gupta (1024160001)
**Project:** BOOKIT, Movie & Live Shows Booking Platform
**Role:** Backend foundation, Authentication and security, Catalog, Venues and show scheduling, Admin

---

## 1. Overview

This part of BOOKIT is the base that every other module stands on. It covers who the user is (authentication and roles), what can be booked (movies and live events), where and when (venues, auditoriums, seat categories and show schedules), and how much it costs (per-category pricing). It also provides the administrator tools that manage all of this.

The guiding rule of this part is **zero hardcoding**: every price, seat layout and schedule lives in the database and is served through the REST API.

## 2. Responsibilities

| Area | What is delivered |
|---|---|
| Authentication | Register, login and logout with Spring Security session cookies (HTTP-only), BCrypt password hashing, CSRF protection |
| Role-based access | CUSTOMER and ADMINISTRATOR roles; all `/api/admin/*` endpoints restricted to administrators |
| Catalog | Movies and live events (concerts, comedy, theatre) with metadata, search and filters |
| Venues | Cinemas and venues, auditoriums, seating rows, seat categories such as Silver, Gold and VIP |
| Show scheduling | Create shows in time slots with **automatic overlap prevention** for the same auditorium |
| Pricing | Per-category seat prices for each show |
| Admin views | Monitor bookings, payments and occupancy |
| Common API layer | Uniform JSON response wrapper, validation, error handling, `application.yml` configuration |

## 3. Files and Packages Owned

```
backend/
  pom.xml                                   dependencies and build plugins
  src/main/resources/application.yml        environment-driven configuration
  src/main/java/com/example/ticketbooking/
    TicketBookingApplication.java           Spring Boot entry point
    security/                               authentication and authorisation
    config/                                 application-wide configuration
    controller/                             auth, catalog, show and admin controllers
    service/                                catalog, show scheduling, pricing and admin logic
    repository/                             data access for users, content, venues, shows
    entity/ , model/ , dto/                 classes for the same features
```

## 4. API Endpoints

| Domain | Endpoint | Purpose |
|---|---|---|
| Authentication | `/api/auth/*` | Register, login, logout |
| Catalog | `/api/content*` | List and search movies and events |
| Shows | `/api/shows*` | Show schedules and details |
| Administration | `/api/admin/*` | Catalog, venue, show and pricing management (ADMINISTRATOR only) |

All responses use the standard wrapper:

```json
{ "success": true, "data": { }, "message": "Operation completed successfully", "timestamp": "2026-12-01T10:00:00Z" }
```

## 5. Key Flows

### 5.1 Login and role check

```
[Client sends credentials]  POST /api/auth/login
          |
          v
[Spring Security checks BCrypt hash]
          |-- invalid --> [401 Unauthorized]
          v
[Session created, HTTP-only cookie returned]
          |
          v
[Later request to /api/admin/*]
          |-- role is CUSTOMER --> [403 Forbidden]
          v
[ADMINISTRATOR: request allowed]
```

### 5.2 Show scheduling with overlap prevention

```
[Admin submits: content, auditorium, start time]
          |
          v
[Load duration of the content]
          |
          v
[Query existing shows in the same auditorium]
          |-- time range overlaps? --> [Reject with conflict message]
          v
[Save show + per-category prices]
          |
          v
[Show appears in /api/shows and the seat map]
```

## 6. How to Run and Test This Part

```bash
cd backend
mvn clean test          # runs unit and integration tests
mvn spring-boot:run     # API starts on http://localhost:8080
```

Configuration (database URL, credentials, secrets) is read from environment variables through `application.yml`. No secret is stored in the repository.

## 7. Testing Checklist

- [ ] Registration rejects duplicate users and weak input
- [ ] Passwords are stored only as BCrypt hashes
- [ ] Customers cannot reach `/api/admin/*`
- [ ] Overlapping shows in one auditorium are rejected
- [ ] Non-overlapping shows in the same auditorium are accepted
- [ ] Prices returned by the API always match the database

## 8. Hand-offs to Other Team Members

| Member | What they need from this part |
|---|---|
| Parvesh Lamba (Frontend) | Stable response wrapper, catalog and show endpoints, login session behaviour, error codes |
| Akanksha Thakur (Booking, Payment) | Show, seat and price data used by the seat-lock and booking logic; authenticated user identity |

## 9. Future Scope

- Natural-language admin analytics (read-only queries on occupancy and revenue) as part of the planned Agentic AI layer
- Audit log of administrator actions
