export const CATEGORIES = [
  "Semua",
  "Sembako",
  "Minuman",
  "Makanan Ringan",
  "Rokok",
  "Kebutuhan Rumah Tangga",
] as const;

export const PAYMENT_METHODS = [
  "Tunai",
  "QRIS",
  "Transfer",
  "Debit",
  "E-wallet",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type Promo = {
  id: string;
  label: string;
  kind: "percent" | "amount";
  value: number;
};

export const PROMOS: Promo[] = [
  { id: "weekend", label: "Promo Weekend Ceria — 10%", kind: "percent", value: 10 },
  { id: "member", label: "Voucher Member Baru — Rp 5.000", kind: "amount", value: 5000 },
  { id: "paket", label: "Paket Hemat — 15%", kind: "percent", value: 15 },
  { id: "ongkir", label: "Potongan Ongkir — Rp 3.000", kind: "amount", value: 3000 },
];
