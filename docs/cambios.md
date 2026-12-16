# Cambios

## 2026-12-16: iconos para el tipo de personaje

Cambio solo visual. El dato guardado (`comodin`, `mano_derecha`, `secuaz`, `extra`) y la API no cambian.

| Tipo         | Icono (`@mdi/font`)   |
| ------------ | --------------------- |
| Comodín      | `mdi-star-circle`     |
| Mano derecha | `mdi-glasses`         |
| Secuaz       | `mdi-axe`             |
| Extra        | `mdi-account-outline` |

- Los iconos se definen en `client/src/personajes/tipos.js` y se muestran con el componente `IconoTipoPersonaje`, que es un avatar con tooltip con el nombre del tipo. El tooltip solo aparece con ratón; el nombre queda además como `aria-label`.
- Creación y edición de personaje: el desplegable se sustituye por botones de selección única, con el icono encima y el texto debajo. Siguen siendo obligatorios.
- Listado de personajes: el icono va delante del nombre, como avatar, y se elimina el texto del tipo bajo el nombre.
- Ficha de participante, exportación e importación: se usa el mismo icono delante del nombre en lugar del texto del tipo.
- Ventana de cambio de estados del participante: el icono aparece delante del nombre en el título.
- No se añaden dependencias.
