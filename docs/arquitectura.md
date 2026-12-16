# Arquitectura técnica: Control de estados de combate para SWADE (v1.7)

Documento complementario de los requisitos (`requisitos.md`). Describe cómo se construye la aplicación, no qué hace.

## 1. Decisiones de arquitectura

| Área | Elección | Motivo |
|---|---|---|
| Ejecución | Local, en el propio equipo | Un solo usuario, sin necesidad de nube en esta versión |
| Lenguaje | JavaScript en todo el proyecto | Experiencia previa del desarrollador en JavaScript |
| Backend | Node.js + Express | Sencillo, muy extendido, API REST en JSON |
| Base de datos | SQLite con better-sqlite3 | Un fichero local, sin instalación, adecuado para el volumen de datos |
| Frontend | Vue 3 + Vite | Experiencia previa con Vue; Vite para desarrollo rápido y compilación |
| Componentes y estilos | Vuetify 3 | Componentes listos, tema incluido y diseño táctil; reduce el trabajo de CSS a casi cero |
| Iconos | Material Design Icons (`@mdi/font`) | Incluidos en Vuetify, sin configuración adicional |
| Entrada | Táctil y ratón | Los componentes de Vuetify funcionan igual con ambos |
| Editor | Visual Studio Code | Entorno cómodo y con buen soporte para Vue, JavaScript y SQLite |
| Tests | Vitest (frontend), node:test o Vitest (API) | Herramientas ligeras y sin configuración excesiva |
| Acceso | URL local + acceso directo + instalación en tablet (PWA) | Abrir la app como si fuera una aplicación propia |

**Sobre el CSS:** no se escribe una hoja de estilos desde cero. Vuetify trae sus propios estilos, un sistema de temas (claro y oscuro) y componentes con el tamaño táctil adecuado. Solo se añade CSS propio en casos puntuales, dentro de cada componente `.vue`, para ajustes finos.

## 2. Estructura del proyecto

```
combate-app/
├── server/
│   ├── db/
│   │   ├── schema.sql        # definición de tablas y restricciones
│   │   ├── seed.js           # datos de ejemplo para el primer arranque
│   │   ├── database.js       # conexión a SQLite
│   │   └── combate.sqlite    # fichero de datos (no se versiona)
│   ├── repositorios/         # único sitio que escribe SQL (ver sección 9)
│   │   ├── personajes.js
│   │   ├── combates.js
│   │   ├── grupos.js
│   │   └── participantes.js
│   ├── routes/
│   │   ├── personajes.js
│   │   ├── combates.js
│   │   ├── grupos.js
│   │   └── participantes.js
│   ├── services/             # lógica de negocio (reglas de comodín, grupos, borrado)
│   ├── config.js             # lectura de variables de entorno
│   └── index.js              # arranque de Express
├── client/
│   ├── public/
│   │   ├── icon.png          # icono de la aplicación (PWA)
│   │   └── manifest.json     # nombre e icono para instalar en la tablet
│   ├── src/
│   │   ├── views/            # Inicio, Combates, Personajes, Combate, Grupo
│   │   ├── components/       # FichaParticipante, FichaGrupo, SelectorEstados, DialogoConfirmacion...
│   │   ├── api/              # cliente HTTP hacia /api
│   │   ├── router/           # rutas de la SPA
│   │   ├── plugins/vuetify.js  # configuración de Vuetify, tema e iconos
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js
├── scripts/
│   └── lanzar.bat            # acceso directo para Windows (ver sección 6)
├── tests/
├── .env.example              # variables de entorno de ejemplo
├── package.json
└── README.md
```

## 3. Modelo de datos (SQLite)

