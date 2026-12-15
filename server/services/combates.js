import { NoEncontradoError } from "./errores.js";
import { validarNombre } from "./validaciones.js";

export function crearServicioCombates({ combates }) {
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
