-- Existing catalog contains perfumes only. New types need their own schema and UI.
ALTER TABLE products ADD COLUMN product_type text NOT NULL DEFAULT 'perfume';
ALTER TABLE products ADD CONSTRAINT products_type_supported CHECK (product_type IN ('perfume'));
