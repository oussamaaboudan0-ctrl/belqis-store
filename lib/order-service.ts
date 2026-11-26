import mongoose, { ClientSession, Types } from 'mongoose';
import { randomInt } from 'crypto';
import { connectDB } from './mongodb';
import { getSettings } from './data';
import { computeDeliveryFee } from './delivery';
import type { CheckoutInput } from './validators';
import Product from '../models/Product';
import Order from '../models/Order';
import Customer from '../models/Customer';

export class OrderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'OrderError';
    this.status = status;
  }
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateOrderNumber(date = new Date()) {
  const yy = String(date.getFullYear()).slice(2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  let rand = '';
  for (let i = 0; i < 6; i++) rand += ALPHABET[randomInt(ALPHABET.length)];
  return `BQ-${yy}${mm}${dd}-${rand}`;
}

interface PreparedItem {
  productId: Types.ObjectId;
  productName: string;
  slug: string;
  sku?: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

function isDuplicateKey(err: unknown, field?: string) {
  const e = err as { code?: number; keyPattern?: Record<string, unknown>; message?: string };
  if (e?.code !== 11000) return false;
  return field ? Boolean(e.keyPattern?.[field]) || Boolean(e.message?.includes(field)) : true;
}

function isTransactionUnsupported(err: unknown) {
  const e = err as { code?: number; message?: string };
  return e?.code === 20 || /replica set|Transaction numbers are only allowed/i.test(e?.message ?? '');
}

/** Creates an order: validates against live product data, decrements stock atomically and stores snapshots. */
export async function createOrder(input: CheckoutInput): Promise<{ orderNumber: string; total: number }> {
  await connectDB();
  const settings = await getSettings();

  // Merge duplicate lines (same product + size + color).
  const merged = new Map<string, CheckoutInput['items'][number]>();
  for (const line of input.items) {
    const key = `${line.productId}|${line.size}|${line.color}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += line.quantity;
    else merged.set(key, { ...line });
  }
  const lines = [...merged.values()];

  const products = await Product.find({
    _id: { $in: [...new Set(lines.map((l) => l.productId))] },
    isActive: true,
  }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items: PreparedItem[] = lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) throw new OrderError('Un produit de votre panier n’est plus disponible.', 409);
    const variant = product.variants.find((v) => v.size === line.size && v.color === line.color);
    if (!variant) throw new OrderError(`« ${product.name} » n’est plus disponible dans cette variante.`, 409);
    if (variant.stock < line.quantity) {
      throw new OrderError(
        variant.stock > 0
          ? `Stock insuffisant pour « ${product.name} » (${variant.size} / ${variant.color}) : ${variant.stock} restant(s).`
          : `« ${product.name} » (${variant.size} / ${variant.color}) est en rupture de stock.`,
        409,
      );
    }
    const unitPrice = product.effectivePrice ?? product.price;
    const main = product.images.find((i) => i.isMain) ?? product.images[0];
    return {
      productId: product._id as Types.ObjectId,
      productName: product.name,
      slug: product.slug,
      sku: variant.sku ?? undefined,
      image: main?.url ?? '',
      size: line.size,
      color: line.color,
      quantity: line.quantity,
      unitPrice,
      subtotal: Math.round(unitPrice * line.quantity * 100) / 100,
    };
  });

  const subtotal = items.reduce((n, i) => n + i.subtotal, 0);
  const deliveryFee = computeDeliveryFee(subtotal, input.zone, settings);
  const total = subtotal + deliveryFee;
  const city = input.zone === 'primary' ? settings.primaryCity : input.city;

  const write = async (orderNumber: string, session: ClientSession | null, decremented: PreparedItem[]) => {
    const opts = session ? { session } : {};
    for (const item of items) {
      const res = await Product.updateOne(
        {
          _id: item.productId,
          isActive: true,
          variants: { $elemMatch: { size: item.size, color: item.color, stock: { $gte: item.quantity } } },
        },
        { $inc: { 'variants.$.stock': -item.quantity, soldCount: item.quantity } },
        opts,
      );
      if (res.modifiedCount !== 1) {
        throw new OrderError(
          `« ${item.productName} » (${item.size} / ${item.color}) n’est plus disponible en quantité suffisante.`,
          409,
        );
      }
      decremented.push(item);
    }

    const customer = await Customer.findOneAndUpdate(
      { phone: input.phone },
      {
        $set: { fullName: input.fullName, city, address: input.address, lastOrderAt: new Date() },
        $inc: { ordersCount: 1, totalSpent: total },
      },
      { upsert: true, new: true, ...opts },
    );

    await Order.create(
      [
        {
          orderNumber,
          customerRef: customer?._id,
          customer: { fullName: input.fullName, phone: input.phone, city, address: input.address },
          items,
          subtotal,
          deliveryFee,
          total,
          paymentMethod: 'COD',
          status: 'PENDING',
          notes: input.notes ?? '',
          statusHistory: [{ status: 'PENDING', at: new Date(), by: 'customer' }],
        },
      ],
      opts,
    );
  };

  const rollback = async (done: PreparedItem[]) => {
    await Promise.allSettled(
      done.map((i) =>
        Product.updateOne(
          { _id: i.productId, 'variants.size': i.size, 'variants.color': i.color },
          { $inc: { 'variants.$[v].stock': i.quantity, soldCount: -i.quantity } },
          { arrayFilters: [{ 'v.size': i.size, 'v.color': i.color }] },
        ),
      ),
    );
  };

  for (let attempt = 0; attempt < 4; attempt++) {
    const orderNumber = generateOrderNumber();
    try {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(() => write(orderNumber, session, []));
        return { orderNumber, total };
      } catch (err) {
        if (!isTransactionUnsupported(err)) throw err;
      } finally {
        await session.endSession();
      }

      // Standalone MongoDB (no transactions): atomic per-item updates with manual rollback.
      const done: PreparedItem[] = [];
      try {
        await write(orderNumber, null, done);
        return { orderNumber, total };
      } catch (err) {
        await rollback(done);
        throw err;
      }
    } catch (err) {
      if (isDuplicateKey(err, 'orderNumber')) continue;
      throw err;
    }
  }
  throw new OrderError('Impossible de générer la référence de commande. Veuillez réessayer.', 500);
}
