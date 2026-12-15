import { NoEncontradoError } from "./errores.js";
import { validarNombre } from "./validaciones.js";

export function crearServicioCombates({ combates, grupos, participantes }) {
  function obtener(id) {
    const combate = combates.obtenerPorId(id);
    if (!combate) throw new NoEncontradoError("Combate");
    return combate;
  }

  return {
    listar() {
      return combates.listar();
    },

    obtener,

    obtenerCompleto(id) {
      const combate = obtener(id);
      return {
        ...combate,
        grupos: grupos.listarPorCombate(id),
        participantes: participantes
          .listarPorCombate(id)
          .map((participante) => ({
            ...participante,
            estados: participantes.listarEstados(participante.id),
          })),
      };
    },

    crear(nombre) {
      return combates.crear(validarNombre(nombre, "combate"));
    },

    renombrar(id, nombre) {
      obtener(id);
      combates.renombrar(id, validarNombre(nombre, "combate"));
      return obtener(id);
    },

    eliminar(id) {
      obtener(id);
      combates.eliminar(id);
    },
  };
}
