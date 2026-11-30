import React, { useEffect, useState } from 'react';
import {
  ContentItem,
  Seat,
  Venue,
  BookingTicket,
  Show,
  ShowSeat,
  TicketResponse,
} from './types';

import { api, AuthUser } from './api/api';

import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { DateScroller } from './components/DateScroller';
import { AgenticAssistant } from './components/AgenticAssistant';
import { MovieCatalog } from './components/MovieCatalog';
import { SeatMap } from './components/SeatMap';
import { BookingSummary } from './components/BookingSummary';
import { TicketModal } from './components/TicketModal';

function getStoredUser(): AuthUser | null {
  try {
    const token = localStorage.getItem('bookit_auth_token');
    const storedUser = localStorage.getItem('bookit_user');

    if (!token || !storedUser) return null;

    const user = JSON.parse(storedUser) as AuthUser;

    if (user.token !== token) return null;

    return user;
  } catch {
    return null;
  }
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDateText(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function createTicket(response: TicketResponse): BookingTicket {
  const qrCode = response.qrCodeBase64 || '';

  return {
    bookingReference: response.bookingRef,
    movieTitle: response.movieTitle,
    venueName: response.venueName,
    showTime: response.showTime,
    date: response.showDate,
    seats: response.seats,
    totalAmount: Number(response.totalAmount),
    qrCodeData: qrCode
      ? qrCode.startsWith('data:')
        ? qrCode
        : `data:image/png;base64,${qrCode}`
      : '',
  };
}

const App: React.FC = () => {
  // Theme
  const [isLightMode, setIsLightMode] = useState(false);

  // Authentication
  const [user, setUser] = useState<AuthUser | null>(getStoredUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Catalog and venues
  const [catalog, setCatalog] = useState<ContentItem[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedMovie, setSelectedMovie] = useState<ContentItem | null>(null);
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);

  // Date and show selection
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [shows, setShows] = useState<Show[]>([]);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);

  // Seats
  const [showSeats, setShowSeats] = useState<ShowSeat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<Map<string, Seat>>(
    new Map()
  );

  const [bookedSeats, setBookedSeats] = useState<Set<string>>(new Set());

  // Loading states
  const [loadingShows, setLoadingShows] = useState(false);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Ticket
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [confirmedTicket, setConfirmedTicket] =
    useState<BookingTicket | null>(null);

  // Load catalog and venues
  useEffect(() => {
    const loadData = async () => {
      try {
        const [catalogData, venueData] = await Promise.all([
          api.getCatalog(),
          api.getVenues(),
        ]);

        setCatalog(catalogData);
        setVenues(venueData);

        if (catalogData.length > 0) {
          setSelectedMovie(catalogData[0]);
        }

        if (venueData.length > 0) {
          setSelectedVenueId(venueData[0].id);
        }
      } catch (error) {
        console.error('Failed to load BOOKIT data:', error);
        alert('Unable to load movies and venues. Please refresh the page.');
      }
    };

    loadData();
  }, []);

  // Theme handling
  useEffect(() => {
    document.body.classList.toggle('light-mode', isLightMode);

    return () => {
      document.body.classList.remove('light-mode');
    };
  }, [isLightMode]);

  // Authentication
  const requireLogin = (): boolean => {
    if (user) return true;

    setIsAuthModalOpen(true);
    return false;
  };

  const handleAuthSuccess = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setIsAuthModalOpen(false);
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setSelectedSeats(new Map());
    alert('You have been logged out.');
  };

  // Load shows whenever movie or date changes
  useEffect(() => {
    if (!selectedMovie) return;

    let cancelled = false;

    const loadShows = async () => {
      setLoadingShows(true);
      setShows([]);
      setSelectedShow(null);
      setShowSeats([]);
      setSelectedSeats(new Map());

      try {
        const result = await api.getShows(
          selectedMovie.id,
          formatDate(selectedDate)
        );

        if (!cancelled) {
          setShows(result);
        }
      } catch (error) {
        console.error('Failed to load shows:', error);

        if (!cancelled) {
          setShows([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingShows(false);
        }
      }
    };

    loadShows();

    return () => {
      cancelled = true;
    };
  }, [selectedMovie, selectedDate]);

  // Load seats whenever show changes
  useEffect(() => {
    if (!selectedShow) {
      setShowSeats([]);
      return;
    }

    let cancelled = false;

    const loadSeats = async () => {
      setLoadingSeats(true);
      setSelectedSeats(new Map());

      try {
        const result = await api.getShowSeats(selectedShow.id);

        if (!cancelled) {
          setShowSeats(result);

          const booked = new Set<string>();

          result.forEach((seat) => {
            if (seat.state === 'BOOKED') {
              booked.add(
                `${seat.rowLabel}-${String(seat.seatNumber).padStart(2, '0')}`
              );
            }
          });

          setBookedSeats(booked);
        }
      } catch (error) {
        console.error('Failed to load show seats:', error);

        if (!cancelled) {
          setShowSeats([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingSeats(false);
        }
      }
    };

    loadSeats();

    return () => {
      cancelled = true;
    };
  }, [selectedShow]);

  // Movie selection
  const handleSelectMovie = (movie: ContentItem) => {
    setSelectedMovie(movie);
    setSelectedSeats(new Map());
    setSelectedShow(null);
  };

  // Date selection
  const handleSelectDate = (offset: number, dateObj: Date) => {
    setSelectedDayOffset(offset);
    setSelectedDate(dateObj);
    setSelectedSeats(new Map());
    setSelectedShow(null);
  };

  // Venue selection
  const handleSelectVenue = (venueId: number) => {
    setSelectedVenueId(venueId);

    const matchingShow = shows.find((show) => show.venueId === venueId);

    setSelectedShow(matchingShow ?? null);
    setSelectedSeats(new Map());
  };

  // Show selection
  const handleSelectShow = (show: Show) => {
    setSelectedShow(show);
    setSelectedVenueId(show.venueId);
    setSelectedSeats(new Map());
  };

  // Seat selection
  const handleToggleSeat = (seat: Seat) => {
    setSelectedSeats((previous) => {
      const next = new Map(previous);

      if (next.has(seat.id)) {
        next.delete(seat.id);
      } else {
        next.set(seat.id, seat);
      }

      return next;
    });
  };

  const handleDeselectSeat = (seatId: string) => {
    setSelectedSeats((previous) => {
      const next = new Map(previous);
      next.delete(seatId);
      return next;
    });
  };

  const handleClearAllSeats = () => {
    setSelectedSeats(new Map());
  };

  // AI seat selection
  const handleSetSelectedSeatsByAI = (seats: Seat[]) => {
    const next = new Map<string, Seat>();

    seats.forEach((seat) => {
      next.set(seat.id, seat);
    });

    setSelectedSeats(next);
  };

  // Hold seats
  const handleHoldSeats = async () => {
    if (!requireLogin()) return;

    if (!selectedShow) {
      alert('Please select a show first.');
      return;
    }

    if (selectedSeats.size === 0) {
      alert('Please select at least one seat.');
      return;
    }

    try {
      const seatIds = Array.from(selectedSeats.values())
        .map((seat) => seat.showSeatId)
        .filter((id): id is number => id != null);

      if (seatIds.length !== selectedSeats.size) {
        alert('Some selected seats have invalid IDs. Please refresh seats.');
        return;
      }

      await api.holdSeats(selectedShow.id, seatIds);

      alert(`Successfully held ${seatIds.length} seat(s).`);
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
          'Unable to hold seats. Please try again.'
      );
    }
  };

  // Refresh seats after booking
  const refreshSeats = async () => {
    if (!selectedShow) return;

    try {
      const result = await api.getShowSeats(selectedShow.id);
      setShowSeats(result);

      const booked = new Set<string>();

      result.forEach((seat) => {
        if (seat.state === 'BOOKED') {
          booked.add(
            `${seat.rowLabel}-${String(seat.seatNumber).padStart(2, '0')}`
          );
        }
      });

      setBookedSeats(booked);
    } catch (error) {
      console.error('Unable to refresh seats:', error);
    }
  };

  // Demo payment and booking
  const handleProceedPayment = async () => {
    if (!requireLogin()) return;

    if (!selectedShow || selectedSeats.size === 0) {
      alert('Please select a show and at least one seat.');
      return;
    }

    const seatIds = Array.from(selectedSeats.values())
      .map((seat) => seat.showSeatId)
      .filter((id): id is number => id != null);

    if (seatIds.length !== selectedSeats.size) {
      alert('Some selected seats have invalid IDs. Please refresh seats.');
      return;
    }

    setPaymentLoading(true);

    try {
      // Hold selected seats first
      await api.holdSeats(selectedShow.id, seatIds);

      // Create pending booking
      const booking = await api.createBooking(selectedShow.id, seatIds);

      if (!booking.razorpayOrderId) {
        throw new Error('Could not create demo payment order.');
      }

      // This is a demo confirmation only. No real money is charged.
      const paymentAccepted = window.confirm(
        `BOOKIT Demo Payment\n\n` +
          `Movie: ${selectedMovie?.title ?? booking.movieTitle}\n` +
          `Venue: ${booking.venueName}\n` +
          `Seats: ${booking.seats.join(', ')}\n` +
          `Total: ₹${Number(booking.totalAmount).toFixed(2)}\n\n` +
          `Click OK to simulate successful payment.\n` +
          `No real money will be charged.`
      );

      if (!paymentAccepted) {
        alert('Demo payment cancelled. Your seat hold will expire automatically.');
        return;
      }

      // Verify demo payment with backend
      const ticketResponse = await api.verifyPayment({
        razorpayOrderId: booking.razorpayOrderId,
        razorpayPaymentId: `MOCK_PAYMENT_${Date.now()}`,
        razorpaySignature: 'BOOKIT_DEMO_PAYMENT',
      });

      const ticket = createTicket(ticketResponse);

      setConfirmedTicket(ticket);
      setIsTicketModalOpen(true);
      setSelectedSeats(new Map());

      await refreshSeats();
    } catch (error: any) {
      console.error('Booking/payment error:', error);

      alert(
        error.response?.data?.message ||
          error.message ||
          'Booking failed. Please try again.'
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleCloseTicketModal = () => {
    setIsTicketModalOpen(false);
    setConfirmedTicket(null);
    setSelectedSeats(new Map());
    refreshSeats();
  };

  const selectedDateText = formatDateText(selectedDate);

  if (!selectedMovie) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        Loading BOOKIT Application...
      </div>
    );
  }

  return (
    <div className="bookit-app-container">
      <Header
        isDarkMode={!isLightMode}
        onToggleTheme={() => setIsLightMode((previous) => !previous)}
        selectedDateText={selectedDateText}
        user={user}
        onLoginClick={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <DateScroller
        selectedDayOffset={selectedDayOffset}
        onSelectDate={handleSelectDate}
      />

      <AgenticAssistant
        catalog={catalog}
        onSelectMovie={handleSelectMovie}
        onSetSelectedSeats={handleSetSelectedSeatsByAI}
        bookedSeats={bookedSeats}
      />

      <main className="app-workspace">
        <MovieCatalog
          catalog={catalog}
          selectedMovieId={selectedMovie.id}
          onSelectMovie={handleSelectMovie}
        />

        <SeatMap
          movie={selectedMovie}
          showSeats={showSeats}
          selectedSeats={selectedSeats}
          onToggleSeat={handleToggleSeat}
        />

        <BookingSummary
          movie={selectedMovie}
          venues={venues}
          shows={shows}
          selectedVenueId={selectedVenueId ?? 0}
          selectedShowId={selectedShow?.id ?? null}
          onSelectVenue={handleSelectVenue}
          onSelectShow={handleSelectShow}
          selectedSeats={selectedSeats}
          onDeselectSeat={handleDeselectSeat}
          onClearAllSeats={handleClearAllSeats}
          onProceedPayment={handleProceedPayment}
          onHoldSeats={handleHoldSeats}
          loadingShows={loadingShows}
          loadingSeats={loadingSeats || paymentLoading}
        />
      </main>

      <TicketModal
        isOpen={isTicketModalOpen}
        ticket={confirmedTicket}
        onClose={handleCloseTicketModal}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
};

export default App;