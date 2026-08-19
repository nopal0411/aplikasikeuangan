import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsOptional,
  IsDateString,
  IsIn,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// Source of payment — sesuai schema
const VALID_SOURCES = ['qris', 'cash', 'transfer', 'ewallet'] as const;
export type TransactionSource = (typeof VALID_SOURCES)[number];

export class CreateTransactionDto {
  @IsNumber({ allowInfinity: false, allowNaN: false }, { message: 'Amount harus berupa angka' })
  @IsPositive({ message: 'Amount harus lebih dari 0' })
  @Min(1, { message: 'Amount minimal Rp 1' })
  @Type(() => Number)
  amount!: number;

  @IsString()
  @IsNotEmpty({ message: 'Kategori tidak boleh kosong' })
  categoryId!: string;

  @IsString()
  @IsIn(VALID_SOURCES, { message: 'Sumber pembayaran tidak valid (qris/cash/transfer/ewallet)' })
  source!: TransactionSource;

  @IsDateString({}, { message: 'Tanggal tidak valid' })
  date!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Deskripsi terlalu panjang (maks 255 karakter)' })
  description?: string;
}
