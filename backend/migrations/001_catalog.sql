CREATE TABLE admins (
 id SERIAL PRIMARY KEY, login VARCHAR(255) UNIQUE NOT NULL, password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE products (
 id SERIAL PRIMARY KEY, name VARCHAR(500) NOT NULL, brand VARCHAR(255) NOT NULL,
 price INTEGER NOT NULL CHECK(price>=0), volume_ml INTEGER NOT NULL CHECK(volume_ml>0),
 gender VARCHAR(6) NOT NULL CHECK(gender IN ('male','female','unisex')),
 rating SMALLINT NOT NULL DEFAULT 0 CHECK(rating BETWEEN 0 AND 5),
 description TEXT NOT NULL DEFAULT '', featured BOOLEAN NOT NULL DEFAULT false,
 is_active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE product_images (
 id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
 storage_path TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX ON products(lower(brand));
CREATE INDEX ON products(gender);
CREATE INDEX ON products(price);
CREATE INDEX ON product_images(product_id,sort_order);
