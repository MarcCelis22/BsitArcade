# BSIT Arcade

BSIT Arcade is a campus game library for discovering and managing student-made games. It keeps the existing light arcade-inspired design and uses React, an Express API, and PostgreSQL on Supabase.

## What the app does

- Browse games, search by title or description, filter by category, and view full game details.
- Create, edit, and delete game records.
- Load category and developer names from read-only lookup routes.
- Validate game fields in the browser and again in the API.
- Sort the catalog and export the filtered game list as CSV.
- Show loading, empty, error, and success states.
## Stack and folders

- `client/`: React and Vite application.
- `server/`: Express API and PostgreSQL queries using `pg`.
- `database/`: original schema/seed, Supabase schema and migration, plus sample CSV data.
- Use `client/` for the React app and deployment.
- The React app does not connect to Supabase directly; all database access goes through Express.

## Main table

The CRUD table is `games`. Its existing `game_id` is the primary key used by the API, so rows in `game_versions` and `reviews` keep their existing references. The connected Supabase database generates numeric IDs with a sequence; the API uses the ID returned by the database rather than assuming an ID format.

| Field | Rule |
| --- | --- |
| `title` | Required, maximum 150 characters |
| `developer_id` | Required reference to a Developer in `users` |
| `category_id` | Required reference to `categories` |
| `description` | Required, maximum 1000 characters |
| `platform` | `Windows`, `Android`, `Web`, or `Other` |
| `release_status` | `Planning`, `In development`, `Published`, or `Archived` |

`created_at` and `updated_at` are managed by the database/API. Supporting tables are used as lookups, not edited through the CRUD screens.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/games?q=&category_id=` | List/search/filter games, newest first |
| `GET` | `/api/games/:id` | Read one game |
| `POST` | `/api/games` | Create a game |
| `PUT` | `/api/games/:id` | Update a game |
| `DELETE` | `/api/games/:id` | Delete a game |
| `GET` | `/api/categories` | Category dropdown options |
| `GET` | `/api/developers` | Developer dropdown options |
| `GET` | `/api/health` | API/database health |

All SQL values use PostgreSQL `$1`, `$2`, … parameters. Route IDs are checked before reaching SQL. Errors returned to the browser are short and do not expose database details.

## Run locally

Install Node.js 20.19 or later (or 22.12 or later), then from the repository root:

```sh
npm install
```

Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to the **Session pooler** connection string from Supabase for local development. Copy the full URI from the dashboard rather than building it by hand. Keep secrets private and do not commit `.env`.

Copy `client/.env.example` to `client/.env` and set `VITE_API_URL` to the Express API origin only (for example, `https://your-api.vercel.app`, without `/api`).

Run the API and client in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

During local development, the client requests `/api` through Vite's proxy to the API on port 3000. To use another API URL, copy `client/.env.example` to `client/.env`, set `VITE_API_URL` to the API origin only (for example, `https://api.example.com`), and restart Vite.

Run the API validation tests and build the client with:

```sh
npm test
npm run build
```

## Supabase setup

Back up the database before changing it.

- For a new empty Supabase database, run `database/supabase_schema.sql`, then run `database/seed.sql`.
- If the original six-table schema is missing the CRUD fields, review `database/migrate_games_to_crud.sql` and back up the database before running it. It preserves the existing `game_id` primary key and foreign keys. If the fields already exist, no migration is needed.
- Import sample CSVs only when appropriate: `users.csv` (after the existing seed users), `games.csv`, `game_versions.csv`, `reviews.csv`, then `game_sessions.csv`. `seed.sql` already inserts the categories.
- The sample `games.csv` contains 15 realistic games with text IDs for the fresh schema. The connected Supabase database uses numeric IDs, so do not import that CSV directly into it without adapting the game IDs and related sample files.

The original MySQL course export `database/db_project.sql` was not present when this README was prepared. Add the actual export from your group's Database project; do not treat the converted schema or sample CSVs as that original export.

## Deployment

> **Access note:** Game create, edit, and delete endpoints are currently public. Anyone who can reach the deployed API can change the catalog; CORS is not an access-control mechanism.

1. Push the repository to GitHub. Verify `.env` files are ignored and only `.env.example` files are committed.
2. Deploy `server/` as a Vercel project. Set `DATABASE_URL` to the Supabase **Transaction pooler** connection string and `DATABASE_CA_CERT` to the full server root certificate downloaded from Supabase Database Settings so the API can verify the database's TLS certificate. Set `CLIENT_URL` after deploying the client.
3. Deploy `client/` as a separate Vercel project. Set `VITE_API_URL` to the deployed API origin without `/api` (for example, `https://your-api.vercel.app`).
4. Set the server's `CLIENT_URL` to the deployed client URL and redeploy the API.
5. Test search, detail, add/edit/delete, and invalid forms on the hosted site at desktop and 360px mobile widths.

## Changes from the database project

- Kept the existing `game_id` primary key as the CRUD/API key so dependent tables keep their references; IDs are generated by the database.
- Added `description`, `platform`, `release_status`, and `updated_at` to support the assignment's editable fields and validation requirements.
- Kept the existing platform and release-status values and added an index for newest-first game lists.
- Kept existing users, categories, versions, reviews, and sessions as supporting data.

## Team and submission checklist

- Team members: Marc Lawrence A. Celis, Charles Gerald P. Martillano.
- Hosted client URL: https://bsit-arcade-mhot.vercel.app/
- GitHub repository: https://github.com/MarcCelis22/BsitArcade
- <img width="1887" height="882" alt="Screenshot 2026-12-15 091733" src="https://github.com/user-attachments/assets/101a28da-9ba3-40a1-88b0-d89aecef998f" />
<img width="1836" height="877" alt="Screenshot 2026-12-15 092213" src="https://github.com/user-attachments/assets/d5c1307a-f5eb-4e40-b9a6-673eb7c6987d" />
<img width="962" height="2046" alt="e53f7d1c-0e57-45d8-a205-eeb866fa114a" src="https://github.com/user-attachments/assets/3406c51e-ac39-4894-a7eb-66eb5b5ccdf2" />

- Each member submited an individual 200–300 word reflection as required by the course.
