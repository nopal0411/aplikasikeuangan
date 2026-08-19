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
import { SavingsService } from './savings.service';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto';
import { UpdateSavingsGoalDto, AddSavingsTransactionDto } from './dto/update-savings-goal.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { successResponse } from '../../common/response.helper';

interface AuthRequest extends Request {
  user: { id: string; email: string; name: string };
}

@Controller('savings')
@UseGuards(JwtAuthGuard)
export class SavingsController {
  constructor(private readonly savingsService: SavingsService) {}

  // POST /api/savings — Buat goal baru
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Request() req: AuthRequest, @Body() dto: CreateSavingsGoalDto) {
    const data = await this.savingsService.create(req.user.id, dto);
    return successResponse(data, 'Goal berhasil dibuat');
  }

  // GET /api/savings — List semua goals
  @Get()
  async findAll(
    @Request() req: AuthRequest,
    @Query('status') status?: string,
  ) {
    const data = await this.savingsService.findAll(req.user.id, status);
    return successResponse(data, 'Berhasil mengambil goals');
  }

  // GET /api/savings/:id — Detail goal
  @Get(':id')
  async findOne(@Request() req: AuthRequest, @Param('id') id: string) {
    const data = await this.savingsService.findOne(req.user.id, id);
    return successResponse(data, 'Berhasil');
  }

  // PATCH /api/savings/:id — Edit goal
  @Patch(':id')
  async update(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdateSavingsGoalDto,
  ) {
    const data = await this.savingsService.update(req.user.id, id, dto);
    return successResponse(data, 'Goal berhasil diperbarui');
  }

  // DELETE /api/savings/:id — Hapus goal
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Request() req: AuthRequest, @Param('id') id: string) {
    const data = await this.savingsService.remove(req.user.id, id);
    return successResponse(data, 'Goal berhasil dihapus');
  }

  // POST /api/savings/:id/topup — Tambah setoran
  @Post(':id/topup')
  @HttpCode(HttpStatus.CREATED)
  async addTransaction(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: AddSavingsTransactionDto,
  ) {
    const data = await this.savingsService.addTransaction(req.user.id, id, dto);
    return successResponse(data, 'Setoran berhasil ditambahkan');
  }

  // GET /api/savings/:id/simulate?monthly=500000 — Simulasi waktu pencapaian
  @Get(':id/simulate')
  async simulate(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Query('monthly') monthly: string,
  ) {
    const monthlyNum = parseFloat(monthly);
    if (isNaN(monthlyNum) || monthlyNum <= 0) {
      return successResponse(null, 'Parameter monthly harus berupa angka positif');
    }
    const data = await this.savingsService.simulate(req.user.id, id, monthlyNum);
    return successResponse(data, 'Simulasi berhasil');
  }
}
