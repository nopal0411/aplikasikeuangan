import {
  Injectable,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { BudgetMethod, CategoryType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { SetupOnboardingDto } from './dto/setup-onboarding.dto';

// ================================================
// Budget allocation rules per method
// ================================================
interface CategoryConfig {
  name: string;
  type: CategoryType;
  percentage: Decimal; // e.g. 0.50
  colorHex: string;
  icon: string;
}

const BUDGET_CONFIGS: Record<BudgetMethod, CategoryConfig[]> = {
  [BudgetMethod.FIFTY_THIRTY_TWENTY]: [
    {
      name: 'Kebutuhan',
      type: CategoryType.NEEDS,
      percentage: new Decimal('0.50'),
      colorHex: '#7c3aed',
      icon: '🏠',
    },
    {
      name: 'Keinginan',
      type: CategoryType.WANTS,
      percentage: new Decimal('0.30'),
      colorHex: '#f59e0b',
      icon: '✨',
    },
    {
      name: 'Tabungan',
      type: CategoryType.SAVINGS,
      percentage: new Decimal('0.20'),
      colorHex: '#10b981',
      icon: '💰',
    },
  ],
  [BudgetMethod.FORTY_THIRTY_THIRTY]: [
    {
      name: 'Kebutuhan',
      type: CategoryType.NEEDS,
      percentage: new Decimal('0.40'),
      colorHex: '#7c3aed',
      icon: '🏠',
    },
    {
      name: 'Keinginan',
      type: CategoryType.WANTS,
      percentage: new Decimal('0.30'),
      colorHex: '#f59e0b',
      icon: '✨',
    },
    {
      name: 'Tabungan',
      type: CategoryType.SAVINGS,
      percentage: new Decimal('0.30'),
      colorHex: '#10b981',
      icon: '💰',
    },
  ],
};

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ================================================
  // Setup Onboarding — income + budget method
  // ================================================
  async setup(userId: string, dto: SetupOnboardingDto) {
    const income = new Decimal(dto.monthlyIncome.toString());
    const configs = BUDGET_CONFIGS[dto.budgetMethod];

    // Cek apakah sudah pernah setup (update, bukan create)
    const existingPlan = await this.prisma.budgetPlan.findUnique({
      where: { userId },
    });

    if (existingPlan) {
      throw new ConflictException(
        'Onboarding sudah pernah dilakukan. Gunakan fitur edit budget untuk mengubah pengaturan.',
      );
    }

    // Jalankan semua DB operations dalam satu transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Update User.monthlyIncome
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { monthlyIncome: income },
        select: {
          id: true,
          email: true,
          name: true,
          monthlyIncome: true,
          updatedAt: true,
        },
      });

      // 2. Buat BudgetPlan
      const budgetPlan = await tx.budgetPlan.create({
        data: {
          userId,
          method: dto.budgetMethod,
          monthlyIncome: income,
        },
      });

      // 3. Buat BudgetCategories (3 kategori berdasarkan metode)
      const categories = await Promise.all(
        configs.map((config) =>
          tx.budgetCategory.create({
            data: {
              budgetPlanId: budgetPlan.id,
              name: config.name,
              type: config.type,
              percentage: config.percentage,
              allocatedAmount: income.mul(config.percentage).toDecimalPlaces(0),
              colorHex: config.colorHex,
              icon: config.icon,
            },
          }),
        ),
      );

      return { user: updatedUser, budgetPlan, categories };
    });

    this.logger.log(
      `✅ Onboarding selesai untuk user ${userId} — metode ${dto.budgetMethod}, income ${income}`,
    );

    return this.serializeResult(result);
  }

  // ================================================
  // Status — cek apakah onboarding sudah selesai
  // ================================================
  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        monthlyIncome: true,
        budgetPlan: {
          select: {
            id: true,
            method: true,
            monthlyIncome: true,
            categories: {
              select: {
                id: true,
                name: true,
                type: true,
                percentage: true,
                allocatedAmount: true,
                colorHex: true,
                icon: true,
              },
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    const isCompleted = !!(user?.monthlyIncome && user?.budgetPlan);

    return {
      isCompleted,
      budgetPlan: user?.budgetPlan
        ? {
            ...user.budgetPlan,
            monthlyIncome: user.budgetPlan.monthlyIncome.toString(),
            categories: user.budgetPlan.categories.map((c) => ({
              ...c,
              percentage: c.percentage.toString(),
              allocatedAmount: c.allocatedAmount.toString(),
            })),
          }
        : null,
    };
  }

  // ================================================
  // Private Helpers
  // ================================================
  private serializeResult(result: {
    user: {
      id: string;
      email: string;
      name: string;
      monthlyIncome: Decimal | null;
      updatedAt: Date;
    };
    budgetPlan: {
      id: string;
      method: BudgetMethod;
      monthlyIncome: Decimal;
    };
    categories: Array<{
      id: string;
      name: string;
      type: CategoryType;
      percentage: Decimal;
      allocatedAmount: Decimal;
      colorHex: string;
      icon: string | null;
    }>;
  }) {
    return {
      user: {
        ...result.user,
        monthlyIncome: result.user.monthlyIncome?.toString() ?? null,
        updatedAt: result.user.updatedAt.toISOString(),
      },
      budgetPlan: {
        ...result.budgetPlan,
        monthlyIncome: result.budgetPlan.monthlyIncome.toString(),
        categories: result.categories.map((c) => ({
          ...c,
          percentage: c.percentage.toString(),
          allocatedAmount: c.allocatedAmount.toString(),
        })),
      },
    };
  }
}
