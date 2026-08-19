import { IsOptional, IsString, IsDateString, IsIn, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryTransactionDto {
  /** Filter by bulan: format YYYY-MM, e.g. "2025-07" */
  @IsOptional()
  @IsString()
  month?: string;

  /** Filter by categoryId */
  @IsOptional()
  @IsString()
  categoryId?: string;

  /** Filter by source (qris/cash/transfer/ewallet) */
  @IsOptional()
  @IsIn(['qris', 'cash', 'transfer', 'ewallet'])
  source?: string;

  /** Pagination: page number (1-based) */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  @Type(() => Number)
  page?: number = 1;

  /** Pagination: items per page */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 20;
}
