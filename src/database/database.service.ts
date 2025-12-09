// src/database/database.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
// 1. Extend PrismaClient to gain access to all your defined models (User, Session, etc.)
// 2. Implement lifecycle interfaces for connection management
export class DatabaseService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // Call the parent constructor (PrismaClient)
    super(); 
  }

  /**
   * Called automatically when the NestJS application starts up.
   * This is where the database connection is established.
   */
  async onModuleInit() {
    console.log("DatabaseService: Attempting to connect to database...");
    await this.$connect();
    console.log("DatabaseService: Connected successfully.");
  }

  /**
   * Called automatically when the NestJS application shuts down.
   * This ensures a clean disconnection to prevent resource leaks.
   */
  async onModuleDestroy() {
    console.log("DatabaseService: Disconnecting from database...");
    await this.$disconnect();
    console.log("DatabaseService: Disconnected successfully.");
  }
}