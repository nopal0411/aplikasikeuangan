import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * @Global() — PrismaModule bisa digunakan di semua module lain
 * tanpa perlu import ulang. Inject PrismaService langsung di constructor.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
