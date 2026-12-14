-- Preserve the values previously displayed by the storefront as initial data,
-- explicitly requested by the store owner. Administrators can now correct them.
CREATE FUNCTION valid_product_notes(value jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE tier jsonb; note jsonb;
BEGIN
  IF value IS NULL OR jsonb_typeof(value) <> 'object' THEN RETURN false; END IF;
  IF NOT (value ?& ARRAY['top','heart','base'])
    OR (SELECT count(*) FROM jsonb_object_keys(value)) <> 3 THEN RETURN false; END IF;
  FOREACH tier IN ARRAY ARRAY[value->'top',value->'heart',value->'base'] LOOP
    IF jsonb_typeof(tier) <> 'array' THEN RETURN false; END IF;
    IF jsonb_array_length(tier) NOT BETWEEN 1 AND 20 THEN RETURN false; END IF;
    FOR note IN SELECT jsonb_array_elements(tier) LOOP
      IF jsonb_typeof(note) <> 'string' OR length(btrim(note #>> '{}')) NOT BETWEEN 1 AND 100 THEN RETURN false; END IF;
    END LOOP;
    IF (SELECT count(DISTINCT lower(btrim(item))) FROM jsonb_array_elements_text(tier) AS x(item)) <> jsonb_array_length(tier) THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;

ALTER TABLE products
  ADD COLUMN notes jsonb,
  ADD COLUMN longevity text,
  ADD CONSTRAINT products_fragrance_profile_valid CHECK (
    notes IS NOT NULL AND valid_product_notes(notes) AND longevity IS NOT NULL AND longevity IN ('low','medium','high')
  ) NOT VALID;

UPDATE products SET
  notes = CASE id
    WHEN 1 THEN '{"top":["Груша","Розовый перец"],"heart":["Роза","Ладан","Шафран"],"base":["Амбра","Сандал","Ваниль"]}'::jsonb
    WHEN 2 THEN '{"top":["Бергамот","Кардамон"],"heart":["Ладан","Жасмин"],"base":["Уд","Ветивер","Мускус"]}'::jsonb
    WHEN 3 THEN '{"top":["Альдегиды","Груша"],"heart":["Ирис","Пион"],"base":["Мускус","Кашемировое дерево"]}'::jsonb
    WHEN 4 THEN '{"top":["Бергамот","Мандарин"],"heart":["Роза","Фиалка"],"base":["Мускус","Кашемир","Амбра"]}'::jsonb
    WHEN 5 THEN '{"top":["Грейпфрут","Айва"],"heart":["Жасмин","Гиацинт"],"base":["Белый мускус","Ирис","Ветивер"]}'::jsonb
    ELSE CASE id % 3
      WHEN 0 THEN '{"top":["Бергамот","Лимон"],"heart":["Нероли","Жасмин"],"base":["Мускус","Кедр"]}'::jsonb
      WHEN 1 THEN '{"top":["Розовый перец","Мандарин"],"heart":["Роза","Пачули"],"base":["Ваниль","Амбра"]}'::jsonb
      ELSE '{"top":["Шафран","Кардамон"],"heart":["Уд","Ладан"],"base":["Сандал","Кожа","Амбра"]}'::jsonb
    END END,
  longevity = CASE WHEN id IN (1,2) THEN 'high' WHEN id IN (3,4) THEN 'medium' WHEN id=5 THEN 'low'
    ELSE CASE id % 3 WHEN 0 THEN 'low' WHEN 1 THEN 'medium' ELSE 'high' END END;

ALTER TABLE products ALTER COLUMN notes SET NOT NULL, ALTER COLUMN longevity SET NOT NULL;
ALTER TABLE products VALIDATE CONSTRAINT products_fragrance_profile_valid;

