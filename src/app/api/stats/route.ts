import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, saleItems, sales, settings } from "@/db/schema";
import { desc, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

export async function GET() {
  const todayTotals = (await db.execute(sql`
    SELECT
      COALESCE(SUM(total), 0)::int AS revenue,
      COUNT(*)::int AS transactions,
      COALESCE(SUM(item_count), 0)::int AS items,
      COALESCE(SUM(CASE WHEN method = 'Tunai' THEN total ELSE 0 END), 0)::int AS cash
    FROM sales
    WHERE date(created_at) = current_date
  `)) as unknown as { rows: Row[] };

  const hourly = (await db.execute(sql`
    SELECT EXTRACT(hour FROM created_at)::int AS hour, COUNT(*)::int AS n, COALESCE(SUM(total),0)::int AS revenue
    FROM sales
    WHERE date(created_at) = current_date
    GROUP BY 1 ORDER BY 1
  `)) as unknown as { rows: Row[] };

  const byMethod = (await db.execute(sql`
    SELECT method, COUNT(*)::int AS n, COALESCE(SUM(total),0)::int AS revenue
    FROM sales WHERE date(created_at) = current_date GROUP BY 1 ORDER BY 2 DESC
  `)) as unknown as { rows: Row[] };

  const topProducts = (await db.execute(sql`
    SELECT si.name, SUM(si.qty)::int AS qty, SUM(si.line_total)::int AS revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    WHERE s.created_at >= current_date - interval '7 days'
    GROUP BY si.name ORDER BY revenue DESC LIMIT 6
  `)) as unknown as { rows: Row[] };

  const recentRows = await db
    .select()
    .from(sales)
    .orderBy(desc(sales.createdAt))
    .limit(8);

  const recentItems =
    recentRows.length > 0
      ? await db
          .select()
          .from(saleItems)
          .where(
            sql`${saleItems.saleId} IN (${sql.join(
              recentRows.map((r) => sql`${r.id}`),
              sql`, `
            )})`
          )
      : [];

  const allProducts = await db.select().from(products).orderBy(products.name);
  const settingsRows = await db.select().from(settings);
  const minStock = Number(settingsRows.find((s) => s.key === "minStock")?.value ?? 10);

  const totals = todayTotals.rows[0] ?? { revenue: 0, transactions: 0, items: 0, cash: 0 };
  const transactions = Number(totals.transactions);
  const revenue = Number(totals.revenue);

  const lowStock = allProducts
    .filter((p) => p.stock <= minStock)
    .sort((a, b) => a.stock - b.stock);

  return NextResponse.json({
    today: {
      revenue,
      transactions,
      items: Number(totals.items),
      cash: Number(totals.cash),
      average: transactions > 0 ? Math.round(revenue / transactions) : 0,
    },
    hourly: hourly.rows.map((r) => ({
      hour: Number(r.hour),
      n: Number(r.n),
      revenue: Number(r.revenue),
    })),
    byMethod: byMethod.rows.map((r) => ({
      method: String(r.method),
      n: Number(r.n),
      revenue: Number(r.revenue),
    })),
    topProducts: topProducts.rows.map((r) => ({
      name: String(r.name),
      qty: Number(r.qty),
      revenue: Number(r.revenue),
    })),
    lowStock: lowStock.map((p) => ({
      id: p.id,
      name: p.name,
      stock: p.stock,
      unit: p.unit,
      price: p.price,
    })),
    recent: recentRows.map((sale) => ({
      ...sale,
      items: recentItems.filter((i) => i.saleId === sale.id),
    })),
  });
}
