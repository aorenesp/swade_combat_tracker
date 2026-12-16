# Control de combate SWADE

Aplicación local para gestionar personajes, combates, grupos y estados desde el navegador. No necesita VS Code, una cuenta ni instalar SQLite por separado.

## Primera instalación en Windows

1. Instala **Node.js 24 LTS** desde [nodejs.org](https://nodejs.org/es/download), con npm incluido. Usa el instalador de 64 bits que corresponda a tu equipo. La versión probada es Node `24.24.0` con npm `11.21.3`.
2. Descomprime el proyecto en una carpeta en la que puedas escribir, por ejemplo `Documentos\combat-tracker`. No lo ejecutes desde dentro del ZIP.
3. Abre el **Símbolo del sistema** en esa carpeta, donde están `package.json` y `package-lock.json`. Puedes escribir `cmd` en la barra de direcciones del Explorador de archivos y pulsar Intro.
4. Ejecuta estos comandos en orden. Si uno falla, no continúes con el siguiente:

   ```bat
   node --version
   npm --version
   npm ci
   npm run build
   ```

La instalación necesita Internet para descargar dependencias. En PowerShell, si la política de ejecución bloquea `npm.ps1`, usa `npm.cmd` en lugar de `npm` o abre el Símbolo del sistema. No hace falta cambiar la política de ejecución.

## Abrir y cerrar la aplicación

- Haz doble clic en [scripts/lanzar.bat](scripts/lanzar.bat). El lanzador abre [http://localhost:3000/](http://localhost:3000/) cuando el servidor está listo. Deja abierta la ventana **Servidor SWADE** mientras uses la app.
- También puedes ejecutar `npm start` desde la carpeta del proyecto y abrir esa dirección manualmente. Para detener el servidor, pulsa `Ctrl+C` en su ventana. Cerrar solo el navegador no detiene el servidor.
- No hace falta repetir `npm ci` ni `npm run build` cada vez. Si recibes una versión nueva del proyecto, vuelve a ejecutar ambos comandos antes de abrirla. Para uso normal no necesitas `npm run dev`.

En el primer arranque con una base vacía se crean algunos personajes y un combate de ejemplo que puedes borrar desde la app.

## Manual de usuario

El **personaje** es una ficha reutilizable del catálogo. Al añadirlo a un combate se convierte en **participante**: sus estados se guardan en ese combate, no en el catálogo ni en otros combates.

### Preparar el catálogo

1. En la pantalla inicial, abre **Personajes** y pulsa **Nuevo personaje**.
2. Escribe el nombre, elige el tipo y, si quieres, añade la URL de una imagen. Pulsa **Guardar**.
3. Para editar un personaje, selecciónalo en el catálogo. Desde su ficha también puedes pulsar **Borrar personaje**. Si está en uso, la app muestra los combates afectados: quita primero al personaje y a sus réplicas de esos combates.

### Preparar un combate

1. En la pantalla inicial, elige **Crear combate**, escribe un nombre y confirma con **Crear combate**. El tablero se abre al guardarlo. Para retomar uno guardado, entra en **Combates** y selecciona su nombre.
2. En el tablero, pulsa **+ → Personaje**, elige una ficha del catálogo y pulsa **Añadir**. Un **Comodín** solo puede aparecer una vez por combate. Para un **Extra**, **Secuaz** o **Mano derecha**, indica la **Cantidad de réplicas**: se numeran automáticamente (por ejemplo, «Pirata 1», «Pirata 2»).
3. Para organizar participantes, pulsa **+ → Grupo**, escribe un nombre y pulsa **Crear grupo**. Usa el **+** del grupo para añadirle personajes del catálogo. Esta acción crea participantes dentro del grupo, no mueve los que ya están en el tablero. Pulsa el nombre del grupo para ver a sus miembros.

### Durante la partida

1. Abre la ficha de un participante, directamente en el tablero o desde su grupo. Marca o desmarca los estados que correspondan y pulsa **Guardar estados**. Puedes combinar varios, como **Espera** y **Vulnerable**.
2. Si marcas **Herido**, elige un valor entre `0` y `-3`. Para dejar al participante **Sano**, desmarca todos los estados y guarda. **Herido 0** sigue siendo un estado activo.
3. Para dar un nombre propio a una réplica, edita **Nombre propio (opcional)** en su ficha y pulsa **Guardar nombre**. Esto no renombra el personaje del catálogo ni ninguna otra réplica.

### Quitar participantes o borrar un combate

- Usa el botón **−** de la ficha de un participante y confirma para quitarlo del combate. El personaje sigue en el catálogo.
- El botón **−** de un grupo borra el grupo **y quita a todos sus miembros del combate**. Si solo quieres quitar a uno, abre el grupo y usa el botón **−** de su ficha.
- En la vista del combate, pulsa **Renombrar** para cambiar su nombre o **Borrar combate** para eliminarlo. Al confirmar el borrado se pierden sus grupos, participantes y estados, pero no los personajes del catálogo.

La app registra estados; el orden de iniciativa, los turnos, el daño y los bennies se gestionan fuera de ella.

## Compartir el proyecto o llevarte tus datos

- **Para compartir solo personajes:** en **Personajes → Exportar**, marca las fichas que quieras compartir y pulsa **Descargar JSON**. En el otro equipo, abre **Personajes → Importar**, selecciona ese JSON y revisa la vista previa antes de confirmar. Los duplicados se saltan por defecto; también puedes cambiarles el nombre. El fichero no incluye combates, grupos ni estados.
- **Para que otra persona empiece de cero:** envíale un ZIP del código, con `package.json`, `package-lock.json`, `client`, `server`, `scripts` y este README. Excluye `node_modules`, `client/dist`, `.env` y cualquier base SQLite (`*.sqlite` y sus archivos auxiliares, si los hay). En el otro equipo se sigue la primera instalación.
- **Para seguir con tus personajes y combates en otro equipo:** detén el servidor en ambos equipos. Haz una copia de seguridad y copia `server\db\combate.sqlite` a la misma ubicación en el destino **antes de arrancar**. Si el destino ya tiene una base, guárdala aparte: reemplazarla no mezcla los datos. Si configuraste `DB_PATH`, copia el archivo de esa ruta y ajusta la configuración en el equipo nuevo. Una sesión iniciada con una base temporal guarda sus datos allí, no en la ruta por defecto.

## Si algo no funciona

| Problema                                          | Qué comprobar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No se reconoce `node` o `npm`                     | Cierra y vuelve a abrir la terminal después de instalar Node. Comprueba `node --version` y `npm --version`.                                                                                                                                                                                                                                                                                                                                                                                           |
| `npm ci` o el arranque falla con `better-sqlite3` | Usa Node 24 LTS y reinstala con `npm ci` en el equipo de destino. No copies `node_modules` de otro equipo: SQLite usa un módulo nativo. Si npm indica que bloqueó el script de instalación, revisa `npm install-scripts ls` y, si confías en la dependencia, aprueba solo `better-sqlite3` con `npm install-scripts approve better-sqlite3` y repite `npm ci`. Si falla la compilación del módulo, consulta los [requisitos de node-gyp para Windows](https://github.com/nodejs/node-gyp#on-windows). |
| El lanzador pide compilar                         | Ejecuta `npm ci` y `npm run build` desde la carpeta raíz.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| El puerto está ocupado (`EADDRINUSE`)             | Cierra el servidor anterior o copia [.env.example](.env.example) a `.env` y cambia `PORT=3000` por un puerto libre, por ejemplo `PORT=3001`. El lanzador lee ese puerto; si arrancas manualmente, abre la URL que imprime el servidor.                                                                                                                                                                                                                                                                |
| El navegador no conecta                           | Comprueba que la ventana del servidor sigue abierta y que la URL usa el puerto correcto. Prueba `npm start` para ver el error de arranque.                                                                                                                                                                                                                                                                                                                                                            |

## Acceso opcional desde una tablet

1. Conecta el portátil y la tablet a la misma Wi-Fi privada y deja el servidor en marcha.
2. Ejecuta `ipconfig` en el portátil y busca la **Dirección IPv4** del adaptador Wi-Fi. En la tablet abre `http://IP-DEL-PORTÁTIL:3000/`, sustituyendo la IP y el puerto si corresponde. `localhost` solo funciona en el propio portátil.
3. Si el portátil abre la app pero la tablet no, comprueba que no estás en una red de invitados que aísla los dispositivos y que el Firewall de Windows permite Node.js en **redes privadas**. No desactives el firewall ni abras el puerto en el router: esta app no tiene inicio de sesión.

La app se puede usar desde el navegador sin instalarla. La opción de añadirla a la pantalla de inicio depende del navegador; para instalarla como PWA, algunos requieren HTTPS. En ambos casos, el portátil debe seguir encendido y con el servidor en marcha.
