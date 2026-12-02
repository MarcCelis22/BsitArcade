-- Fresh PostgreSQL schema for the BSIT Arcade API.
-- The original public.users and public.categories remain read-only lookup tables.

CREATE TABLE users (
    user_id VARCHAR(36) PRIMARY KEY,
    user_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Student', 'Developer', 'Faculty')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_credentials (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_users_email_lower_unique ON users (lower(email));

CREATE TABLE categories (
    category_id VARCHAR(36) PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE games (
    game_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    developer_id VARCHAR(36) NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    category_id VARCHAR(36) NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL CHECK (char_length(description) <= 1000),
    platform VARCHAR(30) NOT NULL CHECK (platform IN ('Windows', 'Android', 'Web', 'Other')),
    release_status VARCHAR(30) NOT NULL CHECK (release_status IN ('Planning', 'In development', 'Published', 'Archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE game_versions (
    version_id VARCHAR(36) PRIMARY KEY,
    game_id VARCHAR(36) NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL,
    download_url VARCHAR(500) NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_game_version UNIQUE (game_id, version_number)
);

CREATE TABLE reviews (
    review_id VARCHAR(36) PRIMARY KEY,
    game_id VARCHAR(36) NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    rating NUMERIC(3,2) NOT NULL CHECK (rating >= 1.00 AND rating <= 5.00),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_game_review UNIQUE (user_id, game_id)
);

CREATE TABLE game_sessions (
    session_id VARCHAR(36) PRIMARY KEY,
    version_id VARCHAR(36) NOT NULL REFERENCES game_versions(version_id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    score INT NOT NULL DEFAULT 0 CHECK (score >= 0),
    play_time_minutes NUMERIC(6,2) NOT NULL CHECK (play_time_minutes >= 0.00),
    played_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_game_versions_game_id ON game_versions(game_id);
CREATE INDEX idx_game_sessions_version_user ON game_sessions(version_id, user_id);
CREATE INDEX idx_games_created_at ON games(created_at DESC);
