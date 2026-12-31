# Meeplario

App web para organizar juegos de mesa, pensada primero para el móvil. Se puede instalar en la pantalla de inicio.

**En línea:** https://board-game-organizer.vercel.app

- **Tu colección:** los juegos que tienes, tus favoritos y tu lista de deseos.
- **Tus grupos:** los juegos de todos en una sola lista, sin repetidos.
- **¿Qué jugamos hoy?:** un juego según cuántos son y cuánto tiempo tienen.
- **Tus partidas:** competitivas, cooperativas o por equipos, también con personas sin cuenta.
- **Reseñas, rankings, estadísticas y logros.**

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

## Flujos completos en el navegador

Recorren la app en móvil y en escritorio, y revisan su accesibilidad. Usan un esquema vacío de la base de tests, así que hay que cerrar antes el backend local (puerto 8000).

```bash
cd e2e
npm install
npm test
```

En Windows usan Edge. En otros sistemas hace falta `npx playwright install chromium`.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `backend/app` | API: `routers` → `services` → `crud` → `models` |
| `backend/migrations` | Cambios de la base de datos |
| `frontend/src/components` | Componentes generales |
| `frontend/src/features` | Lo propio de cada función: juegos, grupos, partidas… |
| `frontend/src/pages` | Una por pantalla |
| `e2e` | Flujos completos en el navegador |

## Publicar

1. PR de la rama a `develop`, con las comprobaciones en verde. Vercel genera una preview.
2. Migraciones pendientes en la base de datos de producción.
3. PR de `develop` a `main`, que publica la app.

## Estado

El proyecto está en construcción. Lo hecho y lo pendiente está en [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md). Las reglas de trabajo están en [CLAUDE.md](CLAUDE.md).
