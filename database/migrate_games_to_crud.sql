-- Optional migration for the original six-table schema when CRUD fields are missing.
-- The existing game_id primary key and foreign keys are preserved.
BEGIN;

ALTER TABLE public.games
    ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT 'Description not provided.',
    ADD COLUMN IF NOT EXISTS platform VARCHAR(30) NOT NULL DEFAULT 'Windows',
    ADD COLUMN IF NOT EXISTS release_status VARCHAR(30) NOT NULL DEFAULT 'Published',
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
DECLARE
    game_id_type TEXT;
    game_id_has_default BOOLEAN;
BEGIN
    SELECT data_type, (column_default IS NOT NULL OR is_identity = 'YES')
    INTO game_id_type, game_id_has_default
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'games'
      AND column_name = 'game_id';

    IF game_id_type IN ('character varying', 'text') AND NOT game_id_has_default THEN
        ALTER TABLE public.games
            ALTER COLUMN game_id SET DEFAULT gen_random_uuid()::text;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.games'::regclass
          AND conname = 'games_description_check'
    ) THEN
        ALTER TABLE public.games
            ADD CONSTRAINT games_description_check
            CHECK (char_length(description) <= 1000);
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.games'::regclass
          AND conname = 'games_platform_check'
    ) THEN
        ALTER TABLE public.games
            ADD CONSTRAINT games_platform_check
            CHECK (platform IN ('Windows', 'Android', 'Web', 'Other'));
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.games'::regclass
          AND conname = 'games_release_status_check'
    ) THEN
        ALTER TABLE public.games
            ADD CONSTRAINT games_release_status_check
            CHECK (release_status IN ('Planning', 'In development', 'Published', 'Archived'));
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_games_created_at ON public.games(created_at DESC);

COMMIT;
