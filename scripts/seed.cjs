const { Pool } = require("pg");

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
});

const PRODUCTS = [
  ["Minyak Goreng Bimoli 2L", "Sembako", 38500, 42, "images/minyak.jpg", "8991002101011", "pcs"],
  ["Beras Pulen Setra Ramos 5kg", "Sembako", 68000, 15, "images/beras.jpg", "8993006123457", "sak"],
  ["Indomie Goreng Special (Dus)", "Sembako", 110000, 8, "images/indomie.jpg", "8992388101015", "dus"],
  ["Coca Cola 1.5L", "Minuman", 16500, 24, "images/kola.jpg", "5449000000996", "botol"],
  ["Djarum Super 12", "Rokok", 26000, 50, "images/rokok.jpg", "8991906101013", "bungkus"],
  ["Beng Beng Chocolate 20g", "Makanan Ringan", 2500, 120, "images/wafer.jpg", "8991002102018", "pcs"],
  ["Sunlight Jeruk Nipis 755ml", "Kebutuhan Rumah Tangga", 17500, 30, "images/sabun.jpg", "8993006112229", "pcs"],
  ["Aqua Botol 600ml", "Minuman", 3500, 85, "images/air.jpg", "8993006111112", "botol"],
  ["Telur Ayam Negeri 1kg", "Sembako", 28000, 26, "images/telur.jpg", "8996009101019", "kg"],
  ["Gula Pasir Gulaku 1kg", "Sembako", 15500, 40, "images/gula.jpg", "8996009101014", "pcs"],
];

const SETTINGS = {
  storeName: "TOKO POS",
  storeTagline: "Kasir Utama • Offline Mode",
  storeAddress: "Jl. Merdeka No. 27, Bandung",
  cashier: "Budi Santoso",
  shift: "Kasir Shift 1",
  taxRate: "0",
  minStock: "10",
  receiptFooter: "Terima kasih sudah berbelanja. Barang yang sudah dibeli tidak dapat ditukar.",
};

// Deterministic pseudo-random so repeated seeds stay consistent
function makeRand(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let seededProducts = 0;
    for (const [name, category, price, stock, image, barcode, unit] of PRODUCTS) {
      const res = await client.query(
        `INSERT INTO products (name, category, price, stock, image, barcode, unit)
         SELECT $1, $2, $3, $4, $5, $6, $7
         WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = $1)`,
        [name, category, price, stock, image, barcode, unit]
      );
      seededProducts += res.rowCount;
    }

    for (const [key, value] of Object.entries(SETTINGS)) {
      await client.query(
        `INSERT INTO settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO NOTHING`,
        [key, value]
      );
    }

    const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM sales");
    let seededSales = 0;
    if (rows[0].n === 0) {
      const rand = makeRand(97);
      const productRes = await client.query(
        "SELECT id, name, price, stock FROM products ORDER BY id"
      );
      const prods = productRes.rows;
      const methods = ["Tunai", "QRIS", "Transfer", "Debit", "E-wallet"];
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      for (let i = 0; i < 18; i++) {
        const hour = 8 + Math.floor(rand() * 10); // 08:00 - 17:59
        const minute = Math.floor(rand() * 60);
        const when = new Date(today.getTime() + hour * 3600000 + minute * 60000);
        if (when > now) continue;

        const lineCount = 1 + Math.floor(rand() * 4);
        const chosen = [];
        for (let l = 0; l < lineCount; l++) {
          const p = prods[Math.floor(rand() * prods.length)];
          if (chosen.find((c) => c.id === p.id)) continue;
          chosen.push({ ...p, qty: 1 + Math.floor(rand() * 3) });
        }
        if (chosen.length === 0) continue;

        const subtotal = chosen.reduce((s, c) => s + c.price * c.qty, 0);
        const itemCount = chosen.reduce((s, c) => s + c.qty, 0);
        const method = methods[Math.floor(rand() * methods.length)];
        const paid = method === "Tunai" ? Math.ceil(subtotal / 5000) * 5000 : subtotal;
        const seq = String(i + 1).padStart(3, "0");
        const d = new Date(when);
        const receiptNo = `TOKO/${String(d.getFullYear()).slice(2)}${String(
          d.getMonth() + 1
        ).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}/${seq}`;

        const saleRes = await client.query(
          `INSERT INTO sales (receipt_no, cashier, method, subtotal, discount, tax, total, paid, "change", item_count, status, created_at)
           VALUES ($1,$2,$3,$4,0,0,$4,$5,$6,$7,'synced',$8)
           RETURNING id`,
          [
            receiptNo,
            SETTINGS.cashier,
            method,
            subtotal,
            paid,
            paid - subtotal,
            itemCount,
            when,
          ]
        );
        const saleId = saleRes.rows[0].id;
        for (const c of chosen) {
          await client.query(
            `INSERT INTO sale_items (sale_id, product_id, name, price, qty, line_total)
             VALUES ($1,$2,$3,$4,$5,$6)`,
            [saleId, c.id, c.name, c.price, c.qty, c.price * c.qty]
          );
        }
        seededSales++;
      }
    }

    await client.query("COMMIT");
    console.log(
      `Seed complete — ${seededProducts} products inserted, ${seededSales} sales inserted, ${Object.keys(SETTINGS).length} settings upserted.`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
