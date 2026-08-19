import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { successResponse } from '../../common/response.helper';

interface AuthRequest extends Request {
  user: { id: string; email: string; name: string };
}

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  // ================================================
  // POST /api/transactions — Catat transaksi baru
  // ================================================
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Request() req: AuthRequest, @Body() dto: CreateTransactionDto) {
    const data = await this.transactionsService.create(req.user.id, dto);
    return successResponse(data, 'Transaksi berhasil dicatat');
  }

  // ================================================
  // GET /api/transactions — List transaksi
  // ================================================
  @Get()
  async findAll(@Request() req: AuthRequest, @Query() query: QueryTransactionDto) {
    const result = await this.transactionsService.findAll(req.user.id, query);
    return successResponse(result, 'Berhasil mengambil transaksi');
  }

  // ================================================
  // GET /api/transactions/summary — Ringkasan bulan ini
  // ================================================
  @Get('summary')
  async getSummary(@Request() req: AuthRequest, @Query('month') month?: string) {
    const data = await this.transactionsService.getSummary(req.user.id, month);
    return successResponse(data, 'Berhasil mengambil ringkasan');
  }

  // ================================================
  // GET /api/transactions/:id — Detail satu transaksi
  // ================================================
  @Get(':id')
  async findOne(@Request() req: AuthRequest, @Param('id') id: string) {
    const data = await this.transactionsService.findOne(req.user.id, id);
    return successResponse(data, 'Berhasil');
  }

  // ================================================
  // PATCH /api/transactions/:id — Edit transaksi
  // ================================================
  @Patch(':id')
  async update(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    const data = await this.transactionsService.update(req.user.id, id, dto);
    return successResponse(data, 'Transaksi berhasil diperbarui');
  }

  // ================================================
  // DELETE /api/transactions/:id — Hapus transaksi
  // ================================================
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Request() req: AuthRequest, @Param('id') id: string) {
    const data = await this.transactionsService.remove(req.user.id, id);
    return successResponse(data, 'Transaksi berhasil dihapus');
  }
}
