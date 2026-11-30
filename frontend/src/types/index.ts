
export type ContentType = 'MOVIE' | 'LIVE_EVENT';
export type SeatCategory = 'SILVER' | 'GOLD' | 'PLATINUM';
export type SeatStatus = 'AVAILABLE' | 'SELECTED' | 'BOOKED' | 'HELD';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface ContentItem {
  id: number;
  title: string;
  description?: string;
  contentType: ContentType;
  genres: string[];
  durationMinutes: number;
  posterUrl: string;
  basePrice: number;
}

export interface Seat {
  id: string;
  showSeatId?: number;
  rowLabel: string;
  seatNumber: number;
  category: SeatCategory;
  price: number;
  status: SeatStatus;
}

export interface Venue {
  id: number;
  name: string;
  city: string;
  screenName: string;
}

export interface Show {
  id: number;
  contentId: number;
  contentTitle: string;
  screenId: number;
  screenName: string;
  venueId: number;
  venueName: string;
  venueCity: string;
  showDate: string;
  startTime: string;
  endTime: string;
  basePrice: number;
  status: string;
  language: string;
}

export interface ShowSeat {
  id: number;
  seatId: number;
  rowLabel: string;
  seatNumber: number;
  category: SeatCategory;
  state: 'AVAILABLE' | 'HELD' | 'BOOKED';
  price: number;
  holdExpiresAt: string | null;
}

export interface BookingTicket {
  bookingReference: string;
  movieTitle: string;
  venueName: string;
  showTime: string;
  date: string;
  seats: string[];
  totalAmount: number;
  qrCodeData: string;
}

export interface BookingResponse {
  bookingId: number;
  bookingRef: string;
  movieTitle: string;
  venueName: string;
  venueCity: string;
  showDate: string;
  showTime: string;
  seats: string[];
  totalAmount: number;
  status: BookingStatus;
  razorpayOrderId: string | null;
  razorpayKeyId: string | null;
  createdAt: string;
}

export interface TicketResponse {
  ticketId: number;
  ticketRef: string;
  bookingRef: string;
  movieTitle: string;
  venueName: string;
  venueCity: string;
  showDate: string;
  showTime: string;
  seats: string[];
  totalAmount: string;
  qrCodeBase64: string;
  issuedAt: string;
}
