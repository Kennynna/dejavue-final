ALTER TABLE products
 ADD COLUMN sale_price INTEGER DEFAULT NULL,
 ADD COLUMN is_new BOOLEAN NOT NULL DEFAULT false,
 ADD CONSTRAINT products_sale_price_valid CHECK (
   sale_price IS NULL OR (sale_price > 0 AND sale_price < price)
 );

CREATE INDEX products_active_sale ON products(id) WHERE is_active=true AND sale_price IS NOT NULL;
CREATE INDEX products_active_new ON products(id) WHERE is_active=true AND is_new=true;
CREATE INDEX products_effective_price ON products((COALESCE(sale_price, price)), id) WHERE is_active=true;
