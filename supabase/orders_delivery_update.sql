ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_delivery_method_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_delivery_method_check
  CHECK (delivery_method IN ('pickup', 'courier_minsk', 'post_belarus', 'cdek_russia'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_subtype TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delivery_cost NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS delivery_currency TEXT NOT NULL DEFAULT 'BYN';
