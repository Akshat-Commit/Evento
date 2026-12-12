import { apiRequest } from './client'

/** A user as the API returns it (never includes the password). */
export interface User {
  id: number
  name: string
  email: string
  role: 'USER' | 'ADMIN'
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface LoginResult {
  token: string
  user: User
}

export async function registerUser(input: RegisterInput): Promise<User> {
  const { user } = await apiRequest<{ user: User }>('/auth/register', { method: 'POST', body: input })
  return user
}

export function loginUser(input: LoginInput): Promise<LoginResult> {
  return apiRequest<LoginResult>('/auth/login', { method: 'POST', body: input })
}
