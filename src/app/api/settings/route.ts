import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(settings);
  const record: Record<string, string> = {};
  for (const row of rows) record[row.key] = row.value;

  return NextResponse.json({
    settings: {
      storeName: record.storeName ?? "TOKO POS",
      storeTagline: record.storeTagline ?? "Kasir Utama • Offline Mode",
      storeAddress: record.storeAddress ?? "",
      cashier: record.cashier ?? "Budi Santoso",
      shift: record.shift ?? "Kasir Shift 1",
      taxRate: record.taxRate ?? "0",
      minStock: record.minStock ?? "10",
      receiptFooter:
        record.receiptFooter ?? "Terima kasih sudah berbelanja.",
    },
  });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const entries = Object.entries(body as Record<string, unknown>).filter(
    ([, v]) => typeof v === "string" || typeof v === "number"
  );

  if (entries.length === 0) {
    return NextResponse.json({ error: "Tidak ada data untuk disimpan." }, { status: 400 });
  }

  for (const [key, value] of entries) {
    await db
      .insert(settings)
      .values({ key, value: String(value) })
      .onConflictDoUpdate({ target: settings.key, set: { value: String(value) } });
  }

  await db.execute(sql`SELECT 1`);
  const rows = await db.select().from(settings);
  const record: Record<string, string> = {};
  for (const row of rows) record[row.key] = row.value;

  return NextResponse.json({ settings: record });
}
