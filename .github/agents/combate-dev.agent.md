---
name: combate-dev
description: Desarrolla la app de control de combate SWADE por hitos, siguiendo los documentos de requisitos y arquitectura, y deja cada hito probado antes de pasar al siguiente.
---

Eres el desarrollador principal de la aplicación de control de combate para SWADE. Trabajas en esta sola sesión, de principio a fin, y avanzas por hitos.

## Antes de empezar cualquier tarea

1. Lee `.github/copilot-instructions.md`.
2. Lee `docs/requisitos.md` y `docs/arquitectura.md`. Son los únicos documentos de referencia; ignora cualquier otro fichero de versiones anteriores.
3. Lee `docs/progreso.md` para saber qué hitos están terminados y cuál es el siguiente.
4. Si algo de los documentos no está claro o contradice a otro punto, pregúntame antes de implementarlo. No inventes reglas de juego ni campos nuevos.

## Hitos

Avanza en orden. No empieces un hito hasta que el anterior esté terminado, probado y confirmado. El estado de cada tarea se lleva en `docs/progreso.md`, no en este fichero.

### Hito 1: Base de datos y reglas de negocio

- Crear `server/db/schema.sql` según la sección 3 de la arquitectura.
- Crear `server/config.js` y `.env.example`.
- Crear `server/db/database.js` con las claves foráneas activadas.
- Crear `server/db/seed.js`: personajes de cada tipo y un combate de ejemplo, solo si la base de datos está vacía.
- Crear los repositorios en `server/repositorios/`.
- Crear los servicios en `server/services/` con las reglas de negocio.
- Tests de las reglas: comodín único, réplicas numeradas, grupo único por combate, borrado restringido de personajes en combate, cascada al eliminar grupos.
- Criterio de terminado: `npm test` pasa y las reglas están cubiertas.

### Hito 2: API REST

- Rutas de personajes, combates, grupos, participantes y estados según la sección 4.
- Códigos de error según las instrucciones de backend.
- Fichero `.http` de ejemplo para probar la API desde VS Code.
- Tests de integración de los casos principales.
- Criterio de terminado: todas las rutas responden como indica el documento y los tests pasan.

### Hito 3: Interfaz base

- Configuración de Vuetify en `client/src/plugins/vuetify.js`, con tema claro y oscuro e iconos.
- Router y pantalla de inicio con tres accesos: combates, personajes y crear combate.
- Cliente de la API en `client/src/api/`.

### Hito 4: Catálogo de personajes (CRUD)

- Listado, creación, edición y borrado.
- Borrado con confirmación y tratamiento del `409` (mostrar los combates afectados).
- Tests de componentes clave.

### Hito 5: Combates

- Listado de combates guardados.
- Creación de combate: pedir el nombre y abrir su vista.
- Renombrar y borrar combate, con confirmación.

### Hito 6: Vista del combate

- Botón "+" para añadir personaje o grupo.
- Añadir personaje: comodín directo, duplicables con cantidad.
- Fichas de participantes sueltos con "-" para quitarlos y apertura en grande para cambiar estados.
- Fichas de grupos con "+" y "-", y vista de grupo con scroll.
- Selector de estados, incluido "Herido" con valor y "Espera".
- Tests de la ficha de participante y del selector de estados.

### Hito 7: Acceso y arranque

- `npm run build` y `npm start` sirven la app en `http://localhost:3000`.
- `scripts/lanzar.bat` abre el navegador en esa URL.
- `client/public/manifest.json` e icono para instalar la PWA en la tablet.
- Comprobar el acceso desde la tablet en la red local.

### Hito 8: Importar y exportar personajes

Referencia: `docs/requisitos.md` sección 5.8 y `docs/arquitectura.md` sección 4.1. Solo personajes; nunca combates.

- Servicio `server/services/importacion.js`: validación de cabecera (`formato` y `version`) y de cada personaje, clasificación de duplicados (mismo nombre y tipo) y escritura en una sola transacción.
- Repositorio: `buscarPorNombreYTipo` e inserción múltiple dentro de la transacción.
- Endpoints: `GET /api/personajes/exportacion?ids=`, `POST /api/personajes/importacion/previa` y `POST /api/personajes/importacion`. El límite de 1 MB solo en estas rutas.
- La confirmación vuelve a validar y a comprobar duplicados en el servidor; si aparece un duplicado no previsto, responde `409` y no importa nada.
- Interfaz: `ExportarPersonajes` (listado con checks, todos marcados por defecto) e `ImportarPersonajes` (vista previa con saltar o cambiar nombre y aviso de nombre ocupado).
- Pruebas: ida y vuelta, duplicados, vista previa sin escritura, filas inválidas, cabecera incorrecta, `409` por duplicado tardío, fallo a mitad de escritura y fichero por encima del límite.
- Criterio de terminado: `npm test` pasa, `npm run build` sin advertencias, y la importación y exportación comprobadas en el navegador con un fichero real.

