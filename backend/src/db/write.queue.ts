/**
 * Runs database write transactions one at a time, in the order they arrive.
 *
 * SQLite allows only one writer at a time. When many bookings arrive together, their
 * transactions otherwise fight over the write lock and some starve until Prisma's 5s
 * transaction timeout ends them with a server error (seen on Linux, which the CI and
 * Render use). Queued, each transaction takes milliseconds and never waits on the lock.
 */
export class WriteQueue {
  private last: Promise<unknown> = Promise.resolve();

  run<T>(work: () => Promise<T>): Promise<T> {
    const result = this.last.then(work);
    // The next write waits for this one to settle, whether it succeeds or fails.
    this.last = result.catch(() => undefined);
    return result;
  }
}
