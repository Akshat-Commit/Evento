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

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** Strips private fields so the password hash can never leak in a response. */
export function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
