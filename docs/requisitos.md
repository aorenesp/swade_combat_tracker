# Requisitos: Control de estados de combate para SWADE (v1.6)

## 0. Glosario

Estos términos se usan con este significado en todo el documento.

- **Personaje:** plantilla del catálogo, reutilizable en cualquier combate. Tiene nombre, tipo e imagen. No tiene estado propio.
- **Participante:** presencia de un personaje dentro de un combate concreto. Es lo que tiene estado, lo que aparece en el panel y lo que puede pertenecer a un grupo.
- **Réplica:** participante creado a partir de un personaje duplicable (extra, secuaz o mano derecha). Tiene número (1, 2, 3...) y, opcionalmente, nombre propio.
- **Grupo:** conjunto de participantes dentro de un combate.
- **Combate:** conjunto de participantes y grupos, con nombre, que se guarda para retomarlo.

- **Enfrentamiento:** relación entre dos participantes de un mismo combate que indica que se enfrentan entre sí. Es simétrica.

**Regla de pertenencia a grupos:** un **participante** solo puede estar en **un** grupo dentro de un combate. Como cada réplica es un participante distinto, dos réplicas del mismo personaje pueden estar en grupos diferentes del mismo combate.

## 1. Resumen
Aplicación web para que el director de juego (DJ) gestione los estados de los participantes de un combate de SWADE. Cada participante tiene cero o varios estados activos y el DJ puede ver de un vistazo a todos, abrir la ficha de cualquiera y cambiar sus estados rápidamente. La app no gestiona daño, heridas numéricas, bennies, iniciativa ni registro del combate.

## 2. Usuario
- **Director de juego (DJ):** único usuario en esta versión. Usa la app en tablet, portátil o móvil durante la partida.

## 3. Entidades

### 3.1 Personaje (catálogo)
- Plantilla reutilizable para cualquier combate.
- Campos:
  - **Nombre** (obligatorio)
  - **Tipo** (obligatorio): Extra, Comodín, Secuaz o Mano derecha.
  - **URL de imagen** (opcional).
- Sin estado propio: el estado solo existe dentro de un combate, en cada participante.
- CRUD completo: crear, listar, editar y borrar desde la app.
- **Comodín:** único. Solo puede haber un participante de ese personaje en cada combate.
- **Extra, Secuaz, Mano derecha:** duplicables. Cada uno puede tener varias réplicas en un combate.
- **Borrado:** si el personaje está en uno o más combates, la app no permite borrarlo. Muestra qué combates lo contienen y pide quitarlo de esos combates primero. Después, se puede borrar.

### 3.2 Réplica
- Participante creado a partir de un personaje duplicable dentro de un combate concreto.
- Se crea al añadir un personaje duplicable al combate, indicando cuántas réplicas se quieren (de 1 a n).
- Se numera automáticamente ("Pirata 1", "Pirata 2", "Pirata 3"...).
- Opcionalmente, el DJ puede renombrar cualquier réplica (por ejemplo, poner nombre propio a un pirata).
- Cada réplica tiene su propio estado y su propio grupo, independientes de las demás.
- Vive únicamente en el combate: no se guarda en el catálogo.

### 3.3 Grupo
- Conjunto de participantes dentro de un combate (por ejemplo, "Guardias de la puerta").
- Se crea dentro de un combate, con el nombre que el DJ le ponga.
- Contiene *n* participantes: personajes únicos (comodines) y/o réplicas.
- No tiene estado propio. Sus miembros pueden actuar en el mismo turno del asalto.
- Un participante solo puede estar en un grupo dentro de un combate. Dos réplicas del mismo personaje sí pueden estar en grupos distintos.
- Eliminar un grupo de un combate quita también a todos sus miembros de ese combate.

### 3.4 Combate
- Contiene participantes sueltos (comodines y réplicas que no están en ningún grupo) y grupos, con sus estados.
- Campos: **nombre** (obligatorio, se pide al crearlo).
- Puede crearse preparado de antemano o sobre la marcha.
- Se guarda para retomarlo cuando se quiera.
- Un personaje del catálogo puede estar en varios combates guardados a la vez.