```sql
CREATE TABLE personaje (
  id          INTEGER PRIMARY KEY,
  nombre      TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('extra','comodin','secuaz','mano_derecha')),
  imagen_url  TEXT
);

CREATE TABLE combate (
  id            INTEGER PRIMARY KEY,
  nombre        TEXT NOT NULL,
  creado        TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE grupo (
  id          INTEGER PRIMARY KEY,
  combate_id  INTEGER NOT NULL REFERENCES combate(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  UNIQUE (combate_id, id)         -- necesario para la clave compuesta de participante
);

CREATE TABLE participante (
  id           INTEGER PRIMARY KEY,
  combate_id   INTEGER NOT NULL REFERENCES combate(id) ON DELETE CASCADE,
  personaje_id INTEGER NOT NULL REFERENCES personaje(id) ON DELETE RESTRICT,
  grupo_id     INTEGER,            -- NULL si el participante va suelto
  es_replica   INTEGER NOT NULL DEFAULT 0 CHECK (es_replica IN (0,1)),
  numero       INTEGER,            -- 1, 2, 3... solo en réplicas
  nombre       TEXT,               -- nombre propio opcional; si es NULL se usa el del personaje + número
  -- El grupo debe ser del mismo combate que el participante
  FOREIGN KEY (combate_id, grupo_id) REFERENCES grupo (combate_id, id) ON DELETE CASCADE
);

-- Índice único sobre (combate_id, id): necesario para las claves compuestas de grupo y enfrentamiento.
-- Se usa un índice en lugar de una restricción porque SQLite no puede añadir restricciones a tablas existentes,
-- y así bases nuevas y migradas quedan iguales.
CREATE UNIQUE INDEX uq_participante_combate_id
  ON participante (combate_id, id);

-- Un comodín (y cualquier personaje no replicado) aparece una sola vez por combate
CREATE UNIQUE INDEX uq_participante_unico
  ON participante (combate_id, personaje_id)
  WHERE es_replica = 0;

CREATE TABLE participante_estado (
  participante_id INTEGER NOT NULL REFERENCES participante(id) ON DELETE CASCADE,
  estado          TEXT NOT NULL CHECK (estado IN (
                    'herido','espera','incapacitado','aturdido','vulnerable',
                    'distraido','conmocionado','atrapado','inmovilizado','en_el_suelo')),
  valor           INTEGER CHECK (valor IS NULL OR valor BETWEEN -3 AND 0),
  PRIMARY KEY (participante_id, estado)
);

CREATE TABLE enfrentamiento (
  combate_id     INTEGER NOT NULL,
  participante_a INTEGER NOT NULL,
  participante_b INTEGER NOT NULL,
  PRIMARY KEY (combate_id, participante_a, participante_b),
  CHECK (participante_a < participante_b),  -- cada pareja se guarda una sola vez
  FOREIGN KEY (combate_id, participante_a) REFERENCES participante(combate_id, id) ON DELETE CASCADE,
  FOREIGN KEY (combate_id, participante_b) REFERENCES participante(combate_id, id) ON DELETE CASCADE
);
```

Notas sobre el modelo:

- **Un participante pertenece a un solo grupo como máximo** porque `grupo_id` es una única columna. La regla se aplica al participante, no al personaje del catálogo: un mismo personaje puede estar en varios combates, y cada aparición es un participante distinto con su propio grupo.
- **El grupo debe ser del mismo combate que el participante.** La clave compuesta `(combate_id, grupo_id)` lo impide a nivel de base de datos. El servicio valida lo mismo antes de escribir, para devolver un error claro en lugar de un fallo de base de datos.
- **Comodín único por combate**: lo garantiza el índice parcial `uq_participante_unico`. Las réplicas (`es_replica = 1`) no entran en esa restricción.
- **Borrado de personajes**: `ON DELETE RESTRICT` impide borrar un personaje que esté en algún combate. La API devuelve esos combates para que el usuario los revise.
- **Estado "herido"**: se guarda en `participante_estado` con `valor` entre 0 y -3. El resto de estados no usan valor.
- **Sano** no se guarda: es la ausencia de filas en `participante_estado`.
- **Eliminar un grupo** borra sus participantes (`ON DELETE CASCADE` desde `grupo`).
- **Nombres de réplicas**: si `nombre` es NULL, se muestra "Soldado 1", "Soldado 2"... a partir del nombre del personaje y `numero`.

