import { BookingRepository } from '../../src/bookings/booking.repository';
import { BookingRecord } from '../../src/bookings/booking.types';
import { BookingsService } from '../../src/bookings/bookings.service';
import { EventRepository } from '../../src/events/event.repository';
import { EventRecord } from '../../src/events/event.types';
import { Clock } from '../../src/shared/clock';

/**
 * The "no past events" rule at its exact edge, with the clock pinned: an event that starts at this
 * very millisecond can no longer be booked or cancelled, while one a millisecond away still can.
 * The HTTP tests use events an hour away; these guard the comparison itself (<= now, not < now).
 */
describe('BookingsService: the moment an event starts', () => {
  const startsAt = new Date('2027-05-24T10:30:00.000Z');
  const oneMsBefore = new Date(startsAt.getTime() - 1);

  const event: EventRecord = {
    id: 7,
    code: 'FEST-2027',
    name: 'Summer Music Fest',
    venue: 'Indore, MP',
    category: 'concert',
    date: startsAt,
    ticketPrice: 1499,
    seatsAvailable: 500,
    posterUrl: null,
    description: null,
  };

  const booking: BookingRecord = {
    id: 3,
    userId: 1,
    eventId: event.id,
    tickets: 2,
    totalPrice: 2998,
    bookedAt: new Date('2027-05-01T09:00:00.000Z'),
    status: 'CONFIRMED',
    event: { id: event.id, name: event.name, venue: event.venue, date: startsAt },
  };

  /** A service whose clock always says `now`, over in-memory fakes holding the one event and booking. */
  function serviceAt(now: Date) {
    const clock: Clock = { now: () => now };
    const events = { findById: jest.fn().mockResolvedValue(event) } as unknown as EventRepository;
    const bookings = {
      createWithSeatDecrement: jest.fn().mockResolvedValue(booking),
      findById: jest.fn().mockResolvedValue(booking),
      cancelAndReturnSeats: jest.fn().mockResolvedValue({ ...booking, status: 'CANCELLED' }),
    } as unknown as BookingRepository;
    return { service: new BookingsService(events, bookings, clock), bookings };
  }

  it('refuses to book at the exact moment the event starts, and takes no seats', async () => {
    const { service, bookings } = serviceAt(startsAt);

    await expect(service.book(1, event.id, 2)).rejects.toThrow('Event has already started');
    expect(bookings.createWithSeatDecrement).not.toHaveBeenCalled();
  });

  it('still books one millisecond before the event starts', async () => {
    const { service, bookings } = serviceAt(oneMsBefore);

    await service.book(1, event.id, 2);

    expect(bookings.createWithSeatDecrement).toHaveBeenCalledWith({ userId: 1, eventId: event.id, tickets: 2, totalPrice: 2998 });
  });

  it('refuses to cancel at the exact moment the event starts, and returns no seats', async () => {
    const { service, bookings } = serviceAt(startsAt);

    await expect(service.cancel(1, booking.id)).rejects.toThrow('Event has already started');
    expect(bookings.cancelAndReturnSeats).not.toHaveBeenCalled();
  });

  it('still cancels one millisecond before the event starts', async () => {
    const { service, bookings } = serviceAt(oneMsBefore);

    await service.cancel(1, booking.id);

    expect(bookings.cancelAndReturnSeats).toHaveBeenCalledWith(booking);
  });
});
