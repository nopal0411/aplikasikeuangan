import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsOptional,
  IsDateString,
  IsIn,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

const VALID_TYPES = ['nominal', 'item'] as const;
const VALID_MODES = ['santai', 'menengah', 'extreme', 'custom'] as const;

export class CreateSavingsGoalDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama goal tidak boleh kosong' })
  @MaxLength(100, { message: 'Nama terlalu panjang (maks 100 karakter)' })
  goalName!: string;

  @IsString()
  @IsIn(VALID_TYPES, { message: 'goalType harus nominal atau item' })
  goalType!: string;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive({ message: 'Target amount harus lebih dari 0' })
  @Min(1000, { message: 'Target minimal Rp 1.000' })
  @Type(() => Number)
  targetAmount!: number;

  /** savingMode menentukan % kontribusi bulanan dari income */
  @IsString()
  @IsIn(VALID_MODES, { message: 'savingMode harus santai/menengah/extreme/custom' })
  savingMode!: string;

  /**
   * Jika savingMode = 'custom', user bisa isi monthlyContribution manual.
   * Jika bukan custom, akan dihitung otomatis dari income user.
   */
  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  monthlyContribution?: number;

  /** Deadline opsional — jika diisi, override savingMode untuk hitung kontribusi */
  @IsOptional()
  @IsDateString({}, { message: 'targetDate tidak valid' })
  targetDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  priority?: number;
}
