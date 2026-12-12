/**
 * An expected error that should reach the client as a clear message
 * with a specific HTTP status (unlike unexpected crashes, which become 500).
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** 400: the request's input is missing or invalid. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

/** 401: the caller could not be identified (bad credentials or missing/invalid token). */
export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(message, 401);
  }
}

/** 403: the caller is known but not allowed to do this (e.g. a non-admin on an admin route). */
export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(message, 403);
  }
}

/** 409: the request clashes with existing data, e.g. a duplicate email. */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

/** 404: the thing the request points at does not exist. */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
  }
}

/** 429: the caller has tried too often and must wait before trying again. */
export class TooManyRequestsError extends AppError {
  constructor(message: string) {
    super(message, 429);
  }
}
