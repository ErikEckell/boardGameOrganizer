# Estado de Meeplario

Se actualiza en cada PR.

## Implementado

### Fase 0: base

- Reglas del proyecto en `CLAUDE.md` y ramas `main` y `develop`.
- Backend con FastAPI, conexión a Neon y revisión de formato, tipos y tests.
- `GET /api/health`: indica si la base de datos responde.
- Frontend con React, MUI y TypeScript estricto, y revisión de formato, tipos y tests.
- Theme rosado pastel, claro y oscuro según el dispositivo, con contraste comprobado por tests.
- Navegación con cinco destinos: barra inferior en móvil y lateral en escritorio.
- Pantalla de página no encontrada.
- Deploy en Vercel, con el frontend y la API en el mismo dominio. `main` se publica en producción y las demás ramas generan previews.
- Encabezado fijo con el título de cada página, dentro de `PageContainer`.
- Lista de juegos (`GET /api/games`) con 8 juegos de prueba escritos a mano, sin datos de BGG.
- Tablas `games` y `game_names`, con migraciones de Alembic. Las columnas que dependen de BGG o de los usuarios llegarán con esas funciones.
- Integración continua con GitHub Actions: formato, lint, tipos, tests y build en cada PR.
- Cuadrícula de 12 columnas con `ResponsiveGrid`, para las listas de tarjetas.
- Aspecto propio en toda la app: títulos con Gabarito, un meeple de color para cada persona y una caja con sus iniciales para cada juego sin portada. Los colores salen del nombre (`theme/pieceColors.ts`), así que no se guardan.
- Inicio con acceso a ¿Qué jugamos hoy?, las últimas partidas, atajos y los números propios.
- Botón para volver en las páginas que no están en la navegación, porque la app instalada no tiene los del navegador.

### Fase 1: usuarios

- API de cuentas en `/api/auth`: registro con nombre de usuario, entrar, salir, ver y editar el perfil, y comprobar si un nombre está libre.
- Contraseñas con Argon2 y sesión de 30 días en una cookie que JavaScript no puede leer.
- Límite de intentos al entrar, al registrarse y al recuperar la contraseña.
- Recuperación de contraseña con un enlace de un solo uso que dura 1 hora y cierra las demás sesiones.
- Correo de bienvenida al crear la cuenta. Si falla, la cuenta se crea igual.
- Una sola función, `send_email`, envía cualquier correo a partir de una plantilla de `app/integrations/email/templates/`. Para uno nuevo se añade el archivo y su nombre en `EmailTemplate`.
- Portada de la app (`WelcomePage`) al abrirla sin sesión y al cerrar sesión, con crear cuenta e iniciar sesión.
- Pantallas para crear la cuenta, iniciar sesión, recuperar la contraseña y editar el perfil, con el nombre de usuario comprobado mientras se escribe.
- Toda la app pide una cuenta, también la API de juegos. Al entrar se vuelve a donde se iba. Solo se ven sin cuenta la portada, el acceso y las invitaciones.
- Pantalla de acceso propia, sin menú: el meeple avanza una casilla por cada campo completado.
- Apariencia automática, clara u oscura, elegida en el perfil y guardada en el dispositivo.
- Los correos se envían con Gmail en producción. En local están desactivados (`EMAIL_DELIVERY`).

### Fase 2: juegos

