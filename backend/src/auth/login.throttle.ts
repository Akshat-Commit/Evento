import { TooManyRequestsError } from '../errors/app.errors';
import { Clock } from '../shared/clock';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

interface FailureRecord {
  count: number;
  firstFailureAt: number;
}

/**
 * Slows down password guessing: after 5 failed logins for one email within
 * 15 minutes, that email is blocked (429) until the 15 minutes are over.
 * Kept in memory, which is enough for a single server process.
 */
export class LoginThrottle {
  private readonly failures = new Map<string, FailureRecord>();

  constructor(private readonly clock: Clock) {}

  /** Throws TooManyRequestsError while the email is blocked. */
  assertAllowed(email: string): void {
    const record = this.activeRecord(email);
    if (record && record.count >= MAX_FAILURES) {
      throw new TooManyRequestsError('Too many failed login attempts, try again later');
    }
  }

  recordFailure(email: string): void {
    const record = this.activeRecord(email);
    if (record) {
      record.count += 1;
    } else {
      this.failures.set(email, { count: 1, firstFailureAt: this.clock.now().getTime() });
    }
  }

  /** A successful login clears the email's failures. */
  reset(email: string): void {
    this.failures.delete(email);
  }

  /** The email's failures inside the current window; older ones are forgotten. */
  private activeRecord(email: string): FailureRecord | undefined {
    const record = this.failures.get(email);
    if (record && this.clock.now().getTime() - record.firstFailureAt >= WINDOW_MS) {
      this.failures.delete(email);
      return undefined;
    }
    return record;
  }
}
