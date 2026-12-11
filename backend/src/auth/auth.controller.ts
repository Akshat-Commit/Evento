import { Request, Response } from 'express';
import { AuthService } from './auth.service';

/** Translates HTTP requests into AuthService calls and results into HTTP responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body;
    const user = await this.authService.register({ name, email, password });
    res.status(201).json({ user });
  };
}
