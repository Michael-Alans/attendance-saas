// src/auth/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';

// Define the shape of the payload coming out of the JWT token
export interface JwtPayload {
  email: string;
  sub: number; // User ID
  orgId: number; // Organization ID
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      // 1. How to get the token (Bearer token in the header)
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), 
      // 2. Secret to verify the token signature (from your .env/config)
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'secret',
    });
  }

  // 3. This function runs after the token is verified and attaches the payload to req.user
  async validate(payload: JwtPayload) {
    // FIX APPLIED: Changed 'id' to 'sub' to match the controller's expectation (host.sub)
    return { 
        sub: payload.sub,      // <-- CRITICAL FIX: Ensures req.user.sub is available
        email: payload.email, 
        orgId: payload.orgId 
    };
  }
}