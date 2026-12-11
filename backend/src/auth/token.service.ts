import jwt from 'jsonwebtoken';

/** What we put inside a login token: who the user is and what they may do. */
export interface TokenPayload {
  sub: number;
  role: string;
}

/** Creates and checks signed login tokens. Callers depend on this interface, not on jsonwebtoken. */
export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Returns the payload of a valid token. Throws if the token is malformed, tampered with or expired. */
  verify(token: string): TokenPayload;
}

const TOKEN_LIFETIME = '24h';

/** Pinning the algorithm stops attackers from switching it (e.g. to "none") in a forged token. */
const ALGORITHM = 'HS256';

/** TokenService backed by JSON Web Tokens, signed with a server-side secret. */
export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: TOKEN_LIFETIME, algorithm: ALGORITHM });
  }

  verify(token: string): TokenPayload {
    const decoded = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
    const { sub, role } = decoded as unknown as Partial<TokenPayload>;

    if (typeof sub !== 'number' || typeof role !== 'string') {
      throw new Error('Token payload is missing the user id or role');
    }
    return { sub, role };
  }
}
