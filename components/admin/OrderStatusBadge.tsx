import { STATUS_LABELS, STATUS_STYLES } from '@/lib/order-status';
import type { OrderStatus } from '@/lib/order-status';
import { cn } from '@/lib/utils';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn('badge', STATUS_STYLES[status])}>{STATUS_LABELS[status]}</span>;
}
