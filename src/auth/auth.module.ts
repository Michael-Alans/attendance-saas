// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module'; 
import { JwtModule } from '@nestjs/jwt'; 
import { PassportModule } from '@nestjs/passport'; // <-- NEW IMPORT
import { JwtStrategy } from './jwt.strategy';     // <-- NEW IMPORT

@Module({
  imports: [
    // This import grants AuthModule access to the UserService exported above
    UserModule, 
    PassportModule,
    // Configure JWT settings
    JwtModule.register({
      // IMPORTANT: Reading the generated key from your .env file is best practice
      secret: process.env.JWT_SECRET || 'secret',
      signOptions: { expiresIn: '60m' }, // Token valid for 60 minutes
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  // Exports: Makes AuthService and JwtModule available to secured routes later
  exports: [AuthService, JwtModule], 
})
export class AuthModule {}