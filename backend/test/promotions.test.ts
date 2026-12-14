import 'dotenv/config';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Pool } from 'pg';

test('promotions/new arrivals: validation, persistence, full-catalog filtering, random sample and effective-price sorting', {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  assert.ok(new URL(process.env.DATABASE_URL!).pathname.endsWith('_test'));
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(), env: { ...process.env, PORT: '4072' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', data => { log += data; });
  child.stderr.on('data', data => { log += data; });
  const origin = 'http://127.0.0.1:4072/api';
  const ids: number[] = [];
  let token = '';
  const brand = `Promotion tests ${process.pid}`;
  const base = { name: 'Promotion fixture', brand, price: 10000, volumeMl: 50, gender: 'unisex', notes: { top: ['Бергамот'], heart: ['Роза'], base: ['Мускус'] }, longevity: 'medium' };
  const request = (path: string, method = 'GET', body?: unknown) => fetch(origin + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const list = async (filters: string) => {
    const response = await request('/products?brands=' + encodeURIComponent(brand) + '&' + filters);
    assert.equal(response.status, 200);
    return response.json();
  };
  const create = async (data: unknown) => {
    const response = await request('/admin/products', 'POST', data);
    assert.equal(response.status, 201);
    const product = await response.json(); ids.push(product.id); return product;
  };
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      assert.equal(child.exitCode, null, log);
      try { if ((await request('/health')).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, log);
    const login = await request('/auth/login', 'POST', { login: process.env.ADMIN_LOGIN, password: process.env.ADMIN_PASSWORD });
    assert.equal(login.status, 200);
    token = (await login.json()).accessToken;
    const ordinary = await create(base);
    assert.equal(ordinary.salePrice, null);
    assert.equal(ordinary.isNew, false);
    for (const salePrice of [0, -1, 10000, 10001, 8500.5, '8500']) {
      assert.equal((await request('/admin/products', 'POST', { ...base, salePrice })).status, 400);
    }
    assert.equal((await request('/admin/products', 'POST', { ...base, isNew: null })).status, 400);
    assert.equal((await request('/products?sale=bad')).status, 400);
    assert.equal((await request('/products?new=bad')).status, 400);
    const fixtures = [];
    for (const [i, salePrice] of [9000, 8900, 8000, 7900, 9999, 8500, 7000, 6000, null].entries()) {
      fixtures.push(await create({ ...base, name: `Promotion fixture ${i}`, salePrice, isNew: i % 2 === 0, isActive: i !== 7, gender: i % 2 === 0 ? 'female' : 'unisex', volumeMl: i < 5 ? 50 : 100 }));
    }
    const sales = await list('sale=true&pageSize=100');
    assert.equal(sales.meta.pagination.total, 7);
    assert.ok(sales.data.every((p: { salePrice: number; price: number }) => p.salePrice > 0 && p.salePrice < p.price));
    assert.equal((await list('new=true&pageSize=100')).meta.pagination.total, 5);
    const both = await list('sale=true&new=true&pageSize=1');
    assert.equal(both.meta.pagination.total, 4);
    assert.equal(both.meta.pagination.pageCount, 4);
    const next = await list('sale=true&new=true&pageSize=1&page=2');
    assert.notEqual(both.data[0].id, next.data[0].id);
    assert.equal((await list('sale=true&new=true&genders=female&volume=50')).meta.pagination.total, 3);
    assert.equal((await list('sale=true&new=true&genders=female&volume=50&search=fixture%202')).data[0].id, fixtures[2].id);
    const ascending = (await list('sortBy=price-asc&pageSize=100')).data;
    const values = ascending.map((p: { price: number; salePrice: number | null }) => p.salePrice ?? p.price);
    assert.deepEqual(values, [...values].sort((a, b) => a - b));
    const descending = (await list('sortBy=price-desc&pageSize=100')).data;
    assert.equal(descending[0].price, 10000);
    assert.equal(descending[0].salePrice, null);
    const sample = await (await request('/products/sale')).json();
    assert.equal(sample.data.length, 6);
    assert.equal(new Set(sample.data.map((p: { id: number }) => p.id)).size, 6);
    assert.ok(sample.data.every((p: { id: number }) => fixtures.filter(p => p.isActive && p.salePrice !== null).some(f => f.id === p.id)));
    const id = fixtures[0].id;
    assert.equal((await request(`/admin/products/${id}`, 'PATCH', { salePrice: 8500, isNew: false })).status, 200);
    assert.equal((await request(`/admin/products/${id}`, 'PATCH', { price: 8000 })).status, 400);
    assert.equal((await request(`/products/${id}`)).status, 200);
    const persisted = await (await request(`/products/${id}`)).json();
    assert.equal(persisted.price, 10000);
    assert.equal(persisted.salePrice, 8500);
    assert.equal(persisted.isNew, false);
    assert.equal((await request(`/admin/products/${id}`, 'PATCH', { price: 8000, salePrice: 7900 })).status, 200);
    assert.equal((await request(`/admin/products/${id}`, 'PATCH', { salePrice: null })).status, 200);
    assert.ok(!(await list('sale=true&pageSize=100')).data.some((p: { id: number }) => p.id === id));
    assert.ok(!(await list('new=true&pageSize=100')).data.some((p: { id: number }) => p.id === id));
    // Removing all eligible discounts hides the selection; one discount returns one item.
    for (const product of fixtures) await request(`/admin/products/${product.id}`, 'PATCH', { salePrice: null });
    assert.equal((await (await request('/products/sale')).json()).data.length, 0);
    await request(`/admin/products/${id}`, 'PATCH', { salePrice: 7000, isNew: true });
    assert.deepEqual((await (await request('/products/sale')).json()).data.map((p: { id: number }) => p.id), [id]);
  } finally {
    // This suite is guarded above and runs only on the dedicated disposable test DB.
    const db = new Pool({ connectionString: process.env.DATABASE_URL });
    try { if (ids.length) await db.query('DELETE FROM products WHERE id=ANY($1::int[]) AND brand=$2', [ids, brand]); }
    finally { await db.end(); child.kill(); if (child.exitCode === null) await once(child, 'exit'); }
  }
});
