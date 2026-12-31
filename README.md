# boardGameOrganizer

App web para organizar juegos de mesa: tu lista de juegos, tus partidas, reseñas y grupos con quienes los compartes.

- **Frontend:** React, TypeScript y MUI
- **Backend:** FastAPI y Postgres (Neon)
- **Deploy:** Vercel

## Backend en local

Hace falta [uv](https://docs.astral.sh/uv/) y dos ramas de Neon que no sean producción.

```bash
cd backend
cp .env.example .env   # completar con las conexiones de Neon
uv sync
uv run uvicorn main:app --reload
```

Crear las tablas y añadir los juegos de prueba:

```bash
uv run alembic upgrade head
uv run python -m app.commands.add_sample_games
```

Comprobaciones:

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest
```

## Frontend en local

Hace falta Node 24. Con el backend en marcha:

```bash
cd frontend
npm install
npm run dev
```

Comprobaciones:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
```

Si cambia la API, `npm run generate:api` actualiza sus tipos en `src/api/schema.ts`.

## Estado

El proyecto está en construcción. Lo hecho y lo pendiente está en [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md). Las reglas de trabajo están en [CLAUDE.md](CLAUDE.md).
