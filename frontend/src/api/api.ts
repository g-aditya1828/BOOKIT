
import axios from 'axios';
import {
  ContentItem,
  Venue,
  BookingResponse,
  TicketResponse,
  Show,
  ShowSeat
} from '../types';

export interface AuthUser {
  token: string;
  email: string;
  name: string;
  role: string;
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT token to every API request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('bookit_auth_token');

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

const MOVIE_PRICES: Record<number, number> = {
  1: 220,
  2: 200,
  3: 180,
  4: 210,
  5: 190,
  6: 250
};

const fallbackMovies: ContentItem[] = [
  {
    id: 1,
    title: 'Godzilla x Kong: The New Empire',
    contentType: 'MOVIE',
    genres: ['Sci-Fi', 'Action'],
    durationMinutes: 115,
    posterUrl: 'https://image.tmdb.org/t/p/w500/bQ2ywkch09pqGoG6jzWchC9N94P.jpg',
    basePrice: 220
  },
  {
    id: 2,
    title: 'Ghostbusters: Frozen Empire',
    contentType: 'MOVIE',
    genres: ['Comedy', 'Fantasy', 'Adventure'],
    durationMinutes: 115,
    posterUrl: 'https://image.tmdb.org/t/p/w500/e1J2oNzL0K94o3L5en49bp5bQDI.jpg',
    basePrice: 200
  },
  {
    id: 3,
    title: 'Arthur The King',
    contentType: 'MOVIE',
    genres: ['Adventure', 'Drama'],
    durationMinutes: 107,
    posterUrl: 'https://image.tmdb.org/t/p/w500/gxVcBcZt1L5j8cW2G3n8W1aP5q7.jpg',
    basePrice: 180
  },
  {
    id: 4,
    title: 'Exhuma',
    contentType: 'MOVIE',
    genres: ['Horror', 'Mystery'],
    durationMinutes: 134,
    posterUrl: 'https://image.tmdb.org/t/p/w500/kCGlIMHnOm8JPXq3rXM6c5vP5eT.jpg',
    basePrice: 210
  },
  {
    id: 5,
    title: 'Kung Fu Panda 4',
    contentType: 'MOVIE',
    genres: ['Animation', 'Action', 'Family'],
    durationMinutes: 94,
    posterUrl: 'https://image.tmdb.org/t/p/w500/kDp1vUBnMpe8ak4rjgl3cLELqjU.jpg',
    basePrice: 190
  },
  {
    id: 6,
    title: 'Dune: Part Two',
    contentType: 'MOVIE',
    genres: ['Sci-Fi', 'Adventure'],
    durationMinutes: 166,
    posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    basePrice: 250
  }
];

export const api = {

  // ---------------- AUTHENTICATION ----------------

  async login(email: string, password: string): Promise<AuthUser> {
    const response = await apiClient.post<AuthUser>('/auth/login', {
      email,
      password
    });

    localStorage.setItem('bookit_auth_token', response.data.token);
    localStorage.setItem('bookit_user', JSON.stringify(response.data));

    return response.data;
  },

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<AuthUser> {
    const response = await apiClient.post<AuthUser>('/auth/register', {
      name,
      email,
      password
    });

    localStorage.setItem('bookit_auth_token', response.data.token);
    localStorage.setItem('bookit_user', JSON.stringify(response.data));

    return response.data;
  },

  logout(): void {
    localStorage.removeItem('bookit_auth_token');
    localStorage.removeItem('bookit_user');
  },

  // ---------------- CONTENT ----------------

  async getCatalog(): Promise<ContentItem[]> {
    try {
      const response = await apiClient.get('/content');

      if (!Array.isArray(response.data)) {
        throw new Error('Invalid catalog response');
      }

      return response.data.map((item: any): ContentItem => ({
        id: Number(item.id),
        title: item.title,
        description: item.description,
        contentType: item.contentType,
        genres: Array.isArray(item.genres) ? item.genres : [],
        durationMinutes: Number(
          item.durationMinutes ?? item.durationMins ?? 0
        ),
        posterUrl: item.posterUrl ?? '',
        basePrice: Number(
          item.basePrice ??
          item.price ??
          MOVIE_PRICES[Number(item.id)] ??
          200
        )
      }));
    } catch (error) {
      console.error('Catalog API failed:', error);
      return fallbackMovies;
    }
  },

  // ---------------- VENUES ----------------

  async getVenues(): Promise<Venue[]> {
    const response = await apiClient.get('/venues');
    return response.data;
  },

  // ---------------- SHOWS ----------------

  async getShows(
    contentId: number,
    date: string
  ): Promise<Show[]> {
    const response = await apiClient.get('/shows', {
      params: {
        contentId,
        date
      }
    });

    if (!Array.isArray(response.data)) {
      throw new Error('Invalid shows response from server');
    }

    return response.data;
  },

  // ---------------- SEATS ----------------

  async getShowSeats(showId: number): Promise<ShowSeat[]> {
    const response = await apiClient.get(`/shows/${showId}/seats`);

    if (!Array.isArray(response.data)) {
      throw new Error('Invalid seats response from server');
    }

    return response.data;
  },

  // ---------------- SEAT HOLD ----------------

  async holdSeats(
    showId: number,
    seatIds: number[]
  ): Promise<void> {
    await apiClient.post('/seat-locks', {
      showId,
      seatIds
    });
  },

  // ---------------- CREATE BOOKING ----------------

  async createBooking(
    showId: number,
    seatIds: number[]
  ): Promise<BookingResponse> {
    const response = await apiClient.post<BookingResponse>('/bookings', {
      showId,
      seatIds
    });

    return response.data;
  },

  // ---------------- VERIFY PAYMENT ----------------

  async verifyPayment(payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<TicketResponse> {
    const response = await apiClient.post<TicketResponse>(
      '/payments/verify',
      payload
    );

    return response.data;
  }
};