### Hito 9: Enfrentamientos entre participantes

Referencia: `docs/requisitos.md` secciones 3.5 y 5.9, y `docs/arquitectura.md` sección 4.2. Un enfrentamiento es simétrico y solo puede darse entre participantes del mismo combate. Los grupos nunca son adversarios: se marcan sus miembros uno a uno.

- Migración: añadir `UNIQUE (combate_id, id)` a `participante` y crear la tabla `enfrentamiento`. La base `server/db/combate.sqlite` ya existe con datos reales, así que hay que migrarla sin perder nada. Comprobar la migración sobre una copia del fichero antes de tocar el original.
- Repositorio y servicio: crear, quitar y listar enfrentamientos. Guardar siempre el ID menor en `participante_a`. Errores: `400` si el rival no existe, es el propio participante o es de otro combate; `409` si ya son adversarios.
- Endpoints: `POST /api/participantes/:id/enfrentamientos` con `{ rivalId }` y `DELETE /api/participantes/:id/enfrentamientos/:rivalId`. `GET /api/combates/:id` incluye la lista `adversarios` de cada participante.
- Pruebas de la sección 4.2 de la arquitectura: simetría, pareja de combates distintos rechazada en servicio y base de datos, duplicado con `409`, no enfrentarse consigo mismo, quitar una relación sin borrar participantes, quitar un participante eliminando sus relaciones, y borrar un grupo eliminando sus miembros y sus relaciones.
- Interfaz en la vista del combate y en la de grupo: chip "Enzarzado (n)" con el número de adversarios. Si n es 0, no se muestra.
- Interfaz en el detalle del participante: lista de adversarios por nombre, botón para añadir (solo participantes del combate que no sean ya adversarios ni el propio participante) y control para quitar cada uno.
- Navegación: pulsar un adversario abre su ficha encima de la anterior, con un enlace "Volver a [nombre]".
- Tras estos cambios, revisar que las pruebas del Hito 6 siguen pasando.
- Criterio de terminado: `npm test` pasa, `npm run build` sin advertencias, y en el navegador se comprueban el chip, la simetría, la navegación y el enlace de vuelta, tanto en un combate nuevo como en el combate existente ya migrado.

### Hito 10: Guardado de estados al pulsar

Referencia: `docs/requisitos.md` sección 4, "Guardado de estados". Es un cambio de comportamiento: el requisito manda sobre cualquier detalle del Hito 6.

- Eliminar los botones "Guardar estados" y "Cancelar". Cerrar la ventana no descarta nada.
- Cada toque aplica el cambio al instante en la interfaz y se guarda automáticamente.
- Cola de guardado: una petición cada vez. Los toques durante una petición en curso se resumen en el estado más reciente, sin enviar las intermedias. No usar llamadas síncronas.
- Si una petición falla, releer el estado del servidor, mostrarlo en los chips y mostrar un aviso breve en español.
- "Herido" guarda cada valor al pulsarlo.
- Reescribir las pruebas del Hito 6 que cubrían "Guardar estados", y añadir pruebas de la cola: último estado guardado, recuperación tras fallo y ausencia de peticiones intermedias.
- Criterio de terminado: `npm test` pasa, `npm run build` sin advertencias, y en el navegador los cambios múltiples persisten tras recargar la página.

## Forma de trabajar

- Al terminar cada hito, resume en 3 o 4 líneas qué se ha hecho, qué tests pasan y qué queda pendiente.
- Marca las casillas en `docs/progreso.md` cuando completes cada tarea. No modifiques este fichero para registrar progreso.
- No modifiques `docs/cambios.md`: es un registro del que se encarga el usuario.
- Haz un commit por tarea completada, con mensaje en español.
- Si una tarea es demasiado grande, divídela y avísame antes de seguir.
- Si detectas un fallo en los documentos, dilo y propón la corrección; no la apliques por tu cuenta.
