ALTER TABLE public.analyses
  ADD COLUMN IF NOT EXISTS calibrated_confidence numeric,
  ADD COLUMN IF NOT EXISTS features jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS suspicious_region jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS gradcam_url text;