### 3.5 Enfrentamiento
- Relación entre dos participantes de un mismo combate que indica que se enfrentan.
- Es simétrica: si A tiene como adversario a B, B tiene a A como adversario. Se guarda una sola vez y se muestra en ambos participantes.
- Solo pueden enfrentarse participantes del mismo combate, y ningún participante puede enfrentarse consigo mismo.
- Quitar un adversario elimina la relación, no los participantes.
- Si un participante sale del combate, sus enfrentamientos desaparecen.

## 4. Estados
Todos son **acumulables**: un participante puede tener varios a la vez.
- Herido, con valor: 0, -1, -2 o -3
- Espera
- Incapacitado
- Aturdido
- Vulnerable
- Distraído
- Conmocionado
- Atrapado
- Inmovilizado
- En el suelo

**Sano** no se almacena: es la ausencia de cualquier otro estado. "Herido 0" es un estado distinto de sano.

Los estados pueden cambiarse en cualquier momento, sin restricciones de orden.

**Guardado de estados:**
- Cada toque en un chip de estado se aplica al momento y se guarda automáticamente.
- No hay botones de guardar ni de cancelar. La ficha se cierra con un único control, y cerrarla no descarta ningún cambio.
- Si un estado se pulsa por error, se vuelve a pulsar para corregirlo. No hace falta deshacer.
- Los cambios se guardan en el mismo orden en que se pulsan, sin bloquear la pantalla: el chip cambia al instante y el guardado va en segundo plano.
- Si el guardado falla, el chip vuelve al estado real del servidor y se muestra un aviso breve.
- "Herido" sigue las mismas reglas: cada valor se guarda al pulsarlo.

## 5. Pantallas y flujos

### 5.1 Pantalla inicial
Acceso a tres opciones:
- **Combates:** abre el listado de combates guardados. Al seleccionar uno, se abre su vista.
- **Personajes:** abre el listado del catálogo con CRUD.
- **Crear combate:** abre la pantalla de creación.

### 5.2 Listado de combates
- Muestra los combates guardados, con su nombre.
- Al seleccionar uno, se abre la vista del combate.

### 5.3 Listado de personajes (CRUD)
- Lista de personajes del catálogo, con nombre y tipo.
- Seleccionar uno abre su ficha para editarla.
- Botón para crear un personaje nuevo.
- Opción de borrar un personaje, con las restricciones de la sección 3.1.

### 5.4 Crear combate
- Primer paso: pedir el nombre del combate.
- Al confirmar, se guarda el combate y se abre su vista, igual que si se hubiera seleccionado desde el listado.

### 5.5 Vista del combate
- Muestra todos los participantes sueltos y grupos del combate.
- Botón **"+"** destacado para añadir algo. Al pulsarlo, pregunta si se añade **Personaje** o **Grupo**.
- **Añadir personaje:** se elige de los personajes disponibles y se añade de uno en uno.
  - Si es comodín, se añade directamente como participante único.
  - Si es Extra, Secuaz o Mano derecha, pregunta cuántas réplicas se quieren (de 1 a n) y las añade numeradas automáticamente.
- **Añadir grupo:** pide un nombre y crea el grupo dentro del combate, vacío.

### 5.6 Fichas en la vista del combate
- Cada participante suelto aparece como una ficha con nombre, imagen, tipo y estados activos (o "sano" si no tiene ninguno).
- Cada grupo aparece como una ficha con nombre, el número de miembros y, si se considera útil, sus estados resumidos.
- Cada ficha de participante suelto tiene un botón **"-"** para quitarlo del combate.
- Al seleccionar una ficha de participante, se abre en grande y permite cambiar su estado.
- Cada ficha de grupo tiene un botón **"+"** para añadir participantes al grupo y un botón **"-"** para eliminar el grupo del combate (y con él, sus miembros).

### 5.7 Vista de un grupo
- Al seleccionar un grupo, se abre una vista con las fichas de todos sus miembros.
- Si no caben en pantalla, la vista tiene scroll.
- Desde aquí se puede cambiar el estado de cada miembro y, si se desea, su nombre.
- El botón "+" de esta vista (o el de la ficha del grupo) añade participantes al grupo, aplicando las mismas reglas de la sección 5.5. Si el personaje ya está en otro grupo del mismo combate, solo se puede añadir como réplica nueva, nunca como el mismo participante.

