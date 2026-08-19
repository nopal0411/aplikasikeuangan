import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtRefreshPayload } from './strategies/jwt-refresh.strategy';


const BCRYPT_ROUNDS = 12; // Balance antara keamanan dan performa

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ================================================
  // REGISTER
  // ================================================
  async register(dto: RegisterDto) {
    // 1. Cek email sudah terdaftar
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existingUser) {
      throw new ConflictException('Email sudah terdaftar. Silakan gunakan email lain atau login.');
    }

    // 2. Hash password
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // 3. Simpan user ke database
    type UserSelect = {
      id: string;
      email: string;
      name: string;
      monthlyIncome: Decimal | null;
      createdAt: Date;
      updatedAt: Date;
    };
    let user: UserSelect;
    try {
      user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase().trim(),
          passwordHash,
          name: dto.name.trim(),
        },
        select: {
          id: true,
          email: true,
          name: true,
          monthlyIncome: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      this.logger.error('Gagal membuat user baru:', error);
      throw new InternalServerErrorException('Gagal membuat akun. Coba lagi nanti.');
    }

    // 4. Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    return {
      user: this.serializeUser(user),
      tokens,
    };
  }

  // ================================================
  // LOGIN
  // ================================================
  async login(dto: LoginDto) {
    // 1. Cari user berdasarkan email
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    // Pakai generic error message untuk mencegah user enumeration
    const invalidCredentialsError = new UnauthorizedException(
      'Email atau password yang kamu masukkan salah.',
    );

    if (!user) {
      throw invalidCredentialsError;
    }

    // 2. Verifikasi password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw invalidCredentialsError;
    }

    // 3. Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    return {
      user: this.serializeUser(user),
      tokens,
    };
  }

  // ================================================
  // REFRESH TOKEN
  // ================================================
  async refreshToken(payload: JwtRefreshPayload) {
    // Cari user masih ada
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        monthlyIncome: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Sesi kamu tidak valid. Silakan login kembali.');
    }

    // Generate access token baru saja (refresh token tetap)
    const accessToken = await this.generateAccessToken(user.id, user.email);

    return { accessToken };
  }

  // ================================================
  // GET PROFILE (untuk endpoint /auth/me)
  // ================================================
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        monthlyIncome: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User tidak ditemukan.');
    }

    return this.serializeUser(user);
  }

  // ================================================
  // Private Helpers
  // ================================================

  /**
   * Generate pasangan access + refresh token.
   * Access token expired: 15 menit (dari ENV)
   * Refresh token expired: 7 hari (dari ENV)
   */
  private async generateTokens(userId: string, email: string) {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(userId, email),
      this.jwtService.signAsync(
        { sub: userId, email },
        {
          secret: this.config.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d',
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private generateAccessToken(userId: string, email: string) {
    return this.jwtService.signAsync(
      { sub: userId, email },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m',
      },
    );
  }

  /**
   * Update profil user (saat ini: name saja)
   */
  async updateProfile(userId: string, data: { name?: string }) {
    const trimmedName = data.name?.trim();
    if (!trimmedName) {
      throw new Error('Nama tidak boleh kosong');
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { name: trimmedName },
    });
    return this.serializeUser(updated);
  }

  /**
   * Serialisasi user — pastikan Decimal monthlyIncome dikonversi ke string
   * agar aman di-serialisasi ke JSON (Decimal tidak auto-convert)
   */
  private serializeUser(user: {
    id: string;
    email: string;
    name: string;
    monthlyIncome: Decimal | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      monthlyIncome: user.monthlyIncome?.toString() ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
