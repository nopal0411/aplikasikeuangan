import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard untuk endpoint yang membutuhkan autentikasi.
 * Gunakan @UseGuards(JwtAuthGuard) di controller.
 *
 * Cara pakai:
 * @Get('profile')
 * @UseGuards(JwtAuthGuard)
 * getProfile(@Request() req) {
 *   return req.user; // User object dari JwtStrategy.validate()
 * }
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/**
 * Guard khusus untuk endpoint refresh token.
 * Memvalidasi refresh token dari request body.
 */
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
