# Progreso de los hitos

Lo mantiene el agente `combate-dev`: marca cada tarea al completarla. Las reglas y los criterios de cada hito están en `.github/agents/combate-dev.agent.md`.

## Hito 1: Base de datos y reglas de negocio
- [x] Crear `server/db/schema.sql` según la sección 3 de la arquitectura.
- [x] Crear `server/config.js` y `.env.example`.
- [x] Crear `server/db/database.js` con las claves foráneas activadas.
- [x] Crear `server/db/seed.js`.
- [x] Crear los repositorios en `server/repositorios/`.
- [x] Crear los servicios en `server/services/` con las reglas de negocio.
- [x] Tests de las reglas de negocio.

## Hito 2: API REST
- [x] Rutas de personajes, combates, grupos, participantes y estados.
- [x] Códigos de error según las instrucciones de backend.
- [x] Fichero `.http` de ejemplo.
- [x] Tests de integración de los casos principales.

## Hito 3: Interfaz base
- [x] Configuración de Vuetify con tema claro y oscuro e iconos.
- [x] Router y pantalla de inicio con tres accesos.
- [x] Cliente de la API en `client/src/api/`.

## Hito 4: Catálogo de personajes (CRUD)
- [x] Listado, creación, edición y borrado.
- [x] Borrado con confirmación y tratamiento del `409`.
- [x] Tests de componentes clave.

## Hito 5: Combates
- [x] Listado de combates guardados.
- [x] Creación de combate.
- [x] Renombrar y borrar combate, con confirmación.

## Hito 6: Vista del combate
- [x] Botón "+" para añadir personaje o grupo.
- [x] Añadir personaje: comodín directo, duplicables con cantidad.
- [x] Fichas de participantes sueltos y apertura para cambiar estados.
- [x] Fichas de grupos y vista de grupo con scroll.
- [x] Selector de estados, incluido "Herido" con valor y "Espera".
- [x] Tests de la ficha de participante y del selector de estados.

## Hito 7: Acceso y arranque
- [x] `npm run build` y `npm start` sirven la app en `http://localhost:3000`.
- [x] `scripts/lanzar.bat` abre el navegador en esa URL.
- [x] `client/public/manifest.json` e icono para la PWA.
- [x] Comprobar el acceso desde la tablet en la red local.

## Hito 8: Importar y exportar personajes
- [x] Servicio `server/services/importacion.js`.
- [x] Repositorio: `buscarPorNombreYTipo` e inserción múltiple.
- [x] Endpoints de exportación e importación.
- [x] Confirmación con validación y comprobación de duplicados en el servidor.
- [x] Interfaz de exportación e importación, con aviso de nombre ocupado.
- [x] Pruebas del hito.

## Hito 9: Enfrentamientos entre participantes
- [ ] Migración de `participante` y creación de `enfrentamiento`, probada sobre una copia de `combate.sqlite`.
- [ ] Repositorio y servicio de enfrentamientos.
- [ ] Endpoints de añadir, quitar y lista de adversarios en `GET /api/combates/:id`.
- [ ] Pruebas de la sección 4.2 de la arquitectura.
- [ ] Chip "Enzarzado (n)" en la vista del combate y en la de grupo.
- [ ] Lista de adversarios, añadir y quitar en el detalle del participante.
- [ ] Navegación a la ficha de un adversario, con enlace "Volver a [nombre]".
- [ ] Revisión de las pruebas del Hito 6.
- [ ] Comprobación en el navegador, en combate nuevo y en el existente migrado.

## Hito 10: Guardado de estados al pulsar
- [ ] Eliminar los botones "Guardar estados" y "Cancelar" de la ventana de estados; cerrar la ventana no descarta nada.- [x] Sustituir "Cerrar" por un botón "Volver" siempre visible en la ficha: cierra la ficha o, si se llegó desde un adversario, es "Volver a [nombre]".- [ ] Cada toque aplica el cambio en la interfaz al instante.
- [ ] Cola de guardado: una petición cada vez; los toques durante una petición en curso se resumen en el estado más reciente.
- [ ] Si una petición falla: releer el estado del servidor, mostrarlo y mostrar un aviso breve.
- [ ] "Herido" guarda cada valor al pulsarlo.
- [ ] Reescribir las pruebas del Hito 6 que cubrían "Guardar estados".
- [ ] Pruebas de la cola: último estado guardado, recuperación tras fallo y sin peticiones intermedias.
- [ ] Comprobación en el navegador: cambios múltiples persisten tras recargar la página.
