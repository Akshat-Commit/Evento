import { EventRepository } from '../../src/events/event.repository';
import { EventsService } from '../../src/events/events.service';
import { Clock } from '../../src/shared/clock';

/**
 * The end of the live window, with the clock pinned: listing and search ask the repository for events
 * that started after exactly 3 hours ago, so a show is listed for its first 3 hours and gone after.
 * (The repository keeps events whose date is strictly after this cut-off.)
 */
describe('EventsService: how long a show stays listed', () => {
  const now = new Date('2027-05-24T13:30:00.000Z');
  const threeHoursAgo = new Date('2027-05-24T10:30:00.000Z');

  function serviceAt(moment: Date) {
    const clock: Clock = { now: () => moment };
    const events = {
      findUpcoming: jest.fn().mockResolvedValue([]),
      search: jest.fn().mockResolvedValue([]),
    } as unknown as EventRepository;
    return { service: new EventsService(events, clock), events };
  }

  it('lists events that started less than exactly 3 hours ago', async () => {
    const { service, events } = serviceAt(now);

    await service.listUpcoming();

    expect(events.findUpcoming).toHaveBeenCalledWith(threeHoursAgo);
  });

  it('searches with the same 3-hour cut-off', async () => {
    const { service, events } = serviceAt(now);

    await service.search({ name: 'fest' });

    expect(events.search).toHaveBeenCalledWith({ name: 'fest' }, threeHoursAgo);
  });
});
