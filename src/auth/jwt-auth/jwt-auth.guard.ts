// src/auth/jwt-auth/jwt-auth.guard.ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport'; // <-- Import AuthGuard

@Injectable()
// Extend the standard AuthGuard, specifying the 'jwt' strategy.
// This handles reading the token, verifying the signature, and throwing a 401 if invalid.
export class JwtAuthGuard extends AuthGuard('jwt') {
    // We don't need the canActivate logic, AuthGuard handles it.
}