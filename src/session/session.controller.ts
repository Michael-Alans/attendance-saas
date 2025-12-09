// src/session/session.controller.ts
import { 
    Controller, 
    Post, 
    Body, 
    UseGuards, 
    Request, 
    HttpStatus, 
    HttpException, 
    Param, 
    UsePipes, 
    ValidationPipe,
    Get // <-- ADDED for Reporting
} from '@nestjs/common';
import { SessionService } from './session.service';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard'; 
import { CheckInDto } from './dto/check-in.dto'; 


// DTO for starting a session
class StartSessionDto {
  name: string;
}

@Controller('session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  // === HOST ENDPOINTS (Protected) ===

  /**
   * HOST ROUTE: Starts a new attendance session.
   */
  @UseGuards(JwtAuthGuard)
  @Post('start')
  async startSession(@Body() body: StartSessionDto, @Request() req) {
    const host = req.user; 
    
    if (!host || !host.orgId || !host.sub) {
        throw new HttpException('Host context not available or JWT is missing required fields.', HttpStatus.FORBIDDEN);
    }
    
    try {
        const session = await this.sessionService.createSession(
            host.sub,
            host.orgId,
            body.name
        );
        
        return {
            message: 'Session started successfully.',
            pin: session.pin,
            expiresAt: session.expiresAt,
            sessionId: session.id
        };
        
    } catch (error) {
        if (error instanceof HttpException) {
            throw error; 
        }
        console.error('Start Session Error:', error);
        throw new HttpException('Failed to start session.', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * HOST ROUTE: Endpoint to manually end an active session.
   */
  @UseGuards(JwtAuthGuard)
  @Post('end/:sessionId')
  async endSession(@Param('sessionId') sessionId: string, @Request() req) {
      const host = req.user; 
      const id = parseInt(sessionId, 10);
      
      if (isNaN(id)) {
          throw new HttpException('Invalid session ID format.', HttpStatus.BAD_REQUEST);
      }
      if (!host || !host.orgId) {
          throw new HttpException('Host context not available.', HttpStatus.FORBIDDEN);
      }

      try {
          const endedSession = await this.sessionService.endSession(id, host.orgId);
          
          return { 
              message: `Session "${endedSession.name}" successfully ended.`,
              sessionId: endedSession.id,
              isActive: endedSession.isActive 
          };
      } catch (error) {
          if (error instanceof HttpException) {
              throw error; 
          }
          console.error('End Session Error:', error);
          throw new HttpException('Failed to end session.', HttpStatus.INTERNAL_SERVER_ERROR);
      }
  }
  
  /**
   * HOST ROUTE: Gets the final attendance report for a session.
   */
  @UseGuards(JwtAuthGuard)
  @Get('report/:sessionId') // <--- NEW REPORTING ROUTE
  async getReport(@Param('sessionId') sessionId: string, @Request() req) {
      const host = req.user; 
      const id = parseInt(sessionId, 10);
      
      if (isNaN(id)) {
          throw new HttpException('Invalid session ID format.', HttpStatus.BAD_REQUEST);
      }
      if (!host || !host.orgId) {
          throw new HttpException('Host context not available.', HttpStatus.FORBIDDEN);
      }

      try {
          const report = await this.sessionService.getAttendanceRecords(id, host.orgId);
          return report;
      } catch (error) {
          if (error instanceof HttpException) {
              throw error; 
          }
          console.error('Report Generation Error:', error);
          throw new HttpException('Failed to retrieve attendance report.', HttpStatus.INTERNAL_SERVER_ERROR);
      }
  }


  // === STUDENT ENDPOINT (Public/Unprotected) ===

  /**
   * PUBLIC ROUTE: Used by students/attendees to submit their attendance.
   */
  @Post('check-in')
  @UsePipes(new ValidationPipe({ transform: true }))
  async checkIn(@Body() checkInDto: CheckInDto) {
    try {
        await this.sessionService.recordAttendance(
            checkInDto.pin,
            checkInDto.studentId,
            checkInDto.submissionToken,
        );

        return {
            message: 'Attendance recorded successfully.',
            timestamp: new Date().toISOString(),
        };

    } catch (error) {
        if (error instanceof HttpException) {
            throw error;
        }
        console.error('Check-in error:', error);
        throw new HttpException('An unexpected error occurred during check-in.', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}