import {
  IsOptional, IsString, IsNumber, IsPositive,
  IsDateString, IsIn, MaxLength, IsInt, Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateSavingsGoalDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  goalName?: string;

  @IsOptional()
  @IsString()
  @IsIn(['nominal', 'item'])
  goalType?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Min(1000)
  @Type(() => Number)
  targetAmount?: number;

  @IsOptional()
  @IsString()
  @IsIn(['santai', 'menengah', 'extreme', 'custom'])
  savingMode?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  monthlyContribution?: number;

  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @IsIn(['active', 'paused', 'completed'])
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  priority?: number;
}

export class AddSavingsTransactionDto {
  @IsNumber()
  @IsPositive({ message: 'Jumlah setoran harus lebih dari 0' })
  @Min(1000, { message: 'Setoran minimal Rp 1.000' })
  @Type(() => Number)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;

  @IsOptional()
  @IsDateString()
  date?: string;
}
