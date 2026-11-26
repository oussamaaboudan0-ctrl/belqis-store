import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { buildOrderFilter } from '@/lib/orders-query';
import Order from '@/models/Order';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAD_FORMAT = '#,##0.00 "MAD"';
const MAX_ROWS = 20000;

/** Excel has no timezones: shift the instant so the cell displays Casablanca wall-clock time. */
function toCasablancaWallClock(date: Date) {
  const local = date.toLocaleString('sv-SE', { timeZone: 'Africa/Casablanca' }); // "YYYY-MM-DD HH:mm:ss"
  return new Date(`${local.replace(' ', 'T')}Z`);
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });

  const sp = new URL(req.url).searchParams;
  const id = sp.get('id');

  try {
    await connectDB();
    const filter =
      id && isValidObjectId(id)
        ? { _id: id }
        : buildOrderFilter({
            q: sp.get('q') ?? undefined,
            status: sp.get('status') ?? undefined,
            from: sp.get('from') ?? undefined,
            to: sp.get('to') ?? undefined,
          });
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(MAX_ROWS).lean();

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Belqis Clothes';
    wb.created = new Date();
    const ws = wb.addWorksheet('Commandes', { views: [{ state: 'frozen', ySplit: 1 }] });

    ws.columns = [
      { header: 'ID commande', key: 'id', width: 28 },
      { header: 'Référence', key: 'orderNumber', width: 20 },
      { header: 'Client', key: 'name', width: 24 },
      { header: 'Téléphone', key: 'phone', width: 16 },
      { header: 'Ville', key: 'city', width: 16 },
      { header: 'Adresse complète', key: 'address', width: 38 },
      { header: 'Date de commande', key: 'date', width: 20 },
      { header: 'Produits', key: 'products', width: 36 },
      { header: 'Tailles', key: 'sizes', width: 12 },
      { header: 'Couleurs', key: 'colors', width: 16 },
      { header: 'Quantités', key: 'quantities', width: 11 },
      { header: 'Prix unitaires', key: 'unitPrices', width: 18 },
      { header: 'Sous-totaux', key: 'subtotals', width: 18 },
      { header: 'Frais de livraison', key: 'deliveryFee', width: 18 },
      { header: 'Montant total', key: 'total', width: 18 },
      { header: 'Mode de paiement', key: 'payment', width: 18 },
      { header: 'Statut', key: 'status', width: 15 },
      { header: 'Notes du client', key: 'notes', width: 34 },
    ];

    const header = ws.getRow(1);
    header.height = 28;
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFD9B96E' }, size: 11 };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B0B0B' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { bottom: { style: 'medium', color: { argb: 'FFB8924A' } } };
    });

    const join = (arr: (string | number)[]) => arr.join('\n');
    let grandTotal = 0;

    orders.forEach((o, index) => {
      grandTotal += o.status === 'CANCELLED' ? 0 : o.total;
      const c = o.customer ?? { fullName: '', phone: '', city: '', address: '' };
      const row = ws.addRow({
        id: String(o._id),
        orderNumber: o.orderNumber,
        name: c.fullName,
        phone: c.phone,
        city: c.city,
        address: c.address,
        date: toCasablancaWallClock(new Date(o.createdAt as unknown as string)),
        products: join(o.items.map((i) => i.productName)),
        sizes: join(o.items.map((i) => i.size)),
        colors: join(o.items.map((i) => i.color)),
        quantities: join(o.items.map((i) => i.quantity)),
        unitPrices: join(o.items.map((i) => `${i.unitPrice.toFixed(2)} MAD`)),
        subtotals: join(o.items.map((i) => `${i.subtotal.toFixed(2)} MAD`)),
        deliveryFee: o.deliveryFee,
        total: o.total,
        payment: o.paymentMethod === 'COD' ? 'Paiement à la livraison' : o.paymentMethod,
        status: o.status,
        notes: o.notes ?? '',
      });
      row.alignment = { vertical: 'top', wrapText: true };
      row.getCell('date').numFmt = 'dd/mm/yyyy hh:mm';
      row.getCell('deliveryFee').numFmt = MAD_FORMAT;
      row.getCell('total').numFmt = MAD_FORMAT;
      row.getCell('total').font = { bold: true };
      row.getCell('phone').numFmt = '@';
      row.getCell('quantities').alignment = { vertical: 'top', horizontal: 'center', wrapText: true };
      if (index % 2 === 1) {
        row.eachCell((cell) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F3EC' } };
        });
      }
      row.eachCell((cell) => {
        cell.border = { bottom: { style: 'thin', color: { argb: 'FFE9E0CE' } } };
      });
    });

    if (orders.length > 0) {
      ws.addRow({});
      const summary = ws.addRow({ phone: 'TOTAL (hors annulées)', total: grandTotal });
      summary.getCell('phone').font = { bold: true };
      summary.getCell('total').numFmt = MAD_FORMAT;
      summary.getCell('total').font = { bold: true, color: { argb: 'FFB8924A' } };
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
    }

    const buffer = Buffer.from(await wb.xlsx.writeBuffer());
    const stamp = new Date().toISOString().slice(0, 10);
    const name =
      id && orders[0] ? `belqis-commande-${orders[0].orderNumber}.xlsx` : `belqis-commandes-${stamp}.xlsx`;

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[export]', err);
    return NextResponse.json({ error: 'Échec de l’export.' }, { status: 500 });
  }
}
