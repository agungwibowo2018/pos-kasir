import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isFinite(productId)) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const body = await request.json();
  const patch: Partial<typeof products.$inferInsert> = {};

  if (body.name !== undefined) patch.name = String(body.name).trim();
  if (body.category !== undefined) patch.category = String(body.category).trim();
  if (body.price !== undefined) patch.price = Math.max(0, Math.round(Number(body.price)));
  if (body.stock !== undefined) patch.stock = Math.max(0, Math.round(Number(body.stock)));
  if (body.barcode !== undefined) patch.barcode = body.barcode ? String(body.barcode) : null;
  if (body.unit !== undefined) patch.unit = String(body.unit) || "pcs";

  const updated = await db
    .update(products)
    .set(patch)
    .where(eq(products.id, productId))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ product: updated[0] });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isFinite(productId)) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  // Keep sales history intact: detach line items instead of cascading them away.
  await db.execute(sql`UPDATE sale_items SET product_id = NULL WHERE product_id = ${productId}`);
  const deleted = await db
    .delete(products)
    .where(eq(products.id, productId))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
