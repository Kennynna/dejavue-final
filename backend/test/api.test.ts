import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { Pool } from "pg";
import sharp from "sharp";

test("catalog, authentication, admin CRUD and images against PostgreSQL", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  assert.ok(new URL(process.env.DATABASE_URL!).pathname.endsWith('_test'));
  const child = spawn(process.execPath, ["dist/main.js"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: "4071" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stdout.on("data", (b) => {
    log += b;
  });
  child.stderr.on("data", (b) => {
    log += b;
  });
  const origin = "http://localhost:4071";
  let id: number | undefined;
  let token = "";
  const request = (
    path: string,
    method = "GET",
    body?: unknown,
    auth = false,
  ) =>
    fetch(origin + "/api" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (child.exitCode !== null) throw new Error(log);
      try {
        if ((await request("/products")).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(ready, log);
    const list = await (await request("/products?pageSize=100")).json();
    assert.ok(list.data.length >= 29);
    assert.equal(
      new Set(list.data.map((p: { id: number }) => p.id)).size,
      list.data.length,
    );
    assert.ok(
      list.data.every((p: { gender: string }) =>
        ["male", "female", "unisex"].includes(p.gender),
      ),
    );
    const image = await fetch(origin + list.data[0].images[0]);
    assert.equal(image.status, 200);
    assert.equal((await request("/admin/products")).status, 401);
    assert.equal((await request("/admin/products", "POST", {})).status, 401);
    assert.equal((await request("/products?page=-1")).status, 400);
    assert.equal((await request("/products?featured=bogus")).status, 400);
    assert.equal(
      (
        await request("/auth/login", "POST", {
          login: process.env.ADMIN_LOGIN,
          password: "wrong-password",
        })
      ).status,
      401,
    );
    const login = await request("/auth/login", "POST", {
      login: process.env.ADMIN_LOGIN,
      password: process.env.ADMIN_PASSWORD,
    });
    assert.equal(login.status, 200);
    token = (await login.json()).accessToken;
    assert.equal(
      (await request("/auth/me", "GET", undefined, true)).status,
      200,
    );
    const filtered = await (
      await request(
        "/products?genders=female&brands=chanel&sortBy=price-asc&pageSize=1",
      )
    ).json();
    assert.equal(filtered.meta.pagination.total, 2);
    assert.equal(filtered.data[0].price, 14600);
    const second = await (
      await request(
        "/products?genders=female&brands=chanel&sortBy=price-asc&pageSize=1&page=2",
      )
    ).json();
    assert.equal(second.data[0].price, 18400);
    const bracket = await request("/products?genders[]=female&brands[]=chanel");
    assert.equal(bracket.status, 200);
    assert.equal((await bracket.json()).meta.pagination.total, 2);
    const product = {
      name: "Integration test fragrance",
      brand: "Integration",
      price: 1234,
      volumeMl: 50,
      gender: "unisex",
      notes: { top: ['Бергамот'], heart: ['Роза'], base: ['Мускус'] },
      longevity: 'medium',
    };
    assert.equal(
      (
        await request(
          "/admin/products",
          "POST",
          { ...product, price: -1 },
          true,
        )
      ).status,
      400,
    );
    const created = await request("/admin/products", "POST", product, true);
    assert.equal(created.status, 201);
    id = (await created.json()).id;
    assert.equal(
      (await request(`/admin/products/${id}`, "PATCH", { price: null }, true))
        .status,
      400,
    );
    assert.equal(
      (
        await request(
          `/admin/products/${id}`,
          "PATCH",
          { price: 2345, featured: true },
          true,
        )
      ).status,
      200,
    );
    const bytes = await sharp({
      create: { width: 4, height: 4, channels: 3, background: "#ddccaa" },
    })
      .png()
      .toBuffer();
    const upload = async (count: number) => {
      const body = new FormData();
      for (let i = 0; i < count; i++)
        body.append(
          "images",
          new Blob([new Uint8Array(bytes)], { type: "image/png" }),
          "test.png",
        );
      return fetch(origin + `/api/admin/products/${id}/images`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
    };
    const uploaded = await upload(3);
    assert.equal(uploaded.status, 201);
    const withImages = await uploaded.json();
    assert.equal(withImages.imageDetails.length, 3);
    assert.equal((await upload(1)).status, 400);
    const imageIds = withImages.imageDetails
      .map((i: { id: number }) => i.id)
      .reverse();
    const reordered = await request(
      `/admin/products/${id}/images/reorder`,
      "PATCH",
      { imageIds },
      true,
    );
    assert.equal(reordered.status, 200);
    assert.equal((await reordered.json()).imageDetails[0].id, imageIds[0]);
    assert.equal(
      (
        await request(
          `/admin/products/${id}/images/${imageIds[0]}`,
          "DELETE",
          undefined,
          true,
        )
      ).status,
      200,
    );
    assert.equal(
      (await request(`/admin/products/${id}`, "DELETE", undefined, true))
        .status,
      200,
    );
    assert.equal((await request(`/products/${id}`)).status, 404);
    assert.equal(
      (await request(`/admin/products/${id}`, "GET", undefined, true)).status,
      200,
    );
  } finally {
    if (id) {
      const current = await request(
        `/admin/products/${id}`,
        "GET",
        undefined,
        true,
      )
        .then((r) => r.json())
        .catch(() => null);
      for (const img of current?.imageDetails ?? [])
        await request(
          `/admin/products/${id}/images/${img.id}`,
          "DELETE",
          undefined,
          true,
        );
      const db = new Pool({ connectionString: process.env.DATABASE_URL });
      try {
        await db.query("DELETE FROM products WHERE id=$1", [id]);
      } finally {
        await db.end();
      }
    }
    child.kill();
    if (child.exitCode === null) await once(child, "exit");
  }
});