- Un catálogo compartido: cada juego existe una vez y las listas apuntan a él.
- El mismo nombre con otras mayúsculas, tildes, puntuación o espacios reutiliza el juego. Un nombre parecido ("Asul" y "Azul") pregunta si es el mismo y cómo se escribe. Con distinto número ("Poker" y "Poker 2") son juegos distintos.
- El nombre mal escrito queda guardado sin mostrarse, para encontrar el juego también así.
- Alta manual, edición por quien lo añadió y expansiones ligadas a su juego base.
- Listas personales: Mis juegos, Deseos y Favoritos, con el mismo nombre en toda la app (`gameLists.ts`). Se abren desde Inicio y desde Juegos. Un juego que ya tienes sale de tus deseos.
- Al añadir un juego, cada resultado tiene «Lo tengo» y «Lo quiero». La ficha dice en qué listas está, con un enlace a cada una.
- Los juegos que ya añadieron otras personas se ven en Añadir juego, en páginas de 8, antes de escribir nada.
- Buscador que admite tildes y errores al escribir.
- Comando para unificar dos juegos repetidos sin perder listas, partidas ni reseñas: `python -m app.commands.merge_games REPETIDO CORRECTO`. Muestra qué hará y solo lo hace con `--confirm`.
- Datos de BGG: búsqueda con portadas, descripción, mecánicas, dificultad y nota media. Probado con respuestas reales. Sin `BGG_TOKEN` se apaga solo y los juegos se añaden a mano.
- Añadir un juego busca solo en BGG mientras se escribe, desde 2 letras y tras una pausa de 0,6 segundos. Los resultados salen en páginas de 8, en 2 columnas en el móvil y 4 desde tablet, sin repetir los que ya están en el catálogo. Debajo se ofrece siempre añadirlo a mano, por si no está. Cada persona puede hacer 300 consultas por hora.
- Logo oficial "Powered by BGG", con su versión para el modo oscuro (`PoweredByBgg`), donde aparecen sus datos.
- Un juego añadido a mano se puede completar con BGG desde su ficha, y deshacerlo. Conserva listas, partidas y reseñas.
- Tarea diaria que busca en BGG los juegos añadidos a mano. Completa los que tienen un único resultado idéntico, usa el año si el nombre se repite y pregunta por los dudosos en Inicio. Si no encuentra nada, reintenta a los 7, 30 y 30 días.

### Fase 3: grupos

- Grupos con un administrador. Si sale, el puesto pasa a quien lleva más tiempo, y un grupo vacío desaparece.
- Invitación con un enlace que dura 7 días y se puede anular, para compartir o enviar por correo.
- Lista del grupo: cada juego aparece una vez, con quiénes lo tienen. Igual con los deseos, y avisa si alguien ya tiene el juego.
- ¿Qué jugamos hoy?: juegos que encajan según las personas, el tiempo, el modo y la dificultad, o uno al azar. Fácil es menos de 2 sobre 5 en BGG, media de 2 a 3 y difícil desde 3. Lo que no se sabe nunca descarta un juego.

### Fase 4: partidas

- Registro en tres pasos (juego, personas y resultado), con el día, el modo del juego y uno mismo ya elegidos.
- Tres modos: competitivo, con uno o varios ganadores; cooperativo, donde ganan o pierden todos; y por equipos. Puntajes, expansiones, duración y notas son opcionales.
- Se puede jugar con juegos propios o de los grupos a los que se pertenece.
- Una partida personal la ven quien la registró y quienes jugaron con cuenta. Una de grupo, todos sus miembros. Solo la cambia quien la registró.
- Invitados sin cuenta. El mismo nombre reutiliza a la misma persona.
- Invitación por correo a un invitado, con un enlace de un solo uso que dura 30 días. Al aceptarla, sus partidas pasan a su cuenta. Si el correo falla, se puede reenviar.
- Partidas en su propia lista, en la ficha del juego y en el grupo.

### Fase 5: reseñas, rankings y estadísticas

- Reseñas de los juegos que se tienen, con nota del 1 al 10 y comentario opcional. La reseña se conserva aunque el juego salga de la lista.
- Rankings según las notas propias, las de un grupo o las de todas las personas. En este último, un juego con pocas reseñas pesa menos.
- Estadísticas de siempre o de un año: partidas, tiempo, victorias, rachas, juegos más jugados, compañeros frecuentes y juegos sin estrenar. Las cooperativas se cuentan aparte.
- Resultados propios en la ficha de cada juego y tabla de victorias en cada grupo.
- Logros, definidos en `app/core/achievements.py`. Para añadir uno basta con una línea ahí.
- Nada de esto se guarda, salvo las reseñas: se calcula al consultarlo.

### Fase 6: cierre

