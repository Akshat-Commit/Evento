/**
 * Where business rules get "now" from. Services depend on this instead of
 * calling new Date() directly, so tests can pin the time when they need to.
 */
export interface Clock {
  now(): Date;
}

/** The real clock used by the running app. */
export const systemClock: Clock = {
  now: () => new Date(),
};
