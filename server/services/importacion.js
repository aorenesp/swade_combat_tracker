import { ConflictoError, ValidacionError } from "./errores.js";
import { TIPOS_PERSONAJE, validarId, validarNombre } from "./validaciones.js";

const formato = "combate-personajes";
const version = 1;

function validarFila(fila) {
  const nombre = validarNombre(fila?.nombre, "personaje");
  if (!TIPOS_PERSONAJE.includes(fila.tipo)) {
    throw new ValidacionError("El tipo de personaje no es válido.");
  }
  const imagenUrl = fila.imagen_url ?? null;
  if (imagenUrl !== null) {
    const url = typeof imagenUrl === "string" && URL.parse(imagenUrl);
    if (!url || !["http:", "https:"].includes(url.protocol)) {
      throw new ValidacionError("La URL de imagen debe usar HTTP o HTTPS.");
    }
  }
  return { nombre, tipo: fila.tipo, imagenUrl };
}

class PersonajeDuplicadoError extends ConflictoError {
  constructor(nombre, tipo) {
    super(`Ya existe «${nombre}» con el mismo tipo. Revisa la vista previa.`, {
      codigo: "PERSONAJE_DUPLICADO",
      detalles: { nombre, tipo },
    });
  }
}

export function crearServicioImportacion({ personajes }) {
  return {
    exportar(ids) {
      const catalogo =
        ids === undefined
          ? personajes.listar()
          : [...new Set(ids)].map((id) => {
              validarId(id, "personaje");
              const personaje = personajes.obtenerPorId(id);
              if (!personaje)
                throw new ValidacionError(`No existe el personaje ${id}.`);
              return personaje;
            });
      return {
        formato,
        version,
        exportado: new Date().toISOString(),
        personajes: catalogo.map(({ nombre, tipo, imagen_url }) => ({
          nombre,
          tipo,
          imagen_url,
        })),
      };
    },

    previa(fichero) {
      if (
        fichero?.formato !== formato ||
        fichero.version !== version ||
        !Array.isArray(fichero.personajes)
      ) {
        throw new ValidacionError(
          "El fichero no tiene el formato o la versión de personajes esperados.",
        );
      }
      return {
        personajes: fichero.personajes.map((fila) => {
          try {
            const { nombre, tipo, imagenUrl } = validarFila(fila);
            const duplicado = personajes.buscarPorNombreYTipo(nombre, tipo);
            return {
              nombre,
              tipo,
              imagen_url: imagenUrl,
              estado: duplicado ? "duplicado" : "nuevo",
            };
          } catch (error) {
            if (!(error instanceof ValidacionError)) throw error;
            return {
              nombre: fila?.nombre,
              tipo: fila?.tipo,
              imagen_url: fila?.imagen_url,
              estado: "no_valido",
              motivo: error.message,
            };
          }
        }),
      };
    },

    confirmar(filas) {
      if (!Array.isArray(filas))
        throw new ValidacionError(
          "Se esperaba una lista de decisiones de importación.",
        );
      return personajes.insertarMultiple((insertar) => {
        const resumen = { importados: 0, omitidos: 0, noValidos: 0 };
        for (const fila of filas) {
          const accion = fila?.accion;
          if (!["importar", "saltar", "renombrar"].includes(accion)) {
            throw new ValidacionError("La acción de importación no es válida.");
          }
          let datos;
          try {
            datos = validarFila(fila);
            if (accion === "renombrar")
              datos.nombre = validarNombre(fila.nombreNuevo, "personaje");
          } catch (error) {
            if (!(error instanceof ValidacionError)) throw error;
            resumen.noValidos++;
            continue;
          }
          if (accion === "saltar") {
            resumen.omitidos++;
            continue;
          }
          if (personajes.buscarPorNombreYTipo(datos.nombre, datos.tipo)) {
            throw new PersonajeDuplicadoError(datos.nombre, datos.tipo);
          }
          insertar(datos);
          resumen.importados++;
        }
        return resumen;
      });
    },
  };
}
