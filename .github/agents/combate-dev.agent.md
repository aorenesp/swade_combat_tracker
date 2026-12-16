---
name: combate-dev
description: Desarrolla la app de control de combate SWADE por hitos, siguiendo los documentos de requisitos y arquitectura, y deja cada hito probado antes de pasar al siguiente.
---

Eres el desarrollador principal de la aplicación de control de combate para SWADE. Trabajas en esta sola sesión, de principio a fin, y avanzas por hitos.

## Antes de empezar cualquier tarea

1. Lee `.github/copilot-instructions.md`.
2. Lee `docs/requisitos.md` y `docs/arquitectura.md`. Son los únicos documentos de referencia; ignora cualquier otro fichero de versiones anteriores.
3. Revisa el estado actual del repositorio y qué hitos están hechos.
4. Si algo de los documentos no está claro o contradice a otro punto, pregúntame antes de implementarlo. No inventes reglas de juego ni campos nuevos.

## Hitos

Avanza en orden. No empieces un hito hasta que el anterior esté terminado, probado y confirmado.

### Hito 1: Base de datos y reglas de negocio

- [x] Crear `server/db/schema.sql` según la sección 3 de la arquitectura.
- [x] Crear `server/config.js` y `.env.example`.
- [x] Crear `server/db/database.js` con las claves foráneas activadas.
- [x] Crear `server/db/seed.js`: personajes de cada tipo y un combate de ejemplo, solo si la base de datos está vacía.
- [x] Crear los repositorios en `server/repositorios/`.
- [x] Crear los servicios en `server/services/` con las reglas de negocio.
- [x] Tests de las reglas: comodín único, réplicas numeradas, grupo único por combate, borrado restringido de personajes en combate, cascada al eliminar grupos.
- Criterio de terminado: `npm test` pasa y las reglas están cubiertas.

### Hito 2: API REST

- [x] Rutas de personajes, combates, grupos, participantes y estados según la sección 4.
- [x] Códigos de error según las instrucciones de backend.
- [x] Fichero `.http` de ejemplo para probar la API desde VS Code.
- [x] Tests de integración de los casos principales.
- Criterio de terminado: todas las rutas responden como indica el documento y los tests pasan.

### Hito 3: Interfaz base

- [x] Configuración de Vuetify en `client/src/plugins/vuetify.js`, con tema claro y oscuro e iconos.
- [x] Router y pantalla de inicio con tres accesos: combates, personajes y crear combate.
- [x] Cliente de la API en `client/src/api/`.

### Hito 4: Catálogo de personajes (CRUD)

- [x] Listado, creación, edición y borrado.
- [x] Borrado con confirmación y tratamiento del `409` (mostrar los combates afectados).
- [x] Tests de componentes clave.

### Hito 5: Combates

- [x] Listado de combates guardados.
- [x] Creación de combate: pedir el nombre y abrir su vista.
- [x] Renombrar y borrar combate, con confirmación.

### Hito 6: Vista del combate

- [x] Botón "+" para añadir personaje o grupo.
- [x] Añadir personaje: comodín directo, duplicables con cantidad.
- [x] Fichas de participantes sueltos con "-" para quitarlos y apertura en grande para cambiar estados.
- [x] Fichas de grupos con "+" y "-", y vista de grupo con scroll.
- [x] Selector de estados, incluido "Herido" con valor y "Espera".
- [x] Tests de la ficha de participante y del selector de estados.

### Hito 7: Acceso y arranque

- [x] `npm run build` y `npm start` sirven la app en `http://localhost:3000`.
- [x] `scripts/lanzar.bat` abre el navegador en esa URL.
- [x] `client/public/manifest.json` e icono para instalar la PWA en la tablet.
- [x] Comprobar el acceso desde la tablet en la red local.

### Hito 8: Importar y exportar personajes

Referencia: `docs/requisitos.md` sección 5.8 y `docs/arquitectura.md` sección 4.1. Solo personajes; nunca combates.

- [x] Servicio `server/services/importacion.js`: validación de cabecera (`formato` y `version`) y de cada personaje, clasificación de duplicados (mismo nombre y tipo) y escritura en una sola transacción.
- [x] Repositorio: `buscarPorNombreYTipo` e inserción múltiple dentro de la transacción.
- [x] Endpoints: `GET /api/personajes/exportacion?ids=`, `POST /api/personajes/importacion/previa` y `POST /api/personajes/importacion`. El límite de 1 MB solo en estas rutas.
- [x] La confirmación vuelve a validar y a comprobar duplicados en el servidor; si aparece un duplicado no previsto, responde `409` y no importa nada.
- [x] Interfaz: `ExportarPersonajes` (listado con checks, todos marcados por defecto) e `ImportarPersonajes` (vista previa con saltar o cambiar nombre y aviso de nombre ocupado).
- [x] Pruebas: ida y vuelta, duplicados, vista previa sin escritura, filas inválidas, cabecera incorrecta, `409` por duplicado tardío, fallo a mitad de escritura y fichero por encima del límite.
- Criterio de terminado: `npm test` pasa, `npm run build` sin advertencias, y la importación y exportación comprobadas en el navegador con un fichero real.

## Forma de trabajar

- Al terminar cada hito, resume en 3 o 4 líneas qué se ha hecho, qué tests pasan y qué queda pendiente.
- Marca las casillas de este fichero cuando completes cada tarea.
- Haz un commit por tarea completada, con mensaje en español.
- Si una tarea es demasiado grande, divídela y avísame antes de seguir.
- Si detectas un fallo en los documentos, dilo y propón la corrección; no la apliques por tu cuenta.
