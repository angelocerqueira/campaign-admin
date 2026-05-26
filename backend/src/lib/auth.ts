import jwt from 'jsonwebtoken';
import type { MeResponse, UserRole } from 'shared';
import { env } from '../env.js';

export interface JwtClaims {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
}

export const DEMO_USER: MeResponse = {
  id: 'demo-user',
  name: 'Demo',
  email: 'demo@matilha.local',
  role: 'admin',
};

export const signToken = (claims: JwtClaims): { token: string; expiresAt: Date } => {
  const expiresAt = new Date(Date.now() + env.JWT_TTL_HOURS * 60 * 60 * 1000);
  const token = jwt.sign(claims, env.JWT_SECRET, { expiresIn: `${env.JWT_TTL_HOURS}h` });
  return { token, expiresAt };
};

export const verifyToken = (token: string): JwtClaims => {
  return jwt.verify(token, env.JWT_SECRET) as JwtClaims;
};
