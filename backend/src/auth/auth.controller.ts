import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { validateRegisterInput } from './auth.validation';

/** Translates HTTP requests into AuthService calls and results into HTTP responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = validateRegisterInput(req.body);
    const user = await this.authService.register(input);
    res.status(201).json({ user });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const result = await this.authService.login({ email, password });
    res.status(200).json(result);
  };
}
