
import React from 'react';
import { ContentItem, Seat, ShowSeat } from '../types';

interface SeatMapProps {
  movie: ContentItem;
  showSeats: ShowSeat[];
  selectedSeats: Map<string, Seat>;
  onToggleSeat: (seat: Seat) => void;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  movie,
  showSeats,
  selectedSeats,
  onToggleSeat
}) => {
  const rows = Array.from(
    new Set(showSeats.map((seat) => seat.rowLabel))
  ).sort();

  const getSeatLabel = (seat: ShowSeat) =>
    `${seat.rowLabel}-${String(seat.seatNumber).padStart(2, '0')}`;

  const renderSeat = (backendSeat: ShowSeat) => {
    const seatLabel = getSeatLabel(backendSeat);
    const isSelected = selectedSeats.has(seatLabel);

    const isBooked = backendSeat.state === 'BOOKED';
    const isHeld = backendSeat.state === 'HELD';

    const seat: Seat = {
      id: seatLabel,
      showSeatId: backendSeat.id,
      rowLabel: backendSeat.rowLabel,
      seatNumber: backendSeat.seatNumber,
      category: backendSeat.category,
      price: Number(backendSeat.price),
      status: isSelected
        ? 'SELECTED'
        : isBooked
          ? 'BOOKED'
          : isHeld
            ? 'HELD'
            : 'AVAILABLE'
    };

    let className = 'seat-btn';

    if (isBooked) className += ' booked';
    else if (isHeld) className += ' held';
    else if (isSelected) className += ' selected';
    else className += ' available';

    return (
      <button
        key={backendSeat.id}
        type="button"
        className={className}
        disabled={isBooked || isHeld}
        title={`Seat ${seatLabel} (${seat.category} - ₹${seat.price})`}
        onClick={() => onToggleSeat(seat)}
      >
        <span>{backendSeat.seatNumber}</span>
        <div
          className={`seat-cat-dot seat-cat-${backendSeat.category.toLowerCase()}`}
        />
      </button>
    );
  };

  return (
    <section className="column-card">
      <div className="seat-map-wrapper">
        <div className="screen-header">
          <h2 className="screen-title">
            Select Seat for {movie.title}
          </h2>
          <div className="cinema-screen" />
        </div>

        {showSeats.length === 0 ? (
          <div className="empty-seats-message">
            No seats are available for this show.
          </div>
        ) : (
          <div className="seats-grid-container">
            {rows.map((rowLabel) => {
              const rowSeats = showSeats
                .filter((seat) => seat.rowLabel === rowLabel)
                .sort((a, b) => a.seatNumber - b.seatNumber);

              const middle = Math.ceil(rowSeats.length / 2);

              return (
                <div key={rowLabel} className="seat-row">
                  <div className="row-label">{rowLabel}</div>

                  <div className="seats-row-group">
                    {rowSeats.slice(0, middle).map(renderSeat)}
                  </div>

                  <div className="aisle-gap" />

                  <div className="seats-row-group">
                    {rowSeats.slice(middle).map(renderSeat)}
                  </div>

                  <div className="row-label">{rowLabel}</div>
                </div>
              );
            })}
          </div>
        )}

        <div className="seat-legend">
          <div className="legend-item">
            <div
              className="legend-dot"
              style={{
                background: 'var(--seat-available)',
                border: '1px solid #ccc'
              }}
            />
            <span>Available</span>
          </div>

          <div className="legend-item">
            <div
              className="legend-dot"
              style={{ background: 'var(--seat-selected)' }}
            />
            <span>Selected</span>
          </div>

          <div className="legend-item">
            <div
              className="legend-dot"
              style={{ background: 'var(--seat-booked)' }}
            />
            <span>Booked</span>
          </div>

          <div className="legend-item">
            <div
              className="legend-dot"
              style={{ background: 'var(--seat-held)' }}
            />
            <span>Held</span>
          </div>
        </div>
      </div>
    </section>
  );
};
