-- Run once on an existing Supabase database before deploying API authentication.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower_unique
    ON public.users (lower(email));

CREATE TABLE IF NOT EXISTS public.user_credentials (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
