
import React from 'react';
import { ContentItem, Seat, Show, Venue } from '../types';

interface BookingSummaryProps {
  movie: ContentItem;
  venues: Venue[];
  shows: Show[];
  selectedVenueId: number;
  selectedShowId: number | null;
  onSelectVenue: (id: number) => void;
  onSelectShow: (show: Show) => void;
  selectedSeats: Map<string, Seat>;
  onDeselectSeat: (id: string) => void;
  onClearAllSeats: () => void;
  onProceedPayment: () => void;
  onHoldSeats: () => void;
  loadingShows: boolean;
  loadingSeats: boolean;
}

export const BookingSummary: React.FC<BookingSummaryProps> = ({
  movie,
  venues,
  shows,
  selectedVenueId,
  selectedShowId,
  onSelectVenue,
  onSelectShow,
  selectedSeats,
  onDeselectSeat,
  onClearAllSeats,
  onProceedPayment,
  onHoldSeats,
  loadingShows,
  loadingSeats
}) => {
  const selectedList = Array.from(selectedSeats.values());
  const count = selectedList.length;
  const totalAmount = selectedList.reduce(
    (sum, seat) => sum + seat.price,
    0
  );

  // Only show showtimes belonging to the selected venue
  const venueShows = shows.filter(
    (show) => show.venueId === selectedVenueId
  );

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${String(minutes).padStart(2, '0')} ${suffix}`;
  };

  const formatShow = (show: Show) =>
    `${formatTime(show.startTime)} - ${formatTime(show.endTime)}`;

  return (
    <aside className="column-card">
      <div className="selected-movie-info">
        <h1 className="movie-headline">{movie.title}</h1>

        <div className="genre-tag-list">
          {movie.genres.map((genre) => (
            <span key={genre} className="genre-tag">
              {genre}
            </span>
          ))}
        </div>
      </div>

      <div className="section-subtitle">
        <span>Select Venue</span>
      </div>

      <select
        className="venue-select"
        value={selectedVenueId}
        onChange={(e) => onSelectVenue(Number(e.target.value))}
      >
        {venues.map((venue) => (
          <option key={venue.id} value={venue.id}>
            {venue.name} ({venue.city})
          </option>
        ))}
      </select>

      <div className="section-subtitle">
        <span>Select Showtime</span>
      </div>

      {loadingShows ? (
        <p>Loading available shows...</p>
      ) : venueShows.length === 0 ? (
        <p>No shows available for this venue and date.</p>
      ) : (
        <div className="showtime-chips">
          {venueShows.map((show) => (
            <button
              key={show.id}
              type="button"
              className={`time-chip ${
                selectedShowId === show.id ? 'active' : ''
              }`}
              onClick={() => onSelectShow(show)}
            >
              {formatShow(show)}
            </button>
          ))}
        </div>
      )}

      <div className="section-subtitle">
        <span>Selected Seats ({count})</span>

        {count > 0 && (
          <button
            type="button"
            onClick={onClearAllSeats}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="selected-chips-container">
        {count === 0 ? (
          <div
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              padding: '8px 0'
            }}
          >
            Select available seats from the seat map.
          </div>
        ) : (
          selectedList.map((seat) => (
            <div key={seat.id} className="selected-seat-chip">
              <div className="seat-chip-info">
                <span>
                  Row {seat.rowLabel} · Seat {seat.seatNumber}
                </span>

                <span
                  style={{
                    fontSize: '0.7rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  ({seat.category})
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <span className="seat-chip-price">
                  ₹{seat.price.toFixed(2)}
                </span>

                <button
                  type="button"
                  className="seat-remove-btn"
                  title="Remove seat"
                  onClick={() => onDeselectSeat(seat.id)}
                >
                  ×
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="price-breakdown">
        <div className="price-row">
          <span>
            {count} Ticket{count === 1 ? '' : 's'}
          </span>
          <span>₹{totalAmount.toFixed(2)}</span>
        </div>

        <div className="price-row total">
          <span>Total Amount</span>
          <span className="total-amount">
            ₹{totalAmount.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="action-buttons-group">
        <button
          type="button"
          className="primary-btn"
          disabled={count === 0 || !selectedShowId || loadingSeats}
          onClick={onProceedPayment}
        >
          {loadingSeats
            ? 'Loading seats...'
            : `Continue · ₹${totalAmount.toFixed(2)}`}
        </button>

        <button
          type="button"
          className="secondary-btn"
          disabled={count === 0 || !selectedShowId || loadingSeats}
          onClick={onHoldSeats}
        >
          Hold Seats (10 Mins)
        </button>
      </div>
    </aside>
  );
};

