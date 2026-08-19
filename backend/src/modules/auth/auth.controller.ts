import {
  Controller,
  Post,
  Patch,
  Body,
  Get,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard, JwtRefreshGuard } from './guards/jwt-auth.guard';
import { JwtRefreshPayload } from './strategies/jwt-refresh.strategy';
import { successResponse } from '../../common/response.helper';

interface RequestWithUser extends Request {
  user: JwtRefreshPayload;
}

interface RequestWithFullUser extends Request {
  user: {
    id: string;
    email: string;
    name: string;
    monthlyIncome: string | null;
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /api/auth/register
   * Daftarkan akun baru dan kembalikan token
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto) {
    const result = await this.authService.register(dto);
    return successResponse(result, 'Akun berhasil dibuat! Selamat bergabung di FinFlow 🎉');
  }

  /**
   * POST /api/auth/login
   * Login dan kembalikan token
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.login(dto);
    return successResponse(result, 'Login berhasil! Selamat datang kembali 👋');
  }

  /**
   * POST /api/auth/refresh
   * Tukarkan refresh token dengan access token baru
   */
  @Post('refresh')
  @UseGuards(JwtRefreshGuard)
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Request() req: RequestWithUser,
    @Body() _dto: RefreshTokenDto, // Tetap validasi DTO meski sudah ada guard
  ) {
    const result = await this.authService.refreshToken(req.user);
    return successResponse(result, 'Token berhasil diperbarui');
  }

  /**
   * GET /api/auth/me
   * Ambil profil user yang sedang login (endpoint protected)
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Request() req: RequestWithFullUser) {
    const user = await this.authService.getProfile(req.user.id);
    return successResponse(user, 'Profil berhasil diambil');
  }

  /**
   * PATCH /api/auth/me
   * Update profil user (name)
   */
  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @Request() req: RequestWithFullUser,
    @Body() body: { name?: string },
  ) {
    const user = await this.authService.updateProfile(req.user.id, body);
    return successResponse(user, 'Profil berhasil diperbarui');
  }
}
