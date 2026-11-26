import type { FilterQuery } from 'mongoose';
import { escapeRegex, normalizePhone } from './utils';
import { ORDER_STATUSES, OrderDoc, OrderStatus } from '../models/Order';

export interface OrderQuery {
  q?: string;
  status?: string;
  from?: string;
  to?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Shared by the admin orders table and the Excel export so both always return the same rows. */
export function buildOrderFilter(params: OrderQuery): FilterQuery<OrderDoc> {
  const filter: FilterQuery<OrderDoc> = {};

  if (params.status && (ORDER_STATUSES as readonly string[]).includes(params.status)) {
    filter.status = params.status as OrderStatus;
  }

  const q = params.q?.trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const phone = normalizePhone(q);
    filter.$or = [
      { 'customer.fullName': rx },
      { orderNumber: rx },
      { 'customer.phone': new RegExp(escapeRegex(phone || q), 'i') },
    ];
  }

  // Morocco runs on UTC+1; interpret the picked days in that timezone.
  const range: { $gte?: Date; $lte?: Date } = {};
  if (params.from && DATE_RE.test(params.from)) range.$gte = new Date(`${params.from}T00:00:00.000+01:00`);
  if (params.to && DATE_RE.test(params.to)) range.$lte = new Date(`${params.to}T23:59:59.999+01:00`);
  if (range.$gte || range.$lte) filter.createdAt = range;

  return filter;
}
