/** The admin role. Admins are only created by the seed script (decision D1). */
export const ADMIN_ROLE = 'ADMIN';

/** A user as stored in the database (includes the password hash). */
export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
}

/** A user as it is safe to send to clients: never includes the password hash. */
export type PublicUser = Omit<UserRecord, 'passwordHash'>;

/** The data needed to save a new user (the password is already hashed). */
export type NewUser = Pick<UserRecord, 'name' | 'email' | 'passwordHash'>;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** What a successful login returns: a signed token plus the safe user details. */
export interface LoginResult {
  token: string;
  user: PublicUser;
}

/** Strips private fields so the password hash can never leak in a response. */
export function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
