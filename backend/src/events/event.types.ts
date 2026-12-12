/** The kinds of event Evento supports. */
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type Category = (typeof CATEGORIES)[number];

/** An event as stored and as returned to clients. */
export interface EventRecord {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  date: Date;
  ticketPrice: number;
  seatsAvailable: number;
  /** Poster image: a site path under /posters/ or an https:// address; null when the event has none. */
  posterUrl: string | null;
}

/** The data needed to create an event (everything except the id); the poster is optional. */
export type CreateEventInput = Omit<EventRecord, 'id' | 'posterUrl'> & { posterUrl?: string | null };

/** The fields an admin may change; any subset (decision D5: partial update). */
export type UpdateEventInput = Partial<CreateEventInput>;

/** Optional search filters; every filter that is set must match (AND). Ranges are inclusive. */
export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: Category;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
}
