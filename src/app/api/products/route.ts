import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ilike, or, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const category = searchParams.get("category");

  const conditions = [];
  if (q) {
    conditions.push(
      or(
        ilike(products.name, `%${q}%`),
        ilike(products.barcode ?? sql`''`, `%${q}%`),
        ilike(products.category, `%${q}%`)
      )
    );
  }
  if (category && category !== "Semua") {
    conditions.push(sql`${products.category} = ${category}`);
  }

  const rows = await db
    .select()
    .from(products)
    .where(conditions.length ? sql`(${sql.join(conditions, sql` AND `)})` : undefined)
    .orderBy(products.name);

  return NextResponse.json({ products: rows });
}

export async function POST(request: Request) {
  const body = await request.json();
  const name = String(body.name ?? "").trim();
  const category = String(body.category ?? "Sembako").trim();
  const price = Math.max(0, Math.round(Number(body.price ?? 0)));
  const stock = Math.max(0, Math.round(Number(body.stock ?? 0)));

  if (!name) {
    return NextResponse.json({ error: "Nama produk wajib diisi." }, { status: 400 });
  }
  if (!Number.isFinite(price)) {
    return NextResponse.json({ error: "Harga tidak valid." }, { status: 400 });
  }

  const inserted = await db
    .insert(products)
    .values({
      name,
      category,
      price,
      stock,
      barcode: body.barcode ? String(body.barcode) : null,
      image: body.image ? String(body.image) : null,
      unit: body.unit ? String(body.unit) : "pcs",
    })
    .returning();

  return NextResponse.json({ product: inserted[0] }, { status: 201 });
}