## 5.8 Importar y exportar personajes

**Exportar**
- Desde la pantalla de Personajes, botón "Exportar".
- Se muestra el listado completo de personajes, con nombre y un check para incluirlo en la exportación. Todos vienen marcados por defecto, con un botón para marcar o desmarcar todos.
- Al confirmar, se descarga un fichero JSON con los personajes marcados.
- El fichero incluye solo nombre, tipo e imagen. No incluye combates, grupos ni estados.

**Importar**
- Desde la pantalla de Personajes, botón "Importar", que permite elegir un fichero JSON.
- Antes de guardar nada, se muestra una vista previa con todos los personajes del fichero. Cada uno aparece como nuevo, duplicado o no válido, con el motivo si no es válido.
- Un duplicado es un personaje que ya existe en la base con el mismo nombre y el mismo tipo. Se marca de forma visible y el director elige:
  - **Saltar** (opción por defecto).
  - **Cambiar nombre**, con un campo editable que propone "Nombre (importado)".
- Los personajes nuevos se importan por defecto, y el director puede desmarcarlos.
- Al confirmar, se importa todo lo seleccionado de una sola vez: si algo falla, no se importa nada.
- Al terminar, se muestra un resumen: importados, omitidos y no válidos.
- Si el fichero no tiene el formato esperado, se muestra un error claro y no se modifica nada.
- No se importan combates. El fichero de origen nunca se abre como base de datos.

## 5.9 Enfrentamientos

**En la vista del combate y en la vista de grupo**
- Cada participante muestra un chip "Enzarzado (n)", donde n es el número de adversarios que tiene.
- El chip muestra solo el número, no los nombres, para no saturar la pantalla.
- Si n es 0, el chip no se muestra.

**En el detalle del participante**
- Se muestra la lista de adversarios por nombre.
- Un botón permite añadir un adversario. Solo ofrece participantes del combate que aún no sean adversarios y que no sean el propio participante.
- Cada adversario tiene un control para quitarlo.
- Los cambios se aplican al momento y se reflejan también en el participante contrario.
- Desde el detalle de un participante, pulsar en uno de sus adversarios abre la ficha de ese adversario, para poder cambiarle el estado durante el mismo turno.
- Al abrir la ficha de un adversario desde otra, aparece un enlace "Volver a [nombre]" que regresa a la ficha anterior, sin tener que cerrar y volver a buscar.

## 6. Requisitos no funcionales
- Usable desde móvil, tablet y ordenador. Pensado para usarse sentado a la mesa de juego.
- Pocos toques para las acciones frecuentes (cambiar estado, añadir o quitar participantes).
- Interfaz en español.
- Datos persistentes entre sesiones.
- Sin cuentas ni login en esta versión (a valorar más adelante).

## 7. Fuera de alcance (v1.6)
- Turnos y orden de iniciativa (el DJ abre la ficha del participante cuyo turno es).
- Daño, heridas numéricas (salvo el estado "herido" con valor), bennies, fatiga.
- Iniciativa con cartas o dados.
- Registro (log) del combate.
- Importar o exportar combates completos (solo se importan personajes).
- Mapas, posiciones o niebla de guerra.
- Vista de jugadores.
- Varios usuarios o sincronización en tiempo real.

## 8. Historial de cambios

- **v1.6:** los estados se guardan al pulsar cada chip; desaparecen los botones de guardar y cancelar (sección 4).
- **v1.5:** navegación entre la ficha de un participante y la de sus adversarios, con enlace de vuelta (sección 5.9).
- **v1.4:** enfrentamientos entre participantes, simétricos y dentro del mismo combate (secciones 3.5 y 5.9).
- **v1.3:** importación y exportación de personajes en JSON (sección 5.8), con vista previa y gestión de duplicados.
- **v1.2:** glosario y aclaración sobre réplicas y grupos.
- **v1.1:** estado "Espera" y ajustes del flujo de pantallas.
