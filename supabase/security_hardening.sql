-- 1. Убираем публичный листинг файлов из бакета products
-- (Прямые публичные URL картинок товаров продолжат работать, но список файлов никто не выгрузит)
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;

DROP POLICY IF EXISTS "Admins can list product images" ON storage.objects;
CREATE POLICY "Admins can list product images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'products'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 2. Создаём ПРИВАТНЫЙ бакет для вложений к заказам (order-references)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'order-references',
  'order-references',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

DROP POLICY IF EXISTS "Admins can access order references" ON storage.objects;
CREATE POLICY "Admins can access order references"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'order-references'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    bucket_id = 'order-references'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 3. Таблица журнала безопасности (аудит-логи)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'anonymous',
  ip TEXT NOT NULL DEFAULT 'unknown',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
  ON public.audit_logs (created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read audit logs" ON public.audit_logs;
CREATE POLICY "Admins can read audit logs"
  ON public.audit_logs FOR SELECT
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 4. Жёсткое ограничение табличных привилегий (Defense-in-Depth поверх RLS)
REVOKE ALL ON public.orders FROM anon, authenticated;
GRANT ALL ON public.orders TO service_role;

REVOKE ALL ON public.audit_logs FROM anon, authenticated;
GRANT ALL ON public.audit_logs TO service_role;

REVOKE INSERT, UPDATE, DELETE ON public.product_reviews FROM anon, authenticated;
GRANT ALL ON public.product_reviews TO service_role;
