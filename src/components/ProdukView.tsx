"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2, X, PackageSearch } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { num } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function ProdukView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "Sembako",
    price: "",
    stock: "",
    barcode: "",
    unit: "pcs",
    image: "",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      setProducts(data.products ?? []);
    } catch {
      setToast("Gagal memuat produk dari server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const patch = async (id: number, body: Record<string, unknown>, silent = false) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setProducts((prev) => prev.map((p) => (p.id === id ? data.product : p)));
      if (!silent) setToast("Perubahan tersimpan.");
      return true;
    } catch {
      setToast("Gagal menyimpan perubahan.");
      await load();
      return false;
    }
  };

  const submitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setToast("Nama produk wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price) || 0,
          stock: Number(form.stock) || 0,
        }),
      });
      if (!res.ok) throw new Error();
      setToast("Produk ditambahkan.");
      setForm({
        name: "",
        category: "Sembako",
        price: "",
        stock: "",
        barcode: "",
        unit: "pcs",
        image: "",
      });
      setAdding(false);
      await load();
    } catch {
      setToast("Gagal menambahkan produk.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setToast("Produk dihapus.");
    } catch {
      setToast("Gagal menghapus produk.");
    } finally {
      setConfirmDelete(null);
    }
  };

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.barcode ?? "").includes(q)
    );
  });

  const totalValue = products.reduce((s, p) => s + p.price * p.stock, 0);

  return (
    <div className="flex-1 overflow-y-auto thin-scroll bg-surface p-space-md pb-24 lg:pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-space-md">
        <div>
          <h1 className="text-headline-lg text-on-surface font-semibold">Katalog Produk</h1>
          <p className="text-body-md text-on-surface-variant">
            {products.length} produk • nilai stok{" "}
            <span className="tnum font-semibold text-primary">{num(totalValue)}</span>
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-outline">
              <Search size={16} />
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari produk / barcode..."
              className="w-full pl-9 pr-3 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-md"
            />
          </div>
          <button
            onClick={() => setAdding((v) => !v)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors shrink-0"
          >
            {adding ? <X size={16} /> : <Plus size={16} />}
            {adding ? "Batal" : "Tambah Produk"}
          </button>
        </div>
      </div>

      {adding && (
        <form
          onSubmit={submitNew}
          className="mb-space-md bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md animate-sheet-up"
        >
          <p className="text-label-lg font-semibold text-on-surface mb-3">Produk baru</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Field label="Nama produk">
              <input
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Mis. Kopi Kapal Api 165g"
                className={inputCls}
              />
            </Field>
            <Field label="Kategori">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputCls}
              >
                {CATEGORIES.filter((c) => c !== "Semua").map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Harga (Rp)">
              <input
                inputMode="numeric"
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: e.target.value.replace(/\D/g, "") })
                }
                placeholder="0"
                className={`${inputCls} tnum`}
              />
            </Field>
            <Field label="Stok awal">
              <input
                inputMode="numeric"
                value={form.stock}
                onChange={(e) =>
                  setForm({ ...form, stock: e.target.value.replace(/\D/g, "") })
                }
                placeholder="0"
                className={`${inputCls} tnum`}
              />
            </Field>
            <Field label="Barcode">
              <input
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                placeholder="899..."
                className={`${inputCls} tnum`}
              />
            </Field>
            <Field label="Satuan">
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="pcs"
                className={inputCls}
              />
            </Field>
            <Field label="Foto produk (opsional)">
              <input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="images/produk.jpg"
                className={inputCls}
              />
            </Field>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-primary-container text-on-primary-container text-label-lg font-semibold hover:bg-primary transition-colors disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Produk"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <Th>Produk</Th>
                <Th>Kategori</Th>
                <Th align="right">Harga</Th>
                <Th align="center">Stok</Th>
                <Th align="right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-outline-variant">
                    <td colSpan={5} className="p-3">
                      <div className="h-10 rounded-lg bg-surface-container-low animate-pulse" />
                    </td>
                  </tr>
                ))}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center">
                    <PackageSearch size={30} className="mx-auto text-outline mb-2" />
                    <p className="text-label-lg text-on-surface-variant">
                      Tidak ada produk yang cocok
                    </p>
                  </td>
                </tr>
              )}

              {!loading &&
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-outline-variant last:border-0 hover:bg-surface-container-low/60 transition-colors"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-surface-container-low overflow-hidden shrink-0 flex items-center justify-center">
                          {p.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-label-sm text-outline">—</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-label-lg text-on-surface font-semibold truncate">
                            {p.name}
                          </p>
                          <p className="text-body-sm text-outline tnum truncate">
                            {p.barcode || "tanpa barcode"} • {p.unit}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-full bg-surface-container-high text-on-surface-variant text-label-md whitespace-nowrap">
                        {p.category}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <input
                        inputMode="numeric"
                        defaultValue={String(p.price)}
                        onBlur={(e) => {
                          const v = Number(e.target.value.replace(/\D/g, ""));
                          if (v !== p.price && v > 0) patch(p.id, { price: v });
                          else e.target.value = String(p.price);
                        }}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                        className="w-28 px-2 py-1.5 text-right bg-surface-container-low border border-transparent hover:border-outline-variant focus:border-primary focus:outline-none rounded-lg text-label-lg tnum text-on-surface"
                        aria-label={`Harga ${p.name}`}
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => patch(p.id, { stock: Math.max(0, p.stock - 1) }, true)}
                          className="w-7 h-7 rounded-lg border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary transition-colors"
                          aria-label="Kurangi stok"
                        >
                          −
                        </button>
                        <input
                          inputMode="numeric"
                          defaultValue={String(p.stock)}
                          onBlur={(e) => {
                            const v = Number(e.target.value.replace(/\D/g, ""));
                            if (v !== p.stock) patch(p.id, { stock: v });
                            else e.target.value = String(p.stock);
                          }}
                          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                          className={`w-16 px-2 py-1.5 text-center bg-surface-container-low border border-transparent hover:border-outline-variant focus:border-primary focus:outline-none rounded-lg text-label-lg tnum ${
                            p.stock <= 10 ? "text-error font-semibold" : "text-on-surface"
                          }`}
                          aria-label={`Stok ${p.name}`}
                        />
                        <button
                          onClick={() => patch(p.id, { stock: p.stock + 1 }, true)}
                          className="w-7 h-7 rounded-lg border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary transition-colors"
                          aria-label="Tambah stok"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => patch(p.id, { price: p.price, stock: p.stock })}
                          className="p-2 rounded-lg text-outline hover:text-primary hover:bg-surface-container-high transition-colors"
                          aria-label="Simpan baris"
                          title="Simpan baris"
                        >
                          <Pencil size={15} />
                        </button>
                        {confirmDelete === p.id ? (
                          <button
                            onClick={() => remove(p.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-error text-white text-label-md hover:opacity-90"
                          >
                            Hapus?
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(p.id)}
                            className="p-2 rounded-lg text-outline hover:text-error hover:bg-error-container transition-colors"
                            aria-label={`Hapus ${p.name}`}
                            title="Hapus"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-body-sm text-outline mt-3">
        Harga dan stok dapat diubah langsung di tabel — klik kolom lalu tekan Enter atau pindah
        fokus untuk menyimpan.
      </p>

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-sheet-up">
          <div className="px-4 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface text-label-lg shadow-xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-md";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-label-md text-on-surface-variant mb-1">{label}</span>
      {children}
    </label>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right" | "center";
}) {
  return (
    <th
      className={`px-3 py-2.5 text-label-md text-on-surface-variant font-semibold ${
        align === "right"
          ? "text-right"
          : align === "center"
          ? "text-center"
          : "text-left"
      }`}
    >
      {children}
    </th>
  );
}