### 3.1 Migraciones

Los cambios de esquema se aplican a la base existente con un sistema de migraciones numeradas, en `server/db/database.js`. Así `combate.sqlite` se actualiza sin perder datos y las bases nuevas llegan al mismo esquema final.

**Reglas:**

- La versión de la base se guarda con `PRAGMA user_version`. Una base sin versión (0) se considera anterior a la migración 1.
- Cada migración se ejecuta una sola vez, en orden, dentro de su propia transacción. Al terminar, se sube `user_version`.
- Todas las sentencias son idempotentes: `CREATE TABLE IF NOT EXISTS` y `CREATE UNIQUE INDEX IF NOT EXISTS`. Así, aunque una migración se repita por error, no rompe la base.
- Ninguna migración borra datos. Los cambios destructivos requieren una sección nueva en esta arquitectura y aprobación explícita.
- Antes de aplicar cualquier migración sobre una base existente, el arranque hace una copia de seguridad automática: `combate.sqlite.bak-AAAAMMDD-HHMM`.
- El seed se ejecuta después de las migraciones, y solo si la base está vacía.

**Comprobación previa:** antes de migrar una base con versión inferior a la 2, se verifica que `participante` ya tiene la clave compuesta hacia `grupo` (con `PRAGMA foreign_key_list`). Si no la tiene, el arranque se detiene con un mensaje claro y no toca nada.

**Migraciones:**

1. **Esquema base** (bases creadas con la versión 1.3 o anterior): crea las tablas `personaje`, `combate`, `grupo`, `participante` y `participante_estado` si no existen, con sus índices. Pasa la base a versión 1.
2. **Enfrentamientos** (versión 1.6 de esta arquitectura): crea `uq_participante_combate_id` y la tabla `enfrentamiento` si no existen. Pasa la base a versión 2.

Las bases nuevas ejecutan las migraciones 1 y 2 en orden desde cero, así que quedan iguales a las migradas.

## 4. API REST

Todas las respuestas en JSON. Prefijo `/api`.

**Personajes (catálogo)**
- `GET /api/personajes`: listado.
- `POST /api/personajes`: crear.
- `GET /api/personajes/:id`: detalle.
- `PUT /api/personajes/:id`: editar.
- `DELETE /api/personajes/:id`: borrar. Si está en combates, responde `409` con la lista de combates afectados.

**Combates**
- `GET /api/combates`: listado de combates guardados.
- `POST /api/combates`: crear (recibe el nombre).
- `GET /api/combates/:id`: combate completo (grupos, participantes y estados).
- `PUT /api/combates/:id`: renombrar.
- `DELETE /api/combates/:id`: borrar combate.

**Participantes y réplicas**
- `POST /api/combates/:id/participantes`: añade un personaje. Body: `{ personajeId, cantidad }`. Si es comodín, `cantidad` es 1. Si no, se crean réplicas numeradas.
- `PATCH /api/participantes/:id`: cambiar nombre propio.
- `DELETE /api/participantes/:id`: quitar del combate (borra la réplica o solo lo saca del combate si es personaje único).

**Grupos**
- `POST /api/combates/:id/grupos`: crear grupo vacío. Body: `{ nombre }`.
- `DELETE /api/grupos/:id`: eliminar grupo y sus miembros del combate.
- `POST /api/grupos/:id/participantes`: añadir personajes al grupo (mismas reglas que en combate).

**Estados**
- `PUT /api/participantes/:id/estados`: reemplaza la lista completa de estados. Body: `[{ estado: "herido", valor: -2 }, { estado: "vulnerable" }]`.

