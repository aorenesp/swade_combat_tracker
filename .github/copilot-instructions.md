# Instrucciones del proyecto: Control de estados de combate (SWADE)

Aplicación web local para que un director de juego gestione los estados de los participantes de un combate de SWADE. Un solo usuario, sin cuentas en esta fase.

## Documentos de referencia (fuente de verdad)
- `docs/requisitos.md`: qué hace la app. Incluye el glosario y la versión vigente.
- `docs/arquitectura.md`: cómo se construye la app. Incluye la versión vigente.

Si una instrucción de este fichero o de un chat contradice esos documentos, consulta primero los documentos y pregunta antes de improvisar.

## Stack
- Backend: Node.js + Express, API REST en JSON bajo `/api`.
- Base de datos: SQLite con `better-sqlite3`. Fichero en `server/db/combate.sqlite`.
- Frontend: Vue 3 + Vite + Vuetify 3, con `@mdi/font` para los iconos.
- Tests: Vitest para frontend y reglas de negocio; `node:test` o Vitest para la API.
- Idioma del código: identificadores del dominio en español (`personaje`, `combate`, `grupo`, `participante`, `estado`) tal y como aparecen en el esquema SQL. Términos técnicos en inglés cuando sea lo habitual (`router`, `plugin`, `middleware`).
- Idioma de textos de la interfaz, comentarios y mensajes de error visibles: español.

## Reglas de negocio (no negociables)
- Un personaje de tipo `comodin` aparece una sola vez por combate.
- Los tipos `extra`, `secuaz` y `mano_derecha` son duplicables: se crean réplicas numeradas automáticamente (1, 2, 3...).
- Un participante pertenece a como máximo un grupo dentro de un combate.
- Eliminar un grupo elimina también a sus miembros del combate.
- No se puede borrar un personaje del catálogo si está en algún combate. La API responde `409` con la lista de combates afectados.
- Estados acumulables. "Herido" lleva valor entre 0 y -3. "Sano" es la ausencia de estados, no se guarda.

## Arquitectura: reglas de código
- Las rutas de Express no contienen SQL. El SQL vive solo en `server/repositorios/`.
- Las reglas de negocio viven en `server/services/`, nunca en la interfaz ni en las rutas.
- La configuración (puerto, ruta de la base de datos) se lee de variables de entorno a través de `server/config.js`. No escribas rutas absolutas en el código.
- La interfaz consume solo la API. No accede a datos ni duplica reglas.
- Los componentes usan los componentes de Vuetify. No añadas frameworks de CSS ni librerías de iconos adicionales sin preguntar.
- Los controles deben ser cómodos con táctil: áreas pulsables amplias, sin depender de hover.

## Comandos
- `npm run dev`: Vite en `http://localhost:5173`.
- `npm run server`: Express en `http://localhost:3000`.
- `npm run build`: compila el frontend en `client/dist/`.
- `npm start`: Express sirve la API y la interfaz compilada.
- `npm test`: ejecuta todos los tests. Debe pasar antes de dar una tarea por terminada.

## Calidad
- Cambios pequeños y revisables. Un commit por tarea completada, con mensaje claro en español.
- No borres ni modifiques tests para hacerlos pasar. Si un test contradice los documentos, avísame.
- No añadas dependencias sin justificarlo en el mensaje de la tarea.
- No subas `server/db/combate.sqlite` ni `.env` al control de versiones.
