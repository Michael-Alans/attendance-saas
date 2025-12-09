// src/session/session.service.ts
import { 
  Injectable, 
  InternalServerErrorException, 
  HttpException, 
  HttpStatus
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Session, AttendanceRecord } from '@prisma/client'; 
import { addMinutes } from 'date-fns';

@Injectable()
export class SessionService {
constructor(private database: DatabaseService) {}

/**
 * Generates a random 4-digit numeric PIN.
 */
private generatePin(): string {
  // Generate a random number between 1000 and 9999
  const pin = Math.floor(1000 + Math.random() * 9000).toString();
  return pin;
}

// === HOST METHODS ===

/**
 * 1. Checks if an organization has an active session.
 * 2. Creates a new active session with a PIN and a 5-minute expiry time.
 */
async createSession(hostId: number, organizationId: number, sessionName: string): Promise<Session> {
  
  // Check for an existing active session (Prevents concurrent sessions)
  const existingSession = await this.database.session.findUnique({
    where: {
      organizationId_isActive: {
        organizationId: organizationId,
        isActive: true,
      },
    },
  });

  if (existingSession) {
    throw new HttpException('An active session already exists for this organization. Please end it before starting a new one.', HttpStatus.CONFLICT);
  }

  const pin = this.generatePin();
  const expiryTime = addMinutes(new Date(), 5); // Hardcoded 5 minutes for MVP

  return this.database.session.create({
    data: {
      organizationId: organizationId,
      name: sessionName,
      pin: pin,
      expiresAt: expiryTime,
      isActive: true,
    },
  });
}

/**
 * HOST METHOD: Ends an active session by setting isActive to false.
 * Ensures the session belongs to the host's organization for security.
 */
async endSession(sessionId: number, organizationId: number): Promise<Session> {
  
  // Find the session and verify it belongs to the organization
  const session = await this.database.session.findFirst({
      where: { 
          id: sessionId,
          organizationId: organizationId, // Security check
          isActive: true, // Only end active sessions
      },
  });

  if (!session) {
      throw new HttpException('Active session not found or does not belong to your organization.', HttpStatus.NOT_FOUND);
  }

  // Update the session status
  return this.database.session.update({
      where: { id: sessionId },
      data: { 
          isActive: false, 
          pin: null, // Clear the PIN after ending for security
      },
  });
}

/**
 * HOST METHOD: Retrieves all attendance records for a specific session.
 */
async getAttendanceRecords(sessionId: number, organizationId: number) {
  
  // NOTE: The relation name 'submissions' is used here to match schema.prisma
  const session = await this.database.session.findFirst({
      where: { 
          id: sessionId,
          organizationId: organizationId, // Security check
      },
      include: { 
          submissions: { // CHANGED from attendanceRecords to submissions
              select: {
                  employeeId: true,
                  submittedAt: true, // Changed checkedInAt to submittedAt
              },
              orderBy: {
                  submittedAt: 'asc', // Changed checkedInAt to submittedAt
              },
          },
      },
  });

  if (!session) {
      throw new HttpException('Session not found or does not belong to your organization.', HttpStatus.NOT_FOUND);
  }
  
  // The property access must now use 'submissions'
  return {
      sessionName: session.name,
      sessionId: session.id,
      isCurrentlyActive: session.isActive,
      totalRecords: session.submissions.length, // CHANGED to submissions
      records: session.submissions,              // CHANGED to submissions
  };
}


// === STUDENT/ATTENDEE METHOD ===

/**
 * 1. Validates PIN and expiry time.
 * 2. Checks for duplicate attendance (via submissionToken and studentId).
 * 3. Saves the AttendanceRecord.
 */
async recordAttendance(
  pin: string, 
  studentId: string, 
  submissionToken: string, 
): Promise<AttendanceRecord> {

  // 1. FIND SESSION BY PIN (Must be active)
  const session = await this.database.session.findFirst({ 
    where: {
      pin: pin,
      isActive: true, // Only consider active sessions
    },
    include: { organization: true },
  });

  if (!session) {
    throw new HttpException('Invalid PIN or session is not active.', HttpStatus.NOT_FOUND);
  }

  // 2. CHECK EXPIRATION
  if (session.expiresAt && new Date() > session.expiresAt) {
    // If the session has expired, immediately mark it as inactive
    await this.database.session.update({
      where: { id: session.id },
      data: { isActive: false },
    });
    throw new HttpException('Session expired. Please get a new PIN.', HttpStatus.GONE); // 410 Gone
  }

  // 3. CHECK DUPLICATE SUBMISSION (Via submissionToken - anti-cheating, device check)
  const existingSubmission = await this.database.attendanceRecord.findUnique({
      where: { submissionToken: submissionToken },
  });

  if (existingSubmission) {
      throw new HttpException('Attendance already submitted with this device/token.', HttpStatus.CONFLICT); // 409 Conflict
  }
  
  // 4. CHECK DUPLICATE SUBMISSION (Via studentId for the current session - user check)
  const existingStudentAttendance = await this.database.attendanceRecord.findFirst({
      where: {
          sessionId: session.id,
          employeeId: studentId,
      },
  });

  if (existingStudentAttendance) {
      throw new HttpException('You have already checked in for this session.', HttpStatus.CONFLICT); // 409 Conflict
  }

  // 5. SAVE ATTENDANCE RECORD
  return this.database.attendanceRecord.create({
    data: {
      sessionId: session.id,
      employeeId: studentId,
      submissionToken: submissionToken,
    },
  });
}
}