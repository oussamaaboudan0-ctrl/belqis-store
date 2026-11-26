import { connectDB } from './mongodb';
import Order, { ORDER_STATUSES, OrderStatus } from '../models/Order';
import Product from '../models/Product';
import { toOrderDTO } from './data';

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  byStatus: Record<OrderStatus, number>;
  totalProducts: number;
  activeProducts: number;
  lowStock: { id: string; name: string; stock: number }[];
  daily: { date: string; revenue: number; orders: number }[];
  recentOrders: ReturnType<typeof toOrderDTO>[];
}

const DAYS = 30;

export async function getDashboardStats(lowStockThreshold: number): Promise<DashboardStats> {
  await connectDB();
  const since = new Date(Date.now() - (DAYS - 1) * 86400000);
  since.setHours(0, 0, 0, 0);

  const [statusRows, revenueRows, dailyRows, totalProducts, activeProducts, lowStockRows, recent] = await Promise.all([
    Order.aggregate<{ _id: OrderStatus; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.aggregate<{ total: number }>([
      { $match: { status: { $ne: 'CANCELLED' } } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.aggregate<{ _id: string; revenue: number; orders: number }>([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Africa/Casablanca' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Product.aggregate<{ _id: unknown; name: string; stock: number }>([
      { $match: { isActive: true } },
      { $project: { name: 1, stock: { $sum: '$variants.stock' } } },
      { $match: { stock: { $lte: lowStockThreshold } } },
      { $sort: { stock: 1 } },
      { $limit: 20 },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const r of statusRows) byStatus[r._id] = r.n;

  const map = new Map(dailyRows.map((r) => [r._id, r]));
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }); // YYYY-MM-DD
  const daily = Array.from({ length: DAYS }, (_, i) => {
    const date = fmt.format(new Date(since.getTime() + i * 86400000));
    const row = map.get(date);
    return { date, revenue: row?.revenue ?? 0, orders: row?.orders ?? 0 };
  });

  return {
    totalOrders: Object.values(byStatus).reduce((a, b) => a + b, 0),
    totalRevenue: revenueRows[0]?.total ?? 0,
    byStatus,
    totalProducts,
    activeProducts,
    lowStock: lowStockRows.map((p) => ({ id: String(p._id), name: p.name, stock: p.stock })),
    daily,
    recentOrders: recent.map(toOrderDTO),
  };
}
