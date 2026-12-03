export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  barcode: string | null;
  image: string | null;
  unit: string;
  createdAt?: string;
};

export type CartItem = {
  productId: number;
  name: string;
  price: number;
  qty: number;
  stock: number;
  image: string | null;
  unit: string;
};

export type SaleLine = {
  productId?: number | null;
  name: string;
  price: number;
  qty: number;
  lineTotal: number;
};

export type SaleRecord = {
  id: number | string;
  receiptNo: string;
  cashier: string;
  method: string;
  promo?: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  change: number;
  itemCount: number;
  status?: string;
  createdAt: string;
  items: SaleLine[];
};

export type StoreSettings = {
  storeName: string;
  storeTagline: string;
  storeAddress: string;
  cashier: string;
  shift: string;
  taxRate: string;
  minStock: string;
  receiptFooter: string;
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "TOKO POS",
  storeTagline: "Kasir Utama • Offline Mode",
  storeAddress: "Jl. Merdeka No. 27, Bandung",
  cashier: "Budi Santoso",
  shift: "Kasir Shift 1",
  taxRate: "0",
  minStock: "10",
  receiptFooter: "Terima kasih sudah berbelanja.",
};
