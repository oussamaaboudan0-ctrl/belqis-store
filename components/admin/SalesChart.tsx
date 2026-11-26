'use client';

import { useState } from 'react';
import { formatPrice } from '@/lib/utils';

interface Point {
  date: string;
  revenue: number;
  orders: number;
}

/** Dependency-free SVG bar chart of daily revenue. */
export function SalesChart({ data }: { data: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const W = 900;
  const H = 240;
  const pad = { top: 16, right: 8, bottom: 28, left: 8 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const barW = innerW / data.length;
  const active = hover != null ? data[hover] : null;

  return (
    <div>
      <div className="mb-3 flex min-h-6 items-center justify-between text-sm">
        <span className="text-ink-muted">
          {active
            ? new Date(active.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
            : '30 derniers jours'}
        </span>
        {active && (
          <span className="font-medium">
            {formatPrice(active.revenue, 'fr')} · {active.orders} commande{active.orders > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Chiffre d'affaires quotidien">
        {[0, 0.5, 1].map((r) => (
          <line
            key={r}
            x1={pad.left}
            x2={W - pad.right}
            y1={pad.top + innerH * (1 - r)}
            y2={pad.top + innerH * (1 - r)}
            stroke="#E9E0CE"
            strokeDasharray={r === 0 ? undefined : '4 4'}
          />
        ))}
        {data.map((d, i) => {
          const h = (d.revenue / max) * innerH;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.left + i * barW} y={pad.top} width={barW} height={innerH} fill="transparent" />
              <rect
                x={pad.left + i * barW + barW * 0.15}
                y={pad.top + innerH - h}
                width={barW * 0.7}
                height={Math.max(h, d.revenue > 0 ? 2 : 0)}
                fill={hover === i ? '#B8924A' : '#0B0B0B'}
                rx={1}
              />
              {(i % 5 === 0 || i === data.length - 1) && (
                <text x={pad.left + i * barW + barW / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#6B6760">
                  {d.date.slice(8)}/{d.date.slice(5, 7)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