- App instalable, con icono propio y a pantalla completa. En el perfil aparece cómo instalarla si el dispositivo lo permite. Necesita conexión.
- Cada página se descarga al abrirla: la primera carga baja de 225 a 154 kB.
- Si una página no se puede cargar, la app lo explica y sigue funcionando.
- Accesibilidad revisada con axe en todas las pantallas, en claro y oscuro. Al cambiar de página se empieza arriba y los lectores de pantalla dicen el título.
- Dos flujos completos con Playwright, en móvil y escritorio: de crear la cuenta a ver las estadísticas, e invitar a alguien a un grupo.

## Pendiente de configurar

| Qué | Estado | Variables |
|---|---|---|
| Neon para desarrollo y tests | Hecho | `DATABASE_URL`, `TEST_DATABASE_URL` |
| Neon para producción | Hecho | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |
| Proyecto en Vercel | Hecho: https://board-game-organizer.vercel.app | |
| Tests con base de datos en GitHub | Pendiente. Hasta entonces se omiten ahí y se ejecutan en local | Secreto `TEST_DATABASE_URL` del repo |
| Token de BGG | Hecho en local y en Vercel producción | `BGG_TOKEN` |
| Tarea diaria de BGG | Hecho en Vercel producción. Trabaja cuando exista el token | `CRON_SECRET` |
| Gmail | Hecho en Vercel producción | `EMAIL_DELIVERY`, `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_SENDER_NAME`, `APP_BASE_URL` |

### Neon

Proyecto `board-game-organizer`, en São Paulo, con tres ramas:

- `main`: producción. No se usa en local.
- `develop`: la app en local y en las previews de Vercel.
- `test`: solo tests, que crean y borran datos.

La rama `main` tiene una contraseña distinta de las otras dos.

### CSV de BGG

`boardgames_ranks.csv` está solo en local: el repo es público y el archivo tiene la licencia de BGG. Contiene 184.428 juegos, de los que 40.632 son expansiones.

- **Trae:** `bgg_id`, nombre principal, año, nota media, posición en el ranking y si es expansión.
- **No trae:** nombres en español, portada, descripción, jugadores, duración, dificultad ni a qué juego base pertenece cada expansión.
- **A tener en cuenta:** 5.504 nombres se repiten, así que el nombre no basta para identificar un juego; hay que mostrar el año. Algunos tienen 255 caracteres, el máximo de `game_names.name`.

Por ahora no se usa. Los datos completos necesitan el token.

### Token de BGG

1. Entrar en `https://boardgamegeek.com/applications` y crear una aplicación **no comercial**.
2. Esperar la aprobación.
3. Pulsar **Tokens** junto a la aplicación y crear uno.
4. Guardarlo como `BGG_TOKEN` en `backend/.env` y en Vercel. Nunca en el repo.
5. Leer los términos vigentes: guardar datos, límites de consultas y logo "Powered by BGG".

### Gmail

1. Crear una cuenta para la app.
2. Activar la verificación en dos pasos.
3. Generar una contraseña de aplicación y guardarla como `SMTP_APP_PASSWORD` en `backend/.env` y en Vercel.
4. Guardar la dirección de esa cuenta como `SMTP_USER`.
5. En Vercel, solo en producción: `EMAIL_DELIVERY=smtp` y `APP_BASE_URL` con la dirección de la app. En local, `EMAIL_DELIVERY=console` muestra los correos en la terminal, sin enviarlos.

## Pendiente de desarrollar

Para más adelante:

- Importar la colección de quien ya la tenga en BGG, a partir de su nombre de usuario.
- Fotos de juegos y de partidas. Las de juegos las verían quien las sube y sus grupos.

## Descartado

- Añadir juegos con el código de barras.
- Docker para la base de datos local: se usan ramas de Neon.

## Problemas conocidos

- BGG busca por fragmentos del nombre. Si se escribe mal ("Asul"), no encuentra nada, y la app pide revisar cómo se escribe.
- La tarea diaria completa unos 4 juegos por ejecución, porque espera 5 segundos entre consultas a BGG. El resto queda para el día siguiente.
- La tarea diaria solo corre en producción, así que falta comprobarla después de publicar.
- ESLint se queda en la versión 9 y TypeScript en la 6.0: `eslint-plugin-jsx-a11y` y `typescript-eslint` aún no admiten las siguientes.
- Vercel Services está en beta. Las rutas internas del frontend funcionan, comprobado en el primer deploy.
