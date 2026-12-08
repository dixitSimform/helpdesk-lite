import type { Role } from '@prisma/client';
import type { Request } from 'express';

// What we sign into the JWT: the agent's id (sub), email and role; never put secrets such as the password hash in here
export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}

// An agent as the API returns it: everything except passwordHash
export interface PublicAgent {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

// What login and register return
export interface AuthResponse {
  accessToken: string;
  user: PublicAgent;
}

// An Express request after JwtAuthGuard has verified the token and attached its payload
export type AuthenticatedRequest = Request & { user: JwtPayload };
