// src/session/dto/check-in.dto.ts
import { IsString, IsNotEmpty, Length, IsAlphanumeric } from 'class-validator';

export class CheckInDto {
  @IsNotEmpty()
  @IsAlphanumeric()
  @Length(4, 4, { message: 'PIN must be exactly 4 digits.' })
  pin: string;

  @IsNotEmpty()
  @IsString()
  // Add a pattern if your student ID has a specific format (e.g., regex for ABU/20/0045)
  studentId: string; 

  @IsNotEmpty()
  @IsString()
  submissionToken: string;
}