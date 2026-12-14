import 'dotenv/config';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { getInitialProductDetails } from '../scripts/initial-product-details';

test('fragrance migration backfills legacy rows without changing catalog fields', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  assert.ok(new URL(process.env.DATABASE_URL!).pathname.endsWith('_test'));
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const schema = `profile_migration_${process.pid}`;
    await c.query('CREATE SCHEMA ' + schema);
    await c.query('SET LOCAL search_path TO ' + schema);
    await c.query(await readFile('migrations/001_catalog.sql', 'utf8'));
    await c.query(await readFile('migrations/002_product_promotions.sql', 'utf8'));
    for (let id = 1; id <= 8; id++) await c.query(`INSERT INTO products(id,name,brand,price,sale_price,volume_ml,gender,is_active,featured,is_new)
      VALUES($1,'Legacy fixture','Migration tests',10000,8500,50,'unisex',$2,$3,$4)`, [id, id % 2 === 0, id % 3 === 0, id % 4 === 0]);
    const before = (await c.query('SELECT id,name,price,sale_price,is_active,featured,is_new FROM products ORDER BY id')).rows;
    await c.query(await readFile('migrations/003_product_fragrance_profile.sql', 'utf8'));
    assert.deepEqual((await c.query('SELECT id,name,price,sale_price,is_active,featured,is_new FROM products ORDER BY id')).rows, before);
    await c.query(await readFile('migrations/004_product_type.sql', 'utf8'));
    assert.equal((await c.query("SELECT count(*)::int AS count FROM products WHERE product_type='perfume'")).rows[0].count, 8);
    assert.deepEqual((await c.query('SELECT id,name,price,sale_price,is_active,featured,is_new FROM products ORDER BY id')).rows, before);
    for (const product of (await c.query('SELECT id,notes,longevity FROM products ORDER BY id')).rows) {
      const initial = getInitialProductDetails(product.id);
      assert.deepEqual(product.notes, initial.notes);
      assert.equal(product.longevity, initial.longevity);
    }
  } finally {
    // The entire temporary schema and all fixtures disappear with this rollback.
    await c.query('ROLLBACK'); c.release(); await db.end();
  }
});
