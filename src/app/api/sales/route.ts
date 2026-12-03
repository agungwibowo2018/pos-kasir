import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, saleItems, sales } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(100, Number(searchParams.get("limit") ?? 20));
  const today = searchParams.get("today") === "1";

  const rows = await db
    .select()
    .from(sales)
    .where(
      today
        ? sql`date(${sales.createdAt}) = current_date`
        : undefined
    )
    .orderBy(desc(sales.createdAt))
    .limit(limit);

  const items =
    rows.length > 0
      ? await db
          .select()
          .from(saleItems)
          .where(
            sql`${saleItems.saleId} IN (${sql.join(
              rows.map((r) => sql`${r.id}`),
              sql`, `
            )})`
          )
      : [];

  const withItems = rows.map((sale) => ({
    ...sale,
    items: items.filter((i) => i.saleId === sale.id),
  }));

  return NextResponse.json({ sales: withItems });
}

type SaleBody = {
  receiptNo?: string;
  cashier?: string;
  method?: string;
  promo?: string | null;
  subtotal?: number;
  discount?: number;
  tax?: number;
  total?: number;
  paid?: number;
  change?: number;
  itemCount?: number;
  status?: string;
  items?: Array<{ productId?: number | null; name: string; price: number; qty: number }>;
};

export async function POST(request: Request) {
  const body = (await request.json()) as SaleBody;
  const items = Array.isArray(body.items) ? body.items : [];

  if (items.length === 0) {
    return NextResponse.json({ error: "Keranjang kosong." }, { status: 400 });
  }
  for (const item of items) {
    if (!item.name || !Number.isFinite(item.price) || !Number.isFinite(item.qty) || item.qty < 1) {
      return NextResponse.json({ error: "Item keranjang tidak valid." }, { status: 400 });
    }
  }

  const subtotal = items.reduce((s, i) => s + Math.round(i.price) * Math.round(i.qty), 0);
  const discount = Math.min(subtotal, Math.max(0, Math.round(body.discount ?? 0)));
  const tax = Math.max(0, Math.round(body.tax ?? 0));
  const total = subtotal - discount + tax;
  const method = body.method || "Tunai";
  const paid = Math.max(total, Math.round(body.paid ?? total));
  const change = Math.max(0, paid - total);

  try {
    const created = await db.transaction(async (tx) => {
      const [sale] = await tx
        .insert(sales)
        .values({
          receiptNo: body.receiptNo || `TOKO/${Date.now()}`,
          cashier: body.cashier || "Kasir",
          method,
          promo: body.promo || null,
          subtotal,
          discount,
          tax,
          total,
          paid,
          change,
          itemCount: items.reduce((s, i) => s + Math.round(i.qty), 0),
          status: body.status || "synced",
        })
        .returning();

      await tx.insert(saleItems).values(
        items.map((i) => ({
          saleId: sale.id,
          productId: i.productId ?? null,
          name: i.name,
          price: Math.round(i.price),
          qty: Math.round(i.qty),
          lineTotal: Math.round(i.price) * Math.round(i.qty),
        }))
      );

      for (const item of items) {
        if (!item.productId) continue;
        await tx.execute(
          sql`UPDATE products SET stock = GREATEST(stock - ${Math.round(item.qty)}, 0) WHERE id = ${item.productId}`
        );
      }

      return sale;
    });

    const lineItems = await db.select().from(saleItems).where(eq(saleItems.saleId, created.id));
    const freshProducts = await db.select().from(products).orderBy(products.name);

    return NextResponse.json(
      { sale: { ...created, items: lineItems }, products: freshProducts },
      { status: 201 }
    );
  } catch (err) {
    console.error("Failed to save sale", err);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi ke server." },
      { status: 500 }
    );
  }
}
