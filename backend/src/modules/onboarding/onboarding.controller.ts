import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { SetupOnboardingDto } from './dto/setup-onboarding.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { successResponse } from '../../common/response.helper';

interface RequestWithUser extends Request {
  user: { id: string; email: string; name: string };
}

@Controller('onboarding')
@UseGuards(JwtAuthGuard)
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  /**
   * POST /api/onboarding/setup
   * Simpan income + pilihan metode budget, buat BudgetPlan + BudgetCategories
   */
  @Post('setup')
  @HttpCode(HttpStatus.CREATED)
  async setup(
    @Request() req: RequestWithUser,
    @Body() dto: SetupOnboardingDto,
  ) {
    const result = await this.onboardingService.setup(req.user.id, dto);
    return successResponse(result, 'Onboarding selesai! Selamat mengelola keuanganmu 🎉');
  }

  /**
   * GET /api/onboarding/status
   * Cek apakah onboarding sudah selesai (untuk keperluan frontend guard)
   */
  @Get('status')
  async getStatus(@Request() req: RequestWithUser) {
    const status = await this.onboardingService.getStatus(req.user.id);
    return successResponse(status, 'Status onboarding berhasil diambil');
  }
}
