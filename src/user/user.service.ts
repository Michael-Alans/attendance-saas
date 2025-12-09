// src/user/user.service.ts
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service'; 
import { User, Organization } from '@prisma/client'; 


@Injectable()
export class UserService {
  // Inject the DatabaseService
  constructor(private database: DatabaseService) {} 

  // 1. Find a user by their email (CRITICAL for login)
  async findUserByEmail(email: string): Promise<User | null> {
    return this.database.user.findUnique({ // <--- Using the connection here
      where: { email },
      include: { organization: true }, 
    });
  }

  // 2. Create a new user (CRITICAL for demo registration)
  async createUser(data: { email: string, passwordHash: string, organizationId: number }): Promise<User> {
    return this.database.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        role: 'MANAGER',
        organizationId: data.organizationId,
      },
      include: { organization: true },
    });
  }

  // 3. Find a specific organization (needed later for IP check lookup)
  async findOrganizationById(id: number): Promise<Organization | null> {
    return this.database.organization.findUnique({
        where: { id },
    });
  }
}