Se prefiere reemplazar la lista completa para que el cliente no tenga que gestionar cada cambio por separado.

## 4.1 Importación y exportación de personajes

**Formato del fichero (JSON):**

```json
{
  "formato": "combate-personajes",
  "version": 1,
  "exportado": "2026-12-16T09:50:00Z",
  "personajes": [
    { "nombre": "Pirata", "tipo": "extra", "imagen_url": "https://ejemplo.com/pirata.png" }
  ]
}
```

- `formato` y `version` son obligatorios. Si el formato no coincide o la versión no se reconoce, se rechaza el fichero.
- `exportado` es solo informativo.
- Cada personaje se valida con las mismas reglas del catálogo: nombre obligatorio, tipo dentro de los cuatro valores, URL de imagen solo `http` o `https`.

**Endpoints:**

- `GET /api/personajes/exportacion?ids=1,2,3`: devuelve el JSON como descarga (`Content-Disposition: attachment`). Sin `ids`, exporta todo el catálogo. Si algún ID no existe, responde `400`.
- `POST /api/personajes/importacion/previa`: recibe el contenido del fichero (límite de 1 MB) y devuelve cada personaje con su estado: `nuevo`, `duplicado` o `no_valido`, con el motivo. No escribe nada.
- `POST /api/personajes/importacion`: recibe las decisiones del director como una lista de `{ nombre, tipo, imagen_url, accion, nombreNuevo? }`, donde `accion` es `importar`, `saltar` o `renombrar`. Devuelve `{ importados, omitidos, noValidos }`.

**Reglas de la confirmación:**

- El servidor no confía en la vista previa: vuelve a validar cada fila y a comprobar los duplicados dentro de la transacción.
- Si aparece un duplicado que la vista previa no mostraba, incluido el nombre nuevo de un renombrado, la operación se rechaza con `409` y no se importa nada.
- Todo se escribe en una única transacción.

**Piezas por capa:**

- **Repositorio** (`server/repositorios/personajes.js`): se añade `buscarPorNombreYTipo(nombre, tipo)` y una inserción múltiple dentro de la transacción.
- **Servicio** (`server/services/importacion.js`): valida la cabecera y las filas (reutilizando `validaciones.js`), clasifica los duplicados y ejecuta la transacción.
- **Rutas**: el límite de 1 MB se aplica solo a estas rutas, no a toda la API.
- **Interfaz**: componentes `ExportarPersonajes` (listado con checks) e `ImportarPersonajes` (vista previa con las decisiones por personaje).

**Lo que no se hace:** el `.sqlite` de otro director nunca se abre. Solo se intercambia el JSON.

**Pruebas:**

- Ida y vuelta: exportar y volver a importar en una base vacía produce los mismos personajes.
- Duplicados detectados en la vista previa, y las acciones saltar y renombrar funcionan.
- Filas inválidas rechazadas sin afectar a las demás.
- Cabecera o versión incorrecta: error claro, sin escribir nada.
- Duplicado aparecido entre la vista previa y la confirmación: `409` y ningún personaje importado.
- Fallo a mitad de la escritura: no queda nada importado.
- Fichero por encima del límite: rechazo con mensaje claro.

## 4.2 Enfrentamientos

**Modelo:** la tabla `enfrentamiento` guarda cada pareja una sola vez, con el ID menor en `participante_a`. La clave compuesta con `combate_id` garantiza en la base de datos que ambos participantes son del mismo combate, igual que en los grupos. Para que la clave compuesta funcione, `participante` necesita un índice único sobre `(combate_id, id)`, que se crea igual en bases nuevas y migradas.

**Endpoints:**

