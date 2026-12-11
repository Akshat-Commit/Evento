import jwt from 'jsonwebtoken';

/** What we put inside a login token: who the user is and what they may do. */
export interface TokenPayload {
  sub: number;
  role: string;
}

/** Creates signed login tokens. The service depends on this interface, not on jsonwebtoken. */
export interface TokenService {
  sign(payload: TokenPayload): string;
}

const TOKEN_LIFETIME = '24h';

/** TokenService backed by JSON Web Tokens, signed with a server-side secret. */
export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: TOKEN_LIFETIME });
  }
}
