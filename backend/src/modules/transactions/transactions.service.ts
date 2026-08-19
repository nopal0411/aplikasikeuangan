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
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ================================================
  // Serialize helper — Decimal → string untuk JSON
  // ================================================
  private serializeTransaction(tx: {
    id: string;
    userId: string;
    categoryId: string;
    amount: Decimal;
    description: string | null;
    source: string;
    date: Date;
    createdAt: Date;
    category?: {
      id: string;
      name: string;
      type: string;
      colorHex: string;
      icon: string | null;
      allocatedAmount: Decimal;
    };
  }) {
    return {
      id: tx.id,
      userId: tx.userId,
      categoryId: tx.categoryId,
      amount: tx.amount.toString(),
      description: tx.description,
      source: tx.source,
      date: tx.date.toISOString(),
      createdAt: tx.createdAt.toISOString(),
      category: tx.category
        ? {
            id: tx.category.id,
            name: tx.category.name,
            type: tx.category.type,
            colorHex: tx.category.colorHex,
            icon: tx.category.icon,
            allocatedAmount: tx.category.allocatedAmount.toString(),
          }
        : undefined,
    };
  }

  // ================================================
  // CREATE — Catat transaksi baru
  // ================================================
  async create(userId: string, dto: CreateTransactionDto) {
    // Pastikan category milik user (melalui budgetPlan)
    const category = await this.prisma.budgetCategory.findFirst({
      where: {
        id: dto.categoryId,
        budgetPlan: { userId },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan atau bukan milikmu');
    }

    const transaction = await this.prisma.transaction.create({
      data: {
        userId,
        categoryId: dto.categoryId,
        amount: new Decimal(dto.amount),
        source: dto.source,
        date: new Date(dto.date),
        description: dto.description ?? null,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            type: true,
            colorHex: true,
            icon: true,
            allocatedAmount: true,
          },
        },
      },
    });

    this.logger.log(`Transaction created: ${transaction.id} by user ${userId}`);
    return this.serializeTransaction(transaction);
  }

  // ================================================
  // FIND ALL — List transaksi dengan filter & pagination
  // ================================================
  async findAll(userId: string, query: QueryTransactionDto) {
    const { month, categoryId, source, page = 1, limit = 20 } = query;

    // Build where clause
    const where: Prisma.TransactionWhereInput = {
      userId,
    };

    // Filter by bulan (YYYY-MM)
    if (month) {
      const [year, monthNum] = month.split('-').map(Number);
      if (!year || !monthNum || monthNum < 1 || monthNum > 12) {
        throw new BadRequestException('Format bulan tidak valid. Gunakan YYYY-MM');
      }
      const startDate = new Date(year, monthNum - 1, 1);
      const endDate = new Date(year, monthNum, 1);
      where.date = { gte: startDate, lt: endDate };
    }

    if (categoryId) where.categoryId = categoryId;
    if (source) where.source = source;

    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              type: true,
              colorHex: true,
              icon: true,
              allocatedAmount: true,
            },
          },
        },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions.map((tx) => this.serializeTransaction(tx)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ================================================
  // FIND ONE — Detail satu transaksi
  // ================================================
  async findOne(userId: string, id: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            type: true,
            colorHex: true,
            icon: true,
            allocatedAmount: true,
          },
        },
      },
    });

    if (!transaction) throw new NotFoundException('Transaksi tidak ditemukan');
    if (transaction.userId !== userId) throw new ForbiddenException('Akses ditolak');

    return this.serializeTransaction(transaction);
  }

  // ================================================
  // UPDATE — Edit transaksi
  // ================================================
  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    const existing = await this.prisma.transaction.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Transaksi tidak ditemukan');
    if (existing.userId !== userId) throw new ForbiddenException('Akses ditolak');

    // Jika categoryId berubah, validasi kategori milik user
    if (dto.categoryId && dto.categoryId !== existing.categoryId) {
      const category = await this.prisma.budgetCategory.findFirst({
        where: { id: dto.categoryId, budgetPlan: { userId } },
      });
      if (!category) throw new NotFoundException('Kategori tidak ditemukan atau bukan milikmu');
    }

    const updated = await this.prisma.transaction.update({
      where: { id },
      data: {
        ...(dto.amount !== undefined && { amount: new Decimal(dto.amount) }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.source !== undefined && { source: dto.source }),
        ...(dto.date !== undefined && { date: new Date(dto.date) }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            type: true,
            colorHex: true,
            icon: true,
            allocatedAmount: true,
          },
        },
      },
    });

    return this.serializeTransaction(updated);
  }

  // ================================================
  // DELETE — Hapus transaksi
  // ================================================
  async remove(userId: string, id: string) {
    const existing = await this.prisma.transaction.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Transaksi tidak ditemukan');
    if (existing.userId !== userId) throw new ForbiddenException('Akses ditolak');

    await this.prisma.transaction.delete({ where: { id } });
    return { message: 'Transaksi berhasil dihapus' };
  }

  // ================================================
  // SUMMARY — Ringkasan pengeluaran per kategori (bulan ini)
  // ================================================
  async getSummary(userId: string, month?: string) {
    // Tentukan rentang bulan
    const now = new Date();
    const year = month ? Number(month.split('-')[0]) : now.getFullYear();
    const monthNum = month ? Number(month.split('-')[1]) : now.getMonth() + 1;

    const startDate = new Date(year, monthNum - 1, 1);
    const endDate = new Date(year, monthNum, 1);

    // Ambil budget plan & categories
    const budgetPlan = await this.prisma.budgetPlan.findUnique({
      where: { userId },
      include: { categories: true },
    });

    if (!budgetPlan) {
      return { categories: [], totalSpent: '0', totalBudget: '0' };
    }

    // Ambil total transaksi per kategori di bulan ini
    const spending = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        date: { gte: startDate, lt: endDate },
      },
      _sum: { amount: true },
    });

    const spendingMap = new Map(
      spending.map((s) => [s.categoryId, s._sum.amount ?? new Decimal(0)]),
    );

    const categories = budgetPlan.categories.map((cat) => {
      const spent = spendingMap.get(cat.id) ?? new Decimal(0);
      const remaining = cat.allocatedAmount.minus(spent);
      const pctUsed =
        cat.allocatedAmount.toNumber() > 0
          ? (spent.toNumber() / cat.allocatedAmount.toNumber()) * 100
          : 0;

      return {
        id: cat.id,
        name: cat.name,
        type: cat.type,
        colorHex: cat.colorHex,
        icon: cat.icon,
        allocatedAmount: cat.allocatedAmount.toString(),
        spent: spent.toString(),
        remaining: remaining.toString(),
        percentage: cat.percentage.toString(),
        pctUsed: Math.min(pctUsed, 100).toFixed(1),
        isOverBudget: spent.greaterThan(cat.allocatedAmount),
      };
    });

    const totalBudget = budgetPlan.categories.reduce(
      (sum, c) => sum.plus(c.allocatedAmount),
      new Decimal(0),
    );

    const totalSpent = spending.reduce(
      (sum, s) => sum.plus(s._sum.amount ?? new Decimal(0)),
      new Decimal(0),
    );

    return {
      month: `${year}-${String(monthNum).padStart(2, '0')}`,
      budgetMethod: budgetPlan.method,
      monthlyIncome: budgetPlan.monthlyIncome.toString(),
      totalBudget: totalBudget.toString(),
      totalSpent: totalSpent.toString(),
      totalRemaining: totalBudget.minus(totalSpent).toString(),
      categories,
    };
  }
}
