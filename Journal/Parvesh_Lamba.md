# BOOKIT: Frontend and Agentic AI Assistant

**Team member:** Parvesh Lamba (1024160017)
**Project:** BOOKIT, Movie & Live Shows Booking Platform
**Role:** React and TypeScript frontend, interactive seat map, API client, Agentic AI assistant

---

## 1. Overview

This part is everything the customer sees and touches. It is a single-page application built with React, TypeScript and Vite. It shows the catalog, lets the user pick a date and show, select seats on a live colour-coded map, watch a 5-minute hold countdown, pay, and open a digital ticket.

The frontend follows one rule: **no hardcoded text, prices or layouts**. Everything displayed comes from the backend API, and the server remains the final authority on seat availability and price.

## 2. Responsibilities

| Area | What is delivered |
|---|---|
| Catalog UI | Browse and search movies and live events, choose a date and a show timing |
| Seat map | Interactive map with colour-coded states: available (green), selected (blue), held (yellow), booked (red); keyboard accessible |
| Hold countdown | Live timer matching the server's 5-minute seat lock |
| Auth screens | Login and registration dialog |
| Booking summary | Selected seats, price breakdown, checkout trigger |
| Ticket view | Digital ticket with QR code and booking history |
| API client | One place for all backend calls, typed with shared TypeScript types |
| Agentic assistant | Chat-style assistant that books through the same public API |

## 3. Files Owned

```
frontend/
  index.html, package.json, package-lock.json
  tsconfig.json, vite.config.ts
  src/
    main.tsx                      application entry
    App.tsx                       composes screens and holds app state
    index.css                     styling
    api/api.ts                    all calls to /api/*
    types/index.ts                shared types matching backend DTOs
    components/
      Header.tsx                  navigation and user menu
      AuthModal.tsx               login / register dialog
      MovieCatalog.tsx            movies and events listing
      DateScroller.tsx            date selection
      SeatMap.tsx                 interactive seat map
      BookingSummary.tsx          seats, price and checkout
      TicketModal.tsx             digital ticket with QR code
      AgenticAssistant.tsx        AI assistant component
```

## 4. Screen Flow

```
[Header + MovieCatalog]
          |  choose a title
          v
[DateScroller]  choose a date
          |
          v
[Show list]  choose a timing
          |
          v
[SeatMap]  GET /api/shows/{id}/seats
          |  select seats (blue)
          v
[BookingSummary]  POST /api/seat-locks
          |-- 409 conflict --> [Refresh seat map, show message]
          v  countdown starts (5:00)
[Razorpay checkout]
          |-- timer ends or payment fails --> [Seats return to green]
          v
[TicketModal]  GET /api/tickets/{ref}  -> QR code ticket
```

## 5. Seat Map States

| State | Colour | Behaviour in the UI |
|---|---|---|
| Available | Green | Clickable, can be selected |
| Selected | Blue | Chosen locally, not yet locked on the server |
| Held | Yellow | Locked by someone for up to 5 minutes, not clickable |
| Booked | Red | Permanently reserved, not clickable |

The browser never decides whether a seat is free. After the user selects seats, the server answers the lock request, and the UI follows that answer.

## 6. Agentic AI Assistant (Near-Future Scope)

`AgenticAssistant.tsx` is the starting point of the agent layer. The plan is to grow it in stages:

| Stage | Focus | Outcome |
|---|---|---|
| 1 | Tool layer | Wrap the existing endpoints (search, seat map, lock, book) as clearly described tools |
| 2 | Chat booking | User asks in natural language; the agent searches shows and holds seats; payment stays manual |
| 3 | Recommendations and alerts | Suggestions from booking history; notifications when seats free up |
| 4 | Fraud and analytics | Behaviour scoring and natural-language admin reports (with the backend team) |

Safety rules for the assistant:

- It calls only the public REST API with the logged-in user's own session
- Payment always needs the user's explicit confirmation
- It never states a price or seat status that the server did not return

## 7. How to Run and Test This Part

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
npx tsc --noEmit       # type-check against the shared types
npm run build          # production build
```

The backend must be running on `http://localhost:8080`.

## 8. Testing Checklist

- [ ] `npx tsc --noEmit` passes with no errors
- [ ] Seat map shows all four states correctly
- [ ] Countdown matches the server lock time and releases seats on expiry
- [ ] A 409 response refreshes the map and tells the user
- [ ] Layout works on phone and desktop; seat map usable by keyboard
- [ ] No hardcoded prices or labels in the components

## 9. Hand-offs to Other Team Members

| Member | What is needed |
|---|---|
| Aditya Gupta (Backend foundation) | Stable response wrapper, catalog, show and auth endpoints, clear error codes |
| Akanksha Thakur (Booking, Payment) | Lock, booking, payment and ticket endpoints; Razorpay order and verification responses |
