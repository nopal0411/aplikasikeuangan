import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import helmet from 'helmet';
import * as compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ================================================
  // Security Middleware
  // ================================================
  app.use(helmet());
  app.use(compression());

  // ================================================
  // CORS — Izinkan frontend Next.js
  // ================================================
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
      'http://localhost:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // ================================================
  // Global Exception Filter — Response konsisten untuk semua error
  // ================================================
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ================================================
  // Global Validation Pipe
  // Transformasi & validasi semua request DTO otomatis
  // ================================================
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,         // Strip properti yang tidak ada di DTO
      forbidNonWhitelisted: true, // Error kalau ada properti extra
      transform: true,         // Auto-transform ke tipe DTO (string → number, dll)
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ================================================
  // API Prefix
  // ================================================
  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3001;
  await app.listen(port);

  console.log(`\n🚀 FinFlow Backend berjalan di: http://localhost:${port}/api`);
  console.log(`📦 Environment: ${process.env.NODE_ENV ?? 'development'}\n`);
}

bootstrap();
