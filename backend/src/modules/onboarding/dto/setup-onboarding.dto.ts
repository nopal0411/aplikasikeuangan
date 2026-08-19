import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BudgetMethod } from '@prisma/client';

export class SetupOnboardingDto {
  /**
   * Pendapatan bulanan dalam Rupiah (misal: 5000000)
   * Max 1 miliar (10^9) agar realistis
   */
  @IsNotEmpty({ message: 'Pendapatan bulanan tidak boleh kosong' })
  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Pendapatan harus berupa angka' })
  @IsPositive({ message: 'Pendapatan harus lebih dari 0' })
  @Max(1_000_000_000, { message: 'Pendapatan terlalu besar (max Rp 1.000.000.000)' })
  @Type(() => Number)
  monthlyIncome: number;

  /**
   * Metode budgeting yang dipilih user
   * FIFTY_THIRTY_TWENTY = 50/30/20 (Kebutuhan/Keinginan/Tabungan)
   * FORTY_THIRTY_THIRTY = 40/30/30 (Kebutuhan/Keinginan/Tabungan)
   */
  @IsNotEmpty({ message: 'Metode budget harus dipilih' })
  @IsEnum(BudgetMethod, { message: 'Metode budget tidak valid' })
  budgetMethod: BudgetMethod;
}
