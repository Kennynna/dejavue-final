import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  apiRequest,
  imageSrc,
  type ProductsPageResponse,
} from "@/lib/catalogRepository";
import type { IProduct } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AdminProduct = IProduct & {
  isActive: boolean;
  imageDetails: { id: number; url: string }[];
};
const empty = {
  name: "",
  brand: "",
  price: 0,
  volumeMl: 100,
  gender: "unisex",
  rating: 0,
  description: "",
  featured: false,
  isActive: true,
};
export default function AdminPage() {
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [id, setId] = useState<number>();
  const [form, setForm] = useState(empty);
  const client = useQueryClient();
  const { data, error, isPending } = useQuery({
    queryKey: ["admin-products", token, page],
    enabled: !!token,
    retry: false,
    queryFn: () =>
      apiRequest<Omit<ProductsPageResponse, "data"> & { data: AdminProduct[] }>(
        `/admin/products?page=${page}&pageSize=16`,
        { headers: { Authorization: `Bearer ${token}` } },
      ),
  });
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      await client.invalidateQueries();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ошибка запроса");
    } finally {
      setBusy(false);
    }
  }
  function edit(product: AdminProduct) {
    setId(product.id);
    setForm({
      name: product.name,
      brand: product.brand,
      price: product.price,
      volumeMl: Number(product.volume),
      gender: product.gender,
      rating: product.rating,
      description: product.description,
      featured: product.featured,
      isActive: product.isActive,
    });
  }
  const request = (path: string, method: string, body?: unknown) =>
    apiRequest<AdminProduct>(path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  function save(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const product = await request(
        id ? `/admin/products/${id}` : "/admin/products",
        id ? "PATCH" : "POST",
        form,
      );
      setId(product.id);
      setMessage("Товар сохранён");
    });
  }
  if (!token)
    return (
      <section className="mx-auto max-w-md px-4 py-16">
        <h1 className="mb-6 text-2xl">Вход администратора</h1>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            void run(async () => {
              const result = await apiRequest<{ accessToken: string }>(
                "/auth/login",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    login: fields.get("login"),
                    password: fields.get("password"),
                  }),
                },
              );
              setToken(result.accessToken);
            });
          }}
        >
          <label className="block">
            Логин
            <Input name="login" autoComplete="username" required />
          </label>
          <label className="block">
            Пароль
            <Input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <Button disabled={busy}>Войти</Button>
        </form>
        <p role="status" className="mt-4">
          {message}
        </p>
      </section>
    );
  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap justify-between gap-3">
        <h1 className="text-2xl">Управление каталогом</h1>
        <Button
          variant="outline"
          onClick={() => {
            setToken("");
            client.removeQueries({ queryKey: ["admin-products"] });
          }}
        >
          Выйти
        </Button>
      </div>
      <p role="status">{message || error?.message}</p>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <Button
            onClick={() => {
              setId(undefined);
              setForm({ ...empty });
            }}
          >
            Новый товар
          </Button>
          {isPending ? (
            <p>Загрузка…</p>
          ) : (
            data?.data.map((p) => (
              <article key={p.id} className="space-y-2 rounded border p-3">
                <p>
                  {p.brand} — {p.name}, {p.volume} мл —{" "}
                  {p.price.toLocaleString("ru-RU")} ₽ {!p.isActive && "(скрыт)"}
                </p>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => edit(p)}
                >
                  Редактировать
                </Button>
                <div className="flex flex-wrap gap-3">
                  {p.imageDetails.map((img) => (
                    <div key={img.id}>
                      <img
                        src={imageSrc(img.url)}
                        alt={p.name}
                        className="h-20 w-20 object-cover"
                      />
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void run(async () => {
                            await request(
                              `/admin/products/${p.id}/images/${img.id}`,
                              "DELETE",
                            );
                          })
                        }
                      >
                        Удалить фото
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void run(async () => {
                            await request(
                              `/admin/products/${p.id}/images/reorder`,
                              "PATCH",
                              {
                                imageIds: [
                                  img.id,
                                  ...p.imageDetails
                                    .filter((i) => i.id !== img.id)
                                    .map((i) => i.id),
                                ],
                              },
                            );
                          })
                        }
                      >
                        Главное
                      </Button>
                    </div>
                  ))}
                </div>
                <label className="block">
                  Добавить фото (до 3, до 10 МБ)
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    disabled={busy || p.imageDetails.length >= 3}
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      if (!files.length) return;
                      void run(async () => {
                        const body = new FormData();
                        files.forEach((f) => body.append("images", f));
                        await apiRequest(`/admin/products/${p.id}/images`, {
                          method: "POST",
                          headers: { Authorization: `Bearer ${token}` },
                          body,
                        });
                      });
                    }}
                  />
                </label>
              </article>
            ))
          )}
          <div className="flex items-center gap-3">
            <Button
              disabled={page <= 1 || busy}
              onClick={() => setPage((p) => p - 1)}
            >
              Назад
            </Button>
            <span>{page}</span>
            <Button
              disabled={!data || page >= data.meta.pagination.pageCount || busy}
              onClick={() => setPage((p) => p + 1)}
            >
              Далее
            </Button>
          </div>
        </div>
        <form className="space-y-4" onSubmit={save}>
          <h2 className="text-xl">{id ? `Товар №${id}` : "Новый товар"}</h2>
          <label className="block">
            Название
            <Input
              required
              maxLength={500}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block">
            Бренд
            <Input
              required
              maxLength={255}
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
          </label>
          <label className="block">
            Цена, ₽
            <Input
              type="number"
              min={0}
              max={2147483647}
              required
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: Number(e.target.value) })
              }
            />
          </label>
          <label className="block">
            Объём, мл
            <Input
              type="number"
              min={1}
              max={100000}
              required
              value={form.volumeMl}
              onChange={(e) =>
                setForm({ ...form, volumeMl: Number(e.target.value) })
              }
            />
          </label>
          <label className="block">
            Пол
            <select
              className="ml-3 rounded border p-2"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="unisex">Унисекс</option>
              <option value="female">Женский</option>
              <option value="male">Мужской</option>
            </select>
          </label>
          <label className="block">
            Рейтинг
            <Input
              type="number"
              min={0}
              max={5}
              value={form.rating}
              onChange={(e) =>
                setForm({ ...form, rating: Number(e.target.value) })
              }
            />
          </label>
          <label className="block">
            Описание
            <textarea
              className="block min-h-32 w-full rounded border p-2"
              maxLength={20000}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>
          <label className="block">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />{" "}
            Избранная коллекция
          </label>
          <label className="block">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />{" "}
            Показывать на витрине
          </label>
          <Button disabled={busy}>Сохранить</Button>
        </form>
      </div>
    </section>
  );
}