- `POST /api/participantes/:id/enfrentamientos`, con body `{ rivalId }`: crea la relación. El servicio ordena los IDs antes de guardar. Responde `400` si el rival no existe, si es el mismo participante o si es de otro combate, y `409` si ya son adversarios.
- `DELETE /api/participantes/:id/enfrentamientos/:rivalId`: quita la relación. Responde `404` si no existía. No borra ningún participante.
- `GET /api/combates/:id`: cada participante incluye su lista `adversarios` con ID y nombre. El chip "Enzarzado (n)" se calcula en la interfaz a partir de esa lista.

**Pruebas:**

- La relación es simétrica: se ve desde ambos participantes.
- Pareja de combates distintos rechazada, tanto en el servicio como en la base de datos.
- Duplicado devuelve `409`, y el orden de los IDs no genera dos filas.
- Un participante no puede enfrentarse consigo mismo.
- Quitar una relación no elimina participantes.
- Quitar un participante del combate elimina sus enfrentamientos.
- Borrar un grupo elimina sus miembros y, con ellos, sus enfrentamientos.

## 5. Interfaz

- **Framework:** Vuetify 3, con tema claro y oscuro. Se configura una vez en `plugins/vuetify.js`.
- **Componentes previstos:** `v-app-bar` (cabecera), `v-navigation-drawer` si hace falta menú lateral, `v-card` para fichas de participantes y grupos, `v-btn` con icono para el "+" y el "-", `v-dialog` para confirmaciones y para elegir personaje o grupo, `v-chip` para mostrar los estados activos, `v-select` o un diálogo de selección para los estados, `v-text-field` para nombres.
- **Iconos:** Material Design Icons (`mdi-plus`, `mdi-minus`, `mdi-account-group`, etc.).
- **Entrada táctil y ratón:** todo se controla con clics o toques, sin depender de hover ni gestos complejos. Los componentes de Vuetify ya respetan áreas táctiles adecuadas.
- **Listas largas:** los miembros de un grupo se muestran en un contenedor con scroll vertical, que funciona de forma nativa en tablet.
- **Diseño responsive:** pensado para tablet en horizontal y vertical, y también para portátil. Vuetify usa un sistema de rejilla adaptable de serie.

## 6. Arranque y acceso

**Modo de uso normal (producción):**
- `npm run build` compila la interfaz en `client/dist/`.
- `npm start` arranca Express, que sirve la API y la interfaz compilada en una única dirección: `http://localhost:3000`.

**Acceso desde el portátil:**
- `scripts/lanzar.bat` (Windows) ejecuta `npm start` y abre el navegador en `http://localhost:3000`. Se puede crear un acceso directo con el icono de la aplicación en el escritorio o en la barra de tareas.

**Acceso desde la tablet:**
- El servidor escucha en `0.0.0.0`, así que la tablet puede conectarse a la IP local del portátil (por ejemplo, `http://192.168.1.20:3000`) mientras ambos estén en la misma red.
- La interfaz se instala en la pantalla de inicio de la tablet como aplicación (PWA). Usa el `manifest.json` y el icono de `client/public/`. Así aparece con su propio icono y se abre a pantalla completa.
- El portátil debe estar encendido y el servidor en marcha para que la tablet pueda usar la app.

**Modo desarrollo (solo para programar):**
- `npm run dev` arranca Vite en `http://localhost:5173`, con recarga automática al guardar cambios.
- Vite redirige las llamadas `/api` al servidor de Express, que se arranca con `npm run server`.

## 7. Datos de ejemplo y copias de seguridad

- **Primer arranque:** si la base de datos no existe, se crea. El seed (`server/db/seed.js`) solo se ejecuta si la base de datos está vacía: algunos personajes del catálogo de cada tipo (comodines, extras, secuaces y manos derechas) y un combate de muestra.
- Los datos de ejemplo se pueden borrar desde la propia app, como cualquier otro dato.
- **Copia de seguridad:** copiar el fichero `server/db/combate.sqlite` cuando la app no esté en uso.
- El fichero de datos no se incluye en el control de versiones.
- Opcional, en una versión posterior: exportar e importar a JSON desde la interfaz.

