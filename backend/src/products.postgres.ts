import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { Database } from "./database";
import { ProductsRepository } from "./products.repository";
import { ProductResponseDto } from "./products.response";
import { getSaleValidationError, getPercentageSalePrice } from './domain/product-pricing';
import { getProductProfileValidationError } from './domain/product-profile';
import type { BulkProductResult, BulkProductUpdate } from './domain/product-bulk';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductsDto,
  BulkProductsDto,
} from "./products.dto";

const saleCondition = '(p.sale_price IS NOT NULL AND p.sale_price>0 AND p.sale_price<p.price)';
// The DB CHECK guarantees every non-null sale_price is valid; this also uses the price index.
const effectivePrice = 'COALESCE(p.sale_price,p.price)';
const selection = `SELECT p.id,p.product_type AS "productType",p.name,p.brand,p.price,p.sale_price AS "salePrice",p.is_new AS "isNew",p.notes,p.longevity,p.gender,p.volume_ml::text AS volume,p.rating,p.description,p.featured,
 p.is_active AS "isActive",COALESCE((SELECT json_agg(i.storage_path ORDER BY i.sort_order,i.id) FROM product_images i WHERE i.product_id=p.id),'[]') AS images,
 COALESCE((SELECT json_agg(json_build_object('id',i.id,'url',i.storage_path) ORDER BY i.sort_order,i.id) FROM product_images i WHERE i.product_id=p.id),'[]') AS "imageDetails" FROM products p`;
const fields: Record<string, string> = {
  name: "name",
  brand: "brand",
  price: "price",
  salePrice: "sale_price",
  isNew: "is_new",
  productType: 'product_type',
  notes: 'notes',
  longevity: 'longevity',
  volumeMl: "volume_ml",
  gender: "gender",
  rating: "rating",
  description: "description",
  featured: "featured",
  isActive: "is_active",
};

@Injectable()
export class PostgresProductsRepository extends ProductsRepository {
  constructor(private readonly db: Database) { super(); }

