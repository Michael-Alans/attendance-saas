// src/auth/auth.service.ts
import { Injectable } from '@nestjs/common';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt'; 
import { JwtService } from '@nestjs/jwt'; 

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  // 1. Validates the user's credentials 
  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.userService.findUserByEmail(email);

    if (user && (await bcrypt.compare(pass, user.passwordHash))) {
      // Password matches. Return user data (excluding the hash).
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  // 2. Creates the JWT for the logged-in user
  async login(user: any) {
    const payload = { 
        email: user.email, 
        sub: user.id, 
        orgId: user.organizationId 
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
          id: user.id,
          email: user.email,
          role: user.role,
          organizationName: user.organization.name 
      }
    };
  }
}