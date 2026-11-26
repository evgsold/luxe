ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_code TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT NOT NULL DEFAULT '';

-- Заполняем код отслеживания для уже существующих заказов
UPDATE public.orders
SET tracking_code = '3DF-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8))
WHERE tracking_code IS NULL OR tracking_code = '';

ALTER TABLE public.orders
  ALTER COLUMN tracking_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_code
  ON public.orders (tracking_code);
