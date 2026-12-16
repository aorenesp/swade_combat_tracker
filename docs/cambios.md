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

## 2026-12-16: estados como chips seleccionables

Cambio solo visual. Los estados guardados y la API no cambian: `herido` sigue siendo un único estado con valor entre 0 y -3.

- Ventana de estados del participante (`SelectorEstados`): la lista de checkboxes se sustituye por chips que se activan o desactivan al pulsarlos. El chip activo se muestra relleno y con check; el inactivo, con borde.
- Herido se muestra como cuatro chips (Herido 0, -1, -2 y -3) excluyentes: pulsar uno desactiva el anterior y pulsar el activo quita la herida. El desplegable "Valor de Herido" desaparece.
- Los chips miden al menos 44 px de alto y se reparten en varias líneas.
- No se añaden dependencias.

## 2026-12-16: colores de estado en la ficha del participante

Cambio solo visual. No cambian datos ni API.

| Estado       | Color                    |
| ------------ | ------------------------ |
| Sano         | Verde (`success`)        |
| Incapacitado | Rojo (`error`)           |
| Herido       | Naranja (`orange`)       |
| Resto        | Neutro, como hasta ahora |

- Los colores se definen en `coloresEstado` (`client/src/participantes/estados.js`) y se aplican a los chips de `FichaParticipante`, con relleno sólido para leerlos de un vistazo.
- Herido usa el mismo naranja para todos sus valores (0, -1, -2 y -3).
- No se añaden dependencias.
