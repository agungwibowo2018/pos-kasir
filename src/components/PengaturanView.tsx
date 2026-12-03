"use client";

import { useEffect, useState } from "react";
import { Save, Trash2, WifiOff, CheckCircle2 } from "lucide-react";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/types";
import { QUEUE_KEY } from "@/components/AppShell";

export default function PengaturanView() {
  const [form, setForm] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.settings && setForm({ ...DEFAULT_SETTINGS, ...d.settings }))
      .catch(() => {})
      .finally(() => setLoading(false));

    const readPending = () => {
      try {
        setPending(JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]").length);
      } catch {
        setPending(0);
      }
    };
    readPending();
    window.addEventListener("tokopos:queue", readPending);
    return () => window.removeEventListener("tokopos:queue", readPending);
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      alert("Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  };

  const clearQueue = () => {
    localStorage.removeItem(QUEUE_KEY);
    window.dispatchEvent(new CustomEvent("tokopos:queue"));
    setPending(0);
  };

  const set = (key: keyof StoreSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <div className="flex-1 overflow-y-auto thin-scroll bg-surface p-space-md pb-24 lg:pb-6">
      <div className="mb-space-md">
        <h1 className="text-headline-lg text-on-surface font-semibold">Pengaturan</h1>
        <p className="text-body-md text-on-surface-variant">
          Profil toko, pajak, dan struk — berlaku untuk transaksi berikutnya.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        <form onSubmit={save} className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md flex flex-col gap-4">
          <fieldset className="flex flex-col gap-3">
            <legend className="text-headline-sm text-on-surface mb-1">Profil toko</legend>
            <Row>
              <Label>Nama toko</Label>
              <Input value={form.storeName} onChange={set("storeName")} />
            </Row>
            <Row>
              <Label>Alamat (untuk struk)</Label>
              <Input value={form.storeAddress} onChange={set("storeAddress")} />
            </Row>
            <Row>
              <Label>Tagline</Label>
              <Input value={form.storeTagline} onChange={set("storeTagline")} />
            </Row>
          </fieldset>

          <fieldset className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <legend className="text-headline-sm text-on-surface mb-1">Shift &amp; kasir</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Row>
                <Label>Nama kasir</Label>
                <Input value={form.cashier} onChange={set("cashier")} />
              </Row>
              <Row>
                <Label>Label shift</Label>
                <Input value={form.shift} onChange={set("shift")} />
              </Row>
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <legend className="text-headline-sm text-on-surface mb-1">Perhitungan</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Row>
                <Label>Pajak / lainnya (%)</Label>
                <Input
                  value={form.taxRate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      taxRate: e.target.value.replace(/[^\d.]/g, ""),
                    })
                  }
                  tnum
                />
              </Row>
              <Row>
                <Label>Batas stok minimum</Label>
                <Input
                  value={form.minStock}
                  onChange={(e) =>
                    setForm({ ...form, minStock: e.target.value.replace(/\D/g, "") })
                  }
                  tnum
                />
              </Row>
            </div>
            <Row>
              <Label>Catatan kaki struk</Label>
              <textarea
                value={form.receiptFooter}
                onChange={set("receiptFooter")}
                rows={2}
                className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-md resize-none"
              />
            </Row>
          </fieldset>

          <div className="flex items-center gap-3 border-t border-outline-variant pt-4">
            <button
              type="submit"
              disabled={saving || loading}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
            >
              <Save size={16} /> {saving ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
            {saved && (
              <span className="flex items-center gap-1.5 text-label-lg text-primary animate-fade-in">
                <CheckCircle2 size={16} /> Tersimpan
              </span>
            )}
          </div>
        </form>

        <div className="flex flex-col gap-3">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md">
            <h2 className="text-headline-sm text-on-surface mb-2">Mode offline</h2>
            <p className="text-body-sm text-on-surface-variant leading-5">
              Saat server tidak terjangkau, transaksi tetap bisa dibayar. Struk disimpan di
              antrean lokal browser dan dikirim otomatis begitu koneksi pulih.
            </p>
            <div className="mt-3 flex items-center justify-between px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant">
              <span className="text-label-lg text-on-surface flex items-center gap-2">
                <WifiOff size={15} className="text-secondary" /> Antrean offline
              </span>
              <span className="text-label-lg font-bold tnum text-primary">{pending} struk</span>
            </div>
            <button
              onClick={clearQueue}
              disabled={pending === 0}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-outline-variant text-label-lg text-error hover:bg-error-container transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Trash2 size={15} /> Bersihkan antrean
            </button>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-space-md">
            <h2 className="text-headline-sm text-on-surface mb-2">Pintasan papan ketik</h2>
            <ul className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
              <li className="flex justify-between">
                <span>Fokus pencarian / scan</span>
                <kbd className="px-2 py-0.5 bg-surface-container-highest rounded text-label-md">
                  F3
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Buka pembayaran</span>
                <kbd className="px-2 py-0.5 bg-surface-container-highest rounded text-label-md">
                  F9
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Tutup panel / batal</span>
                <kbd className="px-2 py-0.5 bg-surface-container-highest rounded text-label-md">
                  Esc
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Konfirmasi pembayaran</span>
                <kbd className="px-2 py-0.5 bg-surface-container-highest rounded text-label-md">
                  Enter
                </kbd>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-label-md text-on-surface-variant">{children}</span>;
}

function Input({
  value,
  onChange,
  tnum,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  tnum?: boolean;
}) {
  return (
    <input
      value={value}
      onChange={onChange}
      className={`w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-md ${
        tnum ? "tnum" : ""
      }`}
    />
  );
}
