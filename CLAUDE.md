# Reglas del proyecto

**Meeplario:** app web mobile first para organizar juegos de mesa. React + MUI en `frontend/`, FastAPI en `backend/`, Postgres en Neon y un único deploy en Vercel.

Este archivo se actualiza cada vez que se acuerda una regla nueva.

## Ramas

- `main` es solo para deploy: lo que entra ahí se publica en producción. No se desarrolla ni se hace push directo en ella.
- `develop` reúne lo terminado.
- Cada implementación sale de `develop` en su propia rama: `feature/game-catalog`, `fix/duplicate-names`, `chore/eslint-setup`.
- Recorrido: rama → PR a `develop` → PR de `develop` a `main` cuando se quiera publicar.
- Los merges los hace el asistente, solo con todas las comprobaciones en verde. Antes de publicar en `main` se ejecutan las migraciones pendientes en producción.

## Commits y PR

- Un commit por cada implementación pequeña y completa, con sus tests incluidos. Se sube al terminarla.
- Nada de cambios grandes: si una tarea toca varias cosas, se divide en varios commits y, si hace falta, en varios PR.
- Mensajes en inglés con formato convencional: `feat: add game name normalization`.
- Sin coautoría ni mención de asistentes de IA en commits, PR, ramas, comentarios o código. No se añade `Co-Authored-By` ni "Generated with". El único autor es Erik.
- No se hace commit si fallan los tests, el lint o los tipos. No se saltan los hooks.

## Tests

Ninguna implementación está terminada sin tests del caso normal **y** de sus casos borde.

Antes de programar se listan los casos borde, y esa lista va en el PR. Como mínimo se revisa:

- vacío o nulo
- límites: mínimo, máximo y uno más allá
- duplicados
- tildes, mayúsculas y espacios
- sin sesión, sin permiso y no existe
- acción repetida o simultánea
- fallo de un servicio externo (BGG, Gmail)

Además:

- Todo error corregido lleva un test que lo reproduce.
- No se borra ni se debilita un test para que pase.
- Los tests de integración del backend usan Postgres real, en la rama `test` de Neon. Nunca la rama de producción ni la de desarrollo.

## Código

- Código en inglés, interfaz en español.
- Nombres completos y descriptivos: `findGameByNormalizedName`, no `findG`.
- Sin valores mágicos: enums y constantes con nombre (`MAXIMUM_REVIEW_RATING`, `MatchMode.COOPERATIVE`).
- Una partida es `Match`, para no confundirla con la sesión de login ni con la de base de datos.

### Backend

- Flujo `router → service → crud → model`, sin saltarse capas.
- `routers/` no tiene lógica, `services/` tiene las reglas de negocio y `crud/` solo consultas.
- Base de datos en 3FN como mínimo. Lo que se puede calcular no se guarda.
- El correo de un usuario solo se devuelve a su dueño.

### Frontend

- Mobile first e intuitivo: una acción principal por pantalla y textos sin tecnicismos.
- Se diseña primero para móvil y se adapta hasta escritorio. Cada vista se revisa a 320, 390, 768, 1280 y 1920 px, sin desplazamiento horizontal.
- Cuadrícula de 12 columnas con `Grid` de MUI. Los elementos ocupan 1, 2, 3, 4, 6 o 12 columnas, y las listas de tarjetas usan `ResponsiveGrid`.
- Antes de crear un componente se revisa `src/components/`. Si hay uno parecido, se amplía con props.
- Los componentes son generales y responsive, no específicos de una vista.
- React Strict Mode siempre activo, en la app y en los tests. No se desactiva para ocultar un aviso.
- Los iconos y componentes de MUI se importan uno por uno: `@mui/icons-material/Add`, no desde `@mui/icons-material`. ESLint lo comprueba.
- Sin cuenta no se ve la app: `/` muestra la portada (`WelcomePage`), con crear cuenta e iniciar sesión. Iniciar sesión, crear la cuenta, recuperarla y las invitaciones tienen su propia pantalla, sin menú, con `AccessContainer`.
- En la app, el título de cada página va en el encabezado, con la prop `title` de `PageContainer`. No se escriben títulos sueltos en el contenido.
- Colores solo desde el theme. No se escriben colores fuera de `src/theme/`.
- Cada persona se muestra con un meeple (`MeepleRow`) y cada juego con `CoverImage`. Su color sale de `getPieceColor`, para que sea siempre el mismo.

## Trabajo

- Si algo no está claro, se pregunta antes de adivinar.
- `docs/PROJECT_STATUS.md` se actualiza en cada PR.
- Claves y contraseñas nunca van al repo. `.env.example` documenta las variables.
