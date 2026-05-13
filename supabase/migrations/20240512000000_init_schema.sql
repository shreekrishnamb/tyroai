-- Initialize Thyroid Guardian AI Schema

-- 1. Create analyses table for diagnostic results
CREATE TABLE IF NOT EXISTS public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  tumor_detected BOOLEAN NOT NULL,
  tumor_size DECIMAL(4,2),
  stage INTEGER CHECK (stage BETWEEN 1 AND 4),
  confidence DECIMAL(5,2),
  cancer_type TEXT,
  tumor_location TEXT,
  tumor_shape TEXT,
  ai_assessment TEXT,
  ai_recommendations TEXT[] DEFAULT '{}',
  ai_urgency TEXT,
  ai_timeline TEXT,
  ai_additional_tests TEXT[] DEFAULT '{}',
  classification TEXT,
  risk TEXT,
  features JSONB DEFAULT '{}',
  suspicious_region JSONB DEFAULT '{}',
  gradcam_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create user_roles table for permissions
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user',
  UNIQUE(user_id, role)
);

-- 3. Enable Row Level Security
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4. Set up access policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view their own analyses') THEN
        CREATE POLICY "Users can view their own analyses" ON public.analyses FOR SELECT USING (auth.uid() = user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert their own analyses') THEN
        CREATE POLICY "Users can insert their own analyses" ON public.analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view their own roles') THEN
        CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
    END IF;
END $$;
