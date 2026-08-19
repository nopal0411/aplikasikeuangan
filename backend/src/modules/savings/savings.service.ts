import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto';
import { UpdateSavingsGoalDto, AddSavingsTransactionDto } from './dto/update-savings-goal.dto';

// Mode tabungan → % income
const SAVING_MODE_PCT: Record<string, number> = {
  santai: 0.10,
  menengah: 0.20,
  extreme: 0.35,
  custom: 0,
};

@Injectable()
export class SavingsService {
  private readonly logger = new Logger(SavingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ================================================
  // Serialize helpers
  // ================================================
  private serializeGoal(goal: {
    id: string;
    userId: string;
    goalName: string;
    goalType: string;
    targetAmount: Decimal;
    currentAmount: Decimal;
    savingMode: string;
    monthlyContribution: Decimal;
    startDate: Date;
    targetDate: Date | null;
    status: string;
    imageUrl: string | null;
    priority: number;
    createdAt: Date;
    updatedAt: Date;
    savingsTransactions?: Array<{
      id: string;
      amount: Decimal;
      date: Date;
      note: string | null;
    }>;
  }) {
    const target = goal.targetAmount.toNumber();
    const current = goal.currentAmount.toNumber();
    const monthly = goal.monthlyContribution.toNumber();
    const remaining = Math.max(target - current, 0);
    const progressPct = target > 0 ? Math.min((current / target) * 100, 100) : 0;
    const estimatedMonthsLeft = monthly > 0 ? Math.ceil(remaining / monthly) : null;

    // Estimated completion date
    let estimatedCompletionDate: string | null = null;
    if (estimatedMonthsLeft !== null) {
      const d = new Date();
      d.setMonth(d.getMonth() + estimatedMonthsLeft);
      estimatedCompletionDate = d.toISOString();
    }

    return {
      id: goal.id,
      userId: goal.userId,
      goalName: goal.goalName,
      goalType: goal.goalType,
      targetAmount: goal.targetAmount.toString(),
      currentAmount: goal.currentAmount.toString(),
      savingMode: goal.savingMode,
      monthlyContribution: goal.monthlyContribution.toString(),
      startDate: goal.startDate.toISOString(),
      targetDate: goal.targetDate?.toISOString() ?? null,
      status: goal.status,
      imageUrl: goal.imageUrl,
      priority: goal.priority,
      createdAt: goal.createdAt.toISOString(),
      updatedAt: goal.updatedAt.toISOString(),
      // Derived
      remainingAmount: remaining.toString(),
      progressPercentage: parseFloat(progressPct.toFixed(2)),
      estimatedMonthsLeft,
      estimatedCompletionDate,
      savingsTransactions: goal.savingsTransactions?.map((t) => ({
        id: t.id,
        amount: t.amount.toString(),
        date: t.date.toISOString(),
        note: t.note,
      })),
    };
  }

  // ================================================
  // Hitung monthlyContribution berdasarkan mode & income
  // ================================================
  private async computeMonthlyContribution(
    userId: string,
    dto: Pick<CreateSavingsGoalDto, 'savingMode' | 'monthlyContribution' | 'targetAmount' | 'targetDate'>,
  ): Promise<number> {
    if (dto.savingMode === 'custom') {
      if (!dto.monthlyContribution || dto.monthlyContribution <= 0) {
        throw new BadRequestException(
          'Untuk mode custom, harap isi monthlyContribution',
        );
      }
      return dto.monthlyContribution;
    }

    // Jika ada targetDate, hitung kontribusi dari deadline
    if (dto.targetDate) {
      const months = this.monthsBetween(new Date(), new Date(dto.targetDate));
      if (months <= 0) throw new BadRequestException('targetDate harus di masa depan');
      return Math.ceil(dto.targetAmount / months);
    }

    // Berdasarkan % income dari budget plan
    const budgetPlan = await this.prisma.budgetPlan.findUnique({ where: { userId } });
    if (!budgetPlan) throw new BadRequestException('Setup onboarding dulu sebelum membuat goal');

    const income = budgetPlan.monthlyIncome.toNumber();
    const pct = SAVING_MODE_PCT[dto.savingMode] ?? 0.10;
    return Math.ceil(income * pct);
  }

  private monthsBetween(from: Date, to: Date): number {
    return (
      (to.getFullYear() - from.getFullYear()) * 12 +
      (to.getMonth() - from.getMonth())
    );
  }

  // ================================================
  // CREATE
  // ================================================
  async create(userId: string, dto: CreateSavingsGoalDto) {
    const monthly = await this.computeMonthlyContribution(userId, dto);

    // Estimasi targetDate jika tidak diisi
    let targetDate: Date | null = null;
    if (dto.targetDate) {
      targetDate = new Date(dto.targetDate);
    } else {
      const months = Math.ceil(dto.targetAmount / monthly);
      const d = new Date();
      d.setMonth(d.getMonth() + months);
      targetDate = d;
    }

    const goal = await this.prisma.savingsGoal.create({
      data: {
        userId,
        goalName: dto.goalName,
        goalType: dto.goalType,
        targetAmount: new Decimal(dto.targetAmount),
        currentAmount: new Decimal(0),
        savingMode: dto.savingMode,
        monthlyContribution: new Decimal(monthly),
        targetDate,
        imageUrl: dto.imageUrl ?? null,
        priority: dto.priority ?? 0,
        status: 'active',
      },
      include: { savingsTransactions: true },
    });

    this.logger.log(`SavingsGoal created: ${goal.id} for user ${userId}`);
    return this.serializeGoal(goal);
  }

  // ================================================
  // FIND ALL
  // ================================================
  async findAll(userId: string, status?: string) {
    const where: Prisma.SavingsGoalWhereInput = { userId };
    if (status) where.status = status;

    const goals = await this.prisma.savingsGoal.findMany({
      where,
      include: { savingsTransactions: { orderBy: { date: 'desc' }, take: 5 } },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    return goals.map((g) => this.serializeGoal(g));
  }

  // ================================================
  // FIND ONE
  // ================================================
  async findOne(userId: string, id: string) {
    const goal = await this.prisma.savingsGoal.findUnique({
      where: { id },
      include: {
        savingsTransactions: { orderBy: { date: 'desc' } },
      },
    });
    if (!goal) throw new NotFoundException('Goal tidak ditemukan');
    if (goal.userId !== userId) throw new ForbiddenException('Akses ditolak');
    return this.serializeGoal(goal);
  }

  // ================================================
  // UPDATE
  // ================================================
  async update(userId: string, id: string, dto: UpdateSavingsGoalDto) {
    const existing = await this.prisma.savingsGoal.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Goal tidak ditemukan');
    if (existing.userId !== userId) throw new ForbiddenException('Akses ditolak');

    // Recompute monthlyContribution jika mode/targetAmount/targetDate berubah
    let monthly: number | undefined;
    if (dto.savingMode || dto.targetAmount || dto.targetDate || dto.monthlyContribution) {
      monthly = await this.computeMonthlyContribution(userId, {
        savingMode: dto.savingMode ?? existing.savingMode,
        monthlyContribution: dto.monthlyContribution,
        targetAmount: dto.targetAmount ?? existing.targetAmount.toNumber(),
        targetDate: dto.targetDate ?? existing.targetDate?.toISOString(),
      });
    }

    const updated = await this.prisma.savingsGoal.update({
      where: { id },
      data: {
        ...(dto.goalName && { goalName: dto.goalName }),
        ...(dto.goalType && { goalType: dto.goalType }),
        ...(dto.targetAmount !== undefined && { targetAmount: new Decimal(dto.targetAmount) }),
        ...(dto.savingMode && { savingMode: dto.savingMode }),
        ...(monthly !== undefined && { monthlyContribution: new Decimal(monthly) }),
        ...(dto.targetDate !== undefined && { targetDate: dto.targetDate ? new Date(dto.targetDate) : null }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.status && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
      },
      include: { savingsTransactions: { orderBy: { date: 'desc' }, take: 5 } },
    });

    return this.serializeGoal(updated);
  }

  // ================================================
  // DELETE
  // ================================================
  async remove(userId: string, id: string) {
    const existing = await this.prisma.savingsGoal.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Goal tidak ditemukan');
    if (existing.userId !== userId) throw new ForbiddenException('Akses ditolak');

    await this.prisma.savingsGoal.delete({ where: { id } });
    return { message: 'Goal berhasil dihapus' };
  }

  // ================================================
  // ADD TRANSACTION (Top-up / Setoran)
  // ================================================
  async addTransaction(userId: string, goalId: string, dto: AddSavingsTransactionDto) {
    const goal = await this.prisma.savingsGoal.findUnique({ where: { id: goalId } });
    if (!goal) throw new NotFoundException('Goal tidak ditemukan');
    if (goal.userId !== userId) throw new ForbiddenException('Akses ditolak');
    if (goal.status === 'completed') throw new BadRequestException('Goal sudah selesai');

    const newAmount = goal.currentAmount.plus(new Decimal(dto.amount));
    const isCompleted = newAmount.greaterThanOrEqualTo(goal.targetAmount);

    // Transaction atomic: tambah setoran + update currentAmount
    const [txn] = await this.prisma.$transaction([
      this.prisma.savingsTransaction.create({
        data: {
          savingsGoalId: goalId,
          amount: new Decimal(dto.amount),
          note: dto.note ?? null,
          date: dto.date ? new Date(dto.date) : new Date(),
        },
      }),
      this.prisma.savingsGoal.update({
        where: { id: goalId },
        data: {
          currentAmount: newAmount,
          status: isCompleted ? 'completed' : 'active',
        },
      }),
    ]);

    this.logger.log(`Setoran ${dto.amount} ditambahkan ke goal ${goalId}`);

    // Return fresh goal data
    return this.findOne(userId, goalId);
  }

  // ================================================
  // SIMULATE — Simulasi pencapaian berdasarkan nominal setoran
  // ================================================
  async simulate(userId: string, goalId: string, monthlyAmount: number) {
    const goal = await this.prisma.savingsGoal.findUnique({ where: { id: goalId } });
    if (!goal) throw new NotFoundException('Goal tidak ditemukan');
    if (goal.userId !== userId) throw new ForbiddenException('Akses ditolak');

    const remaining = goal.targetAmount.minus(goal.currentAmount).toNumber();
    if (remaining <= 0) return { monthsLeft: 0, estimatedDate: new Date().toISOString(), message: 'Goal sudah tercapai!' };

    if (monthlyAmount <= 0) throw new BadRequestException('monthlyAmount harus > 0');

    const monthsLeft = Math.ceil(remaining / monthlyAmount);
    const estimatedDate = new Date();
    estimatedDate.setMonth(estimatedDate.getMonth() + monthsLeft);

    return {
      remainingAmount: remaining.toString(),
      monthlyAmount: monthlyAmount.toString(),
      monthsLeft,
      estimatedDate: estimatedDate.toISOString(),
      yearLeft: Math.floor(monthsLeft / 12),
      monthRemainder: monthsLeft % 12,
    };
  }
}