## 8. Calidad y pruebas (propuesta)

- **API:** pruebas de las reglas de negocio (comodín único, réplicas numeradas, grupo único por participante, borrado restringido de personajes en combate, borrado en cascada de grupos).
- **Pertenencia al mismo combate:** prueba que intenta asociar un participante a un grupo de otro combate y comprueba que el servicio devuelve error y la base de datos lo rechaza.
- **Frontend:** pruebas de componentes clave (ficha de participante, selector de estados).
- **Manual:** uso real en mesa, en tablet y en portátil, antes de dar la versión por buena.

## 9. Preparación para la fase 2 (nube)

La fase 1 es local, pero conviene dejarla preparada para migrar sin rehacer la aplicación. Son tres reglas que se cumplen desde el primer día:

1. **Acceso a datos aislado.** Las rutas no escriben SQL. Llaman a los repositorios de `server/repositorios/`, que son los únicos que hablan con SQLite. Si la base de datos cambia, solo cambian esos ficheros.
2. **Configuración por variables de entorno.** Puerto, ruta de la base de datos y otros valores se leen de `.env` a través de `server/config.js`. No hay rutas absolutas escritas en el código.
3. **Reglas de negocio solo en el servidor.** La interfaz muestra y envía, pero no decide si una acción es válida. Así las reglas no se duplican al migrar.

**Qué cambiaría en la fase 2:**

| Parte | Fase 1 (local) | Fase 2 (nube) |
|---|---|---|
| Base de datos | SQLite (fichero local) | PostgreSQL o SQLite alojado (por ejemplo, Turso). Se reescriben solo los repositorios |
| Servidor | Express en el portátil | Express en Render, Railway o Fly.io |
| Interfaz | Servida por Express | Sitio estático en el mismo proveedor u otro |
| Acceso | Red local, sin login | Autenticación obligatoria |
| Copias de seguridad | Copiar el fichero `.sqlite` | Copias del proveedor o exportación programada |
| Arranque | `lanzar.bat` | URL pública |
| Icono en tablet | PWA apuntando a la IP local | PWA apuntando a la URL pública |

**Consecuencia práctica:** la API, el modelo de datos, las reglas y la interfaz no cambian. Lo que cambia es dónde corre el servidor, qué base de datos hay detrás y cómo se identifica quién entra.

## 10. Fuera de alcance (fase 1)

- Despliegue en la nube, cuentas de usuario y sincronización entre dispositivos.
- Autenticación.
- Varios usuarios simultáneos.
- Mac y Linux en el acceso directo (se puede añadir después con un script equivalente).

## 11. Preguntas abiertas

- ¿Prefieres que los datos de ejemplo sean fijos o que se puedan regenerar con un botón? (Opcional; puede quedar para más adelante.)

## 12. Historial de cambios

- **v1.7:** sección 3.1 con el sistema de migraciones, copia de seguridad automática y comprobación previa.
- **v1.6:** el índice único de `participante` pasa a ser un índice (`uq_participante_combate_id`), para poder añadirlo a bases existentes; se retira de la sección 10 la importación y exportación JSON, ya implementadas.
- **v1.5:** enfrentamientos entre participantes (sección 4.2): tabla con clave compuesta, dos endpoints y lista de adversarios en el combate.
- **v1.4:** importación y exportación de personajes en JSON (sección 4.1); tres endpoints nuevos; el `.sqlite` de otros directores no se lee.
- **v1.3:** clave compuesta `(combate_id, grupo_id)` para garantizar que el grupo es del mismo combate; validación equivalente en el servicio; prueba asociada; el seed se ejecuta solo con la base de datos vacía. Se corrige la explicación sobre la regla de grupos, que aplica al participante y no al personaje del catálogo.
- **v1.2:** preparación para la fase 2 (nube).
- **v1.1:** Vuetify, datos de ejemplo, arranque y acceso.
