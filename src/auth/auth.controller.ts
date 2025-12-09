// src/auth/auth.controller.ts
import { Controller, Post, Body, UsePipes, ValidationPipe, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}

  // === LOGIN ENDPOINT ===
  @Post('login')
  @UsePipes(new ValidationPipe({ transform: true }))
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(
      loginDto.email,
      loginDto.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(user);
  }

  // === TEMPORARY REGISTER ENDPOINT (MVP Setup) ===
  @Post('register-demo-host')
  @UsePipes(new ValidationPipe({ transform: true }))
  async registerDemoHost(@Body() body: LoginDto) {
    // Requires Organization ID 1 to exist in the DB!
    const DEMO_ORG_ID = 1; 

    // Check if user already exists
    const existingUser = await this.userService.findUserByEmail(body.email);
    if (existingUser) {
      throw new HttpException('User already exists', HttpStatus.CONFLICT);
    }
    
    // Hash the password
    const SALT_ROUNDS = 10;
    const passwordHash = await bcrypt.hash(body.password, SALT_ROUNDS);

    // Create the user
    const newUser = await this.userService.createUser({
        email: body.email,
        passwordHash,
        organizationId: DEMO_ORG_ID,
    });

    // Logs the user in immediately
    return this.authService.login(newUser);
  }
}