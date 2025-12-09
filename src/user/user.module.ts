// src/user/user.module.ts
import { Module } from '@nestjs/common';
import { UserService } from './user.service';

@Module({
  // Providers: Declares the service used within this module
  providers: [UserService],
  // Exports: Makes UserService available to any module that imports UserModule
  exports: [UserService], 
})
export class UserModule {}