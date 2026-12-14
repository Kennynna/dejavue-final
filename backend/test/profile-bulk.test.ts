import 'dotenv/config';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Pool } from 'pg';
import { getInitialProductDetails } from '../scripts/initial-product-details';

test('required fragrance profile and atomic, bounded bulk product actions', { skip: !process.env.TEST_DATABASE_URL, timeout: 60000 }, async () => {
  assert.ok(new URL(process.env.DATABASE_URL!).pathname.endsWith('_test'));
  const child = spawn(process.execPath, ['dist/main.js'], { cwd: process.cwd(), env: { ...process.env, PORT: '4073' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '', token = '';
  child.stdout.on('data', data => { log += data; }); child.stderr.on('data', data => { log += data; });
  const origin = 'http://127.0.0.1:4073/api';
  const ids: number[] = [];
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  const brand = `Profile-bulk tests ${process.pid}`;
  const base = { name: 'Bulk fixture', brand, price: 10000, volumeMl: 50, gender: 'unisex', featured: true, notes: { top: ['Бергамот'], heart: ['Роза'], base: ['Мускус'] }, longevity: 'medium' };
  const request = (path: string, method = 'GET', body?: unknown, auth = true) => fetch(origin + path, { method, headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const bulk = (body: unknown) => request('/admin/products/bulk', 'PATCH', body);
  const one = async (id: number) => { const response = await request(`/admin/products/${id}`); assert.equal(response.status, 200); return response.json(); };
  const create = async (overrides = {}) => { const response = await request('/admin/products', 'POST', { ...base, ...overrides }); assert.equal(response.status, 201, await response.clone().text()); const product = await response.json(); ids.push(product.id); return product; };
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      assert.equal(child.exitCode, null, log);
      try { if ((await request('/health')).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, log);
    const login = await request('/auth/login', 'POST', { login: process.env.ADMIN_LOGIN, password: process.env.ADMIN_PASSWORD });
    assert.equal(login.status, 200); token = (await login.json()).accessToken;
    assert.equal((await request('/admin/products/bulk', 'PATCH', { ids: [1], action: 'hide' }, false)).status, 401);
    // Seeded data exactly preserves the previous storefront values.
    for (const id of [1, 2, 3, 4, 5, 6]) { const p = await one(id); const initial = getInitialProductDetails(id); assert.deepEqual(p.notes, initial.notes); assert.equal(p.longevity, initial.longevity); }
    const missing = { ...base } as Partial<typeof base>; delete missing.notes;
    assert.equal((await request('/admin/products', 'POST', missing)).status, 400);
    delete missing.longevity;
    assert.equal((await request('/admin/products', 'POST', { ...base, longevity: undefined })).status, 400);
    for (const notes of [null, [], {}, { ...base.notes, top: [] }, { ...base.notes, top: ['  '] }, { ...base.notes, top: [12] }, { ...base.notes, top: ['Роза', ' роза '] }, { ...base.notes, top: ['a'.repeat(101)] }, { ...base.notes, base: Array.from({ length: 21 }, (_, i) => `note${i}`) }, { ...base.notes, extra: ['bad'] }]) {
      assert.equal((await request('/admin/products', 'POST', { ...base, notes })).status, 400, JSON.stringify(notes));
    }
    for (const longevity of [null, '', 'forever', 2]) assert.equal((await request('/admin/products', 'POST', { ...base, longevity })).status, 400);
    const a = await create({ notes: { top: ['  Лимон  '], heart: ['Жасмин'], base: ['Сандал'] } });
    assert.equal(a.productType, 'perfume');
    const explicitPerfume = await create({ productType: 'perfume' });
    assert.equal(explicitPerfume.productType, 'perfume');
    for (const productType of ['other', 'cosmetics', null, 1]) {
      assert.equal((await request('/admin/products', 'POST', { ...base, productType })).status, 400);
      assert.equal((await request(`/admin/products/${a.id}`, 'PATCH', { productType })).status, 400);
    }
    const b = await create({ price: 199 });
    const zero = await create({ price: 0 });
    assert.deepEqual(a.notes.top, ['Лимон']);
    assert.equal((await request(`/admin/products/${a.id}`, 'PATCH', { notes: { top: ['Новая нота'] } })).status, 400);
    assert.equal((await request(`/admin/products/${a.id}`, 'PATCH', { notes: null })).status, 400);
    assert.equal((await request(`/admin/products/${a.id}`, 'PATCH', { longevity: null })).status, 400);
    const nextNotes = { top: ['Груша'], heart: ['Ладан'], base: ['Амбра'] };
    assert.equal((await request(`/admin/products/${a.id}`, 'PATCH', { notes: nextNotes, longevity: 'high' })).status, 200);
    const persisted = await (await request(`/products/${a.id}`)).json();
    assert.deepEqual(persisted.notes, nextNotes); assert.equal(persisted.longevity, 'high');
    const group = [a.id, b.id];
    for (let retry = 0; retry < 2; retry++) {
      const response = await bulk({ ids: group, action: 'discount', percent: 15 });
      assert.equal(response.status, 200, await response.clone().text());
      const result = await response.json();
      assert.equal(result.updatedCount, 2);
      assert.equal(result.products.find((product: { id: number }) => product.id === b.id).salePrice, 169);
      assert.equal((await one(a.id)).salePrice, 8500); assert.equal((await one(b.id)).salePrice, 169);
    }
    for (const body of [
      { ids: [], action: 'hide' }, { ids: [a.id, a.id], action: 'hide' }, { ids: [String(a.id)], action: 'hide' },
      { ids: Array.from({ length: 501 }, (_, i) => i + 1), action: 'hide' }, { ids: [a.id], action: 'delete' },
      { ids: [a.id], action: 'discount' }, { ids: [a.id], action: 'hide', percent: 15 },
      ...[null, 0, 100, -1, 1.5, '15'].map(percent => ({ ids: group, action: 'discount', percent })),
    ]) assert.equal((await bulk(body)).status, 400, JSON.stringify(body));
    assert.equal((await bulk({ ids: [a.id, 2147483647], action: 'hide' })).status, 404);
    assert.equal((await one(a.id)).isActive, true);
    assert.equal((await bulk({ ids: [a.id, zero.id], action: 'discount', percent: 20 })).status, 400);
    assert.equal((await one(a.id)).salePrice, 8500); assert.equal((await one(zero.id)).salePrice, null);
    const concurrent = await Promise.all([bulk({ ids: group, action: 'discount', percent: 10 }), bulk({ ids: [...group].reverse(), action: 'discount', percent: 20 })]);
    assert.ok(concurrent.every(response => response.status === 200));
    const concurrentPrices = [(await one(a.id)).salePrice, (await one(b.id)).salePrice];
    assert.ok(JSON.stringify(concurrentPrices) === '[9000,179]' || JSON.stringify(concurrentPrices) === '[8000,159]');
    for (const action of ['hide', 'publish', 'unfeature', 'remove-sale']) {
      assert.equal((await bulk({ ids: group, action })).status, 200);
      for (const id of group) {
        const p = await one(id);
        if (action === 'hide') { assert.equal(p.isActive, false); assert.equal((await request(`/products/${id}`)).status, 404); }
        if (action === 'publish') assert.equal((await request(`/products/${id}`)).status, 200);
        if (action === 'unfeature') assert.equal(p.featured, false);
        if (action === 'remove-sale') assert.equal(p.salePrice, null);
        assert.deepEqual(p.notes, id === a.id ? nextNotes : base.notes);
      }
    }
    const lock = await db.connect();
    try {
      await lock.query('BEGIN'); await lock.query('SELECT id FROM products WHERE id=$1 FOR UPDATE', [a.id]);
      const started = Date.now(); const response = await bulk({ ids: group, action: 'hide' });
      assert.equal(response.status, 409); assert.ok(Date.now() - started < 9000);
    } finally { await lock.query('ROLLBACK'); lock.release(); }
    assert.equal((await one(a.id)).isActive, true); assert.equal((await one(b.id)).isActive, true);
    await assert.rejects(db.query('UPDATE products SET notes=$1 WHERE id=$2', [{ top: [], heart: ['Роза'], base: ['Мускус'] }, a.id]), (error: unknown) => !!error && typeof error === 'object' && 'code' in error && error.code === '23514');
    await assert.rejects(db.query('UPDATE products SET longevity=NULL WHERE id=$1', [a.id]), (error: unknown) => !!error && typeof error === 'object' && 'code' in error && error.code === '23502');
  } finally {
    try { if (ids.length) await db.query('DELETE FROM products WHERE id=ANY($1::int[]) AND brand=$2', [ids, brand]); }
    finally { await db.end(); child.kill(); if (child.exitCode === null) await once(child, 'exit'); }
  }
});
