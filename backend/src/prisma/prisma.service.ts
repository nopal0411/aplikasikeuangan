import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        // Hanya log query di development untuk debugging
        ...(process.env.NODE_ENV === 'development'
          ? [{ emit: 'stdout', level: 'query' } as const]
          : []),
        { emit: 'stdout', level: 'error' },
        { emit: 'stdout', level: 'warn' },
      ],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Terhubung ke database PostgreSQL');
    } catch (error) {
      this.logger.error('❌ Gagal terhubung ke database:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('🔌 Koneksi database diputus');
  }
}
