# Estado del proyecto

Se actualiza en cada PR.

## Implementado

### Fase 0: base (en curso)

- Reglas del proyecto en `CLAUDE.md` y ramas `main` y `develop`.
- Backend con FastAPI, conexión a Neon y revisión de formato, tipos y tests.
- `GET /api/health`: indica si la base de datos responde.
- Frontend con React, MUI y TypeScript estricto, y revisión de formato, tipos y tests.
- Theme rosado pastel, claro y oscuro según el dispositivo, con contraste comprobado por tests.
- Pantallas de inicio (provisional) y de página no encontrada.

## Pendiente de configurar

| Qué | Estado | Variables |
|---|---|---|
| Neon para desarrollo y tests | Hecho | `DATABASE_URL`, `TEST_DATABASE_URL` |
| Neon para producción | Pendiente | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |
| Proyecto en Vercel | Pendiente | |
| Token de BGG | Pendiente | `BGG_API_TOKEN` |
| Gmail | Pendiente | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_SENDER_NAME`, `APP_BASE_URL` |

### Neon

Proyecto `board-game-organizer`, en São Paulo, con tres ramas:

- `main`: producción. No se usa en local.
- `develop`: la app en local y en las previews de Vercel.
- `test`: solo tests, que crean y borran datos.

Antes de publicar hay que cambiar la contraseña de la rama `main`: las ramas `develop` y `test` se crearon a partir de ella y pueden compartirla.

### Token de BGG

1. Entrar en `https://boardgamegeek.com/applications` y crear una aplicación **no comercial**.
2. Esperar la aprobación.
3. Pulsar **Tokens** junto a la aplicación y crear uno.
4. Guardarlo como `BGG_API_TOKEN` en `backend/.env` y en Vercel. Nunca en el repo.
5. Leer los términos vigentes: guardar datos, límites de consultas y logo "Powered by BGG".

### Gmail

1. Crear una cuenta para la app.
2. Activar la verificación en dos pasos.
3. Generar una contraseña de aplicación y guardarla como `SMTP_APP_PASSWORD` en `backend/.env` y en Vercel.

## Pendiente de desarrollar

- **Fase 0:** navegación, integración continua y primer deploy.
- **Fase 1:** registro con nombre de usuario, login, perfil y recuperación de contraseña.
- **Fase 2:** catálogo, BGG, alta manual, duplicados, expansiones, cron de BGG, lista personal, favoritos y lista de deseos.
- **Fase 3:** grupos, invitaciones, lista unida y ¿Qué jugamos hoy?
- **Fase 4:** partidas, invitados e invitación por correo.
- **Fase 5:** reseñas, rankings, estadísticas, logros y resumen anual.
- **Fase 6:** app instalable, accesibilidad, rendimiento y flujos completos con Playwright.

Para más adelante:

- Importar la colección de quien ya la tenga en BGG, a partir de su nombre de usuario.
- Fotos de juegos y de partidas. Las de juegos las verían quien las sube y sus grupos.

## Descartado

- Añadir juegos con el código de barras.
- Docker para la base de datos local: se usan ramas de Neon.

## Problemas conocidos

- ESLint se queda en la versión 9 y TypeScript en la 6.0: `eslint-plugin-jsx-a11y` y `typescript-eslint` aún no admiten las siguientes.
- Falta comprobar que Vercel abra directamente las rutas internas del frontend. Se verá en el primer deploy.