  async list(q: QueryProductsDto, admin = false, random = false) {
    const args: unknown[] = [];
    const where = [admin ? "TRUE" : "p.is_active=true"];
    const add = (sql: string, value: unknown) => {
      args.push(value);
      where.push(sql.replace("?", "$" + args.length));
    };
    if (q.genders?.length) add("p.gender=ANY(?::text[])", q.genders);
    if (q.brands?.length)
      add(
        "lower(p.brand)=ANY(?::text[])",
        q.brands.map((b) => b.toLowerCase()),
      );
    if (q.featured !== undefined) add("p.featured=?", q.featured);
    if (q.sale !== undefined) where.push(q.sale ? saleCondition : `NOT ${saleCondition}`);
    if (q.new !== undefined) add('p.is_new=?', q.new);
    if (q.search) add("strpos(lower(p.name || ' ' || p.brand),lower(?))>0", q.search);
    if (q.volume && q.volume !== "all")
      add(
        q.volume === "100+" ? "p.volume_ml>=?" : "p.volume_ml<=?",
        q.volume === "100+" ? 100 : Number(q.volume),
      );
    const order: Record<string, string> = {
      default: "p.id",
      "price-asc": `${effectivePrice} ASC,p.id`,
      "price-desc": `${effectivePrice} DESC,p.id`,
      rating: "p.rating DESC,p.id",
      name: "p.name,p.id",
    };
    const clause = " WHERE " + where.join(" AND ");
    const c = await this.db.connect();
    try {
      await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const {
        rows: [{ total }],
      } = await c.query(
        "SELECT count(*)::int AS total FROM products p" + clause,
        args,
      );
      const { rows } = await c.query(
        selection +
          clause +
          " ORDER BY " +
          (random ? 'random()' : order[q.sortBy ?? "default"]) +
          ` LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
        [...args, q.pageSize, (q.page - 1) * q.pageSize],
      );
      await c.query("COMMIT");
      return {
        data: rows as ProductResponseDto[],
        meta: {
          pagination: {
            page: q.page,
            pageSize: q.pageSize,
            pageCount: Math.ceil(total / q.pageSize),
            total,
          },
        },
      };
    } catch (e) {
      await c.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }
  async one(id: number, admin = false) {
    const {
      rows: [p],
    } = await this.db.query(
      selection + " WHERE p.id=$1" + (admin ? "" : " AND p.is_active=true"),
      [id],
    );
    if (!p) throw new NotFoundException("Товар не найден");
    return p as ProductResponseDto;
  }
  async brands() {
    const { rows } = await this.db.query(
      "SELECT DISTINCT lower(brand) AS brand FROM products WHERE is_active=true ORDER BY brand",
    );
    return { data: rows.map((r) => r.brand) };
  }
  async create(dto: CreateProductDto) {
    const profileError = getProductProfileValidationError(dto);
    if (profileError) throw new BadRequestException(profileError);
    const error = getSaleValidationError(dto);
    if (error) throw new BadRequestException(error);
    const entries = Object.entries(dto).filter(([key, value]) => Object.hasOwn(fields, key) && value !== undefined);
    const {
      rows: [p],
    } = await this.db.query(
      `INSERT INTO products(${entries.map(([k]) => fields[k]).join(",")}) VALUES(${entries.map((_, i) => "$" + (i + 1)).join(",")}) RETURNING id`,
      entries.map(([, v]) => v),
    );
    return this.one(p.id, true);
  }
  async update(id: number, dto: UpdateProductDto) {
    const entries = Object.entries(dto).filter(([key, value]) => Object.hasOwn(fields, key) && value !== undefined);
    if (!entries.length)
      throw new BadRequestException("Нет полей для обновления");
    // Validate the merged prices while holding the same row lock as the update.
    // A price-only PATCH must also validate the sale already stored in the DB.
    const c = await this.db.connect();
    try {
      await c.query('BEGIN');
      const { rows: [current] } = await c.query(
        'SELECT price,sale_price AS "salePrice",notes,longevity FROM products WHERE id=$1 FOR UPDATE', [id],
      );
      if (!current) throw new NotFoundException('Товар не найден');
      const profileError = getProductProfileValidationError({
        notes: dto.notes === undefined ? current.notes : dto.notes,
        longevity: dto.longevity === undefined ? current.longevity : dto.longevity,
      });
      if (profileError) throw new BadRequestException(profileError);
      const error = getSaleValidationError({
        price: dto.price ?? current.price,
        salePrice: dto.salePrice === undefined ? current.salePrice : dto.salePrice,
      });
      if (error) throw new BadRequestException(error);
      await c.query(
        `UPDATE products SET ${entries.map(([k], i) => fields[k] + "=$" + (i + 1)).join(",")},updated_at=now() WHERE id=$${entries.length + 1}`,
        [...entries.map(([, v]) => v), id],
      );
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally { c.release(); }
    return this.one(id, true);
  }
  async bulk(dto: BulkProductsDto): Promise<BulkProductResult> {
    const c = await this.db.connect();
    try {
      await c.query('BEGIN');
      // Deterministic lock order prevents two overlapping batches from deadlocking.
      // Bound the wait instead of leaving an administrator with an endless spinner.
      await c.query("SET LOCAL lock_timeout='5s'");
      const { rows } = await c.query<{ id: number; price: number }>(
        'SELECT id,price FROM products WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE', [dto.ids],
      );
      if (rows.length !== dto.ids.length) throw new NotFoundException('Часть выбранных товаров не найдена. Обновите каталог и повторите выбор.');
      let products: BulkProductUpdate[];
      if (dto.action === 'discount') {
        const prices = rows.map(row => getPercentageSalePrice(row.price, dto.percent!));
        const invalid = rows.filter((_row, index) => prices[index] === null);
        if (invalid.length) throw new BadRequestException(`Нельзя установить положительную акционную цену для товаров №${invalid.slice(0, 10).map(row => row.id).join(', ')}. Операция отменена целиком.`);
        products = (await c.query<BulkProductUpdate>(`UPDATE products p SET sale_price=v.price,updated_at=now()
          FROM unnest($1::int[],$2::int[]) AS v(id,price) WHERE p.id=v.id
          RETURNING p.id,p.sale_price AS "salePrice",p.is_active AS "isActive",p.featured`, [rows.map(row => row.id), prices])).rows;
      } else {
        const assignments = { hide: 'is_active=false', publish: 'is_active=true', 'remove-sale': 'sale_price=NULL', unfeature: 'featured=false' } as const;
        products = (await c.query<BulkProductUpdate>(`UPDATE products SET ${assignments[dto.action]},updated_at=now() WHERE id=ANY($1::int[])
          RETURNING id,sale_price AS "salePrice",is_active AS "isActive",featured`, [dto.ids])).rows;
      }
      await c.query('COMMIT');
      return { ids: rows.map(row => row.id), updatedCount: products.length, action: dto.action, products };
    } catch (error) {
      await c.query('ROLLBACK').catch(() => undefined);
      const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
      if (code === '55P03' || code === '57014' || code === '40P01') throw new ConflictException('Товары сейчас изменяются другим запросом. Изменения не применены. Повторите операцию.');
      throw error;
    } finally { c.release(); }
  }

  async addImages(id: number, prepare: (existingCount: number) => Promise<string[]>) {
    const c = await this.db.connect();
    let saved: string[] = [];
    try {
      await c.query("BEGIN");
      if (
        !(await c.query("SELECT id FROM products WHERE id=$1 FOR UPDATE", [id]))
          .rowCount
      )
        throw new NotFoundException("Товар не найден");
      const {
        rows: [{ count, max }],
      } = await c.query(
        "SELECT count(*)::int AS count,COALESCE(max(sort_order),-1)::int AS max FROM product_images WHERE product_id=$1",
        [id],
      );
      saved = await prepare(count);
      for (const [i, url] of saved.entries())
        await c.query(
          "INSERT INTO product_images(product_id,storage_path,sort_order) VALUES($1,$2,$3)",
          [id, url, max + i + 1],
        );
      await c.query("UPDATE products SET updated_at=now() WHERE id=$1", [id]);
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }
  async deleteImage(id: number, imageId: number) {
    // Imported files can be shared between products; leave shared files intact.
    const c = await this.db.connect();
    let url: string | undefined;
    let shared = true;
    try {
      await c.query("BEGIN");
      await c.query("SELECT id FROM products WHERE id=$1 FOR UPDATE", [id]);
      const {
        rows: [image],
      } = await c.query(
        "DELETE FROM product_images WHERE id=$1 AND product_id=$2 RETURNING storage_path",
        [imageId, id],
      );
      if (!image) throw new NotFoundException("Фото не найдено");
      url = image.storage_path;
      shared = !!(
        await c.query(
          "SELECT 1 FROM product_images WHERE storage_path=$1 LIMIT 1",
          [url],
        )
      ).rowCount;
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return { url: url!, shared };
  }
  async reorder(id: number, imageIds: number[]) {
    const c = await this.db.connect();
    try {
      await c.query("BEGIN");
      if (
        !(await c.query("SELECT id FROM products WHERE id=$1 FOR UPDATE", [id]))
          .rowCount
      )
        throw new NotFoundException("Товар не найден");
      const { rows } = await c.query(
        "SELECT id FROM product_images WHERE product_id=$1",
        [id],
      );
      if (
        rows.length !== imageIds.length ||
        rows.some((r) => !imageIds.includes(r.id))
      )
        throw new BadRequestException("Укажите все фотографии товара");
      for (const [i, imageId] of imageIds.entries())
        await c.query(
          "UPDATE product_images SET sort_order=$1 WHERE id=$2 AND product_id=$3",
          [i, imageId, id],
        );
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return this.one(id, true);
  }
}
