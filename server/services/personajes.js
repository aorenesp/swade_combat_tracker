import {
  NoEncontradoError,
  PersonajeEnUsoError,
  ValidacionError,
} from "./errores.js";
import { TIPOS_PERSONAJE, validarNombre } from "./validaciones.js";

export function crearServicioPersonajes({ personajes }) {
  function obtener(id) {
    const personaje = personajes.obtenerPorId(id);
    if (!personaje) throw new NoEncontradoError("Personaje");
    return personaje;
  }

  function validarDatos(datos) {
    const nombre = validarNombre(datos?.nombre, "personaje");
    if (!TIPOS_PERSONAJE.includes(datos.tipo)) {
      throw new ValidacionError("El tipo de personaje no es válido.");
    }
    const imagenUrl = datos.imagenUrl ?? null;
    if (imagenUrl !== null && typeof imagenUrl !== "string") {
      throw new ValidacionError("La URL de imagen debe ser texto o null.");
    }
    return { nombre, tipo: datos.tipo, imagenUrl };
  }

  return {
    listar() {
      return personajes.listar();
    },

    obtener,

    crear(datos) {
      return personajes.crear(validarDatos(datos));
    },

    actualizar(id, datos) {
      obtener(id);
      personajes.actualizar(id, validarDatos(datos));
      return obtener(id);
    },

    eliminar(id) {
      obtener(id);
      const combates = personajes.listarCombatesEnUso(id);
      if (combates.length > 0) throw new PersonajeEnUsoError(combates);
      personajes.eliminar(id);
    },
  };
}
