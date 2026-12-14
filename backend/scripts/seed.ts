import "dotenv/config";
import { Pool } from "pg";
import { PRODUCTS } from "../../frontend/src/data/products";
import { mkdir, copyFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { getInitialProductDetails } from './initial-product-details';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("LOCK TABLE products IN EXCLUSIVE MODE");
    if ((await c.query("SELECT 1 FROM products LIMIT 1")).rowCount) {
      console.log("Catalog already populated; skipped");
      await c.query("ROLLBACK");
      return;
    }
    const imagesDirectory = join(process.env.UPLOADS_DIR ?? 'uploads', 'products');
    await mkdir(imagesDirectory, { recursive: true });
    const used = new Set<number>();
    let next = Math.max(...PRODUCTS.map((p) => p.id)) + 1;
    for (const p of PRODUCTS) {
      const id = used.has(p.id) ? next++ : p.id;
      used.add(id);
      const profile = getInitialProductDetails(id);
      await c.query(
        "INSERT INTO products(id,name,brand,price,volume_ml,gender,rating,description,featured,notes,longevity) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        [
          id,
          p.name,
          p.brand,
          p.price,
          Number(p.volume),
          (
            { Унисекс: "unisex", Женский: "female", Мужской: "male" } as Record<
              string,
              string
            >
          )[p.gender] ?? p.gender,
          p.rating,
          p.description,
          p.featured,
          profile.notes,
          profile.longevity,
        ],
      );
      for (const [i, image] of p.images.entries()) {
        const file = basename(image);
        await copyFile(
          `../frontend/public/parfume/${file}`,
          join(imagesDirectory, file),
        );
        await c.query(
          "INSERT INTO product_images(product_id,storage_path,sort_order) VALUES($1,$2,$3)",
          [id, `/uploads/products/${file}`, i],
        );
      }
    }
    await c.query(
      "SELECT setval(pg_get_serial_sequence('products','id'),(SELECT max(id) FROM products))",
    );
    await c.query("COMMIT");
    console.log(`Imported ${PRODUCTS.length} products`);
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
