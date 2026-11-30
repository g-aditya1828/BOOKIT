
import React from 'react';
import { BookingTicket } from '../types';

interface TicketModalProps {
  isOpen: boolean;
  ticket: BookingTicket | null;
  onClose: () => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({
  isOpen,
  ticket,
  onClose
}) => {
  if (!isOpen || !ticket) return null;

  return (
    <div className="modal-backdrop open">
      <div className="ticket-modal">
        <div className="ticket-header">
          <div className="ticket-brand">BOOKIT OFFICIAL E-TICKET</div>
          <h3 className="ticket-movie-title">{ticket.movieTitle}</h3>
        </div>

        <div className="ticket-body">
          <div className="ticket-details-grid">
            <div className="ticket-data-item">
              <div className="t-label">Venue</div>
              <div className="t-val">{ticket.venueName}</div>
            </div>

            <div className="ticket-data-item">
              <div className="t-label">Date & Time</div>
              <div className="t-val">
                {ticket.date} · {ticket.showTime}
              </div>
            </div>

            <div className="ticket-data-item">
              <div className="t-label">Seats</div>
              <div className="t-val">
                {ticket.seats.join(', ')}
              </div>
            </div>

            <div className="ticket-data-item">
              <div className="t-label">Amount Paid</div>
              <div className="t-val">
                ₹{ticket.totalAmount.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="qr-container">
            {ticket.qrCodeData ? (
              <img
                src={ticket.qrCodeData}
                alt="Booking QR code"
                width={160}
                height={160}
                style={{
                  display: 'block',
                  margin: '0 auto',
                  background: '#ffffff',
                  padding: 8,
                  borderRadius: 8,
                  objectFit: 'contain'
                }}
              />
            ) : (
              <p>QR code unavailable</p>
            )}
          </div>

          <div className="ticket-reference">
            REF: {ticket.bookingReference}
          </div>

          <button
            className="primary-btn"
            onClick={onClose}
            style={{ width: '100%' }}
          >
            Done & Save Ticket
          </button>
        </div>
      </div>
    </div>
  );
};
