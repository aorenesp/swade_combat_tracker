import { NoEncontradoError } from "./errores.js";
import { nombreDeParticipante } from "./nombres.js";
import { validarNombre } from "./validaciones.js";

export function crearServicioCombates({
  combates,
  grupos,
  participantes,
  enfrentamientos,
  personajes,
}) {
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
      const lista = participantes.listarPorCombate(id);
      const porId = new Map(
        lista.map((participante) => [participante.id, participante]),
      );
      const nombres = new Map(
        lista.map((participante) => [
          participante.id,
          nombreDeParticipante(
            participante,
            personajes.obtenerPorId(participante.personaje_id),
          ),
        ]),
      );
      const adversarios = new Map(
        lista.map((participante) => [participante.id, []]),
      );
      for (const pareja of enfrentamientos.listarPorCombate(id)) {
        const { participante_a: a, participante_b: b } = pareja;
        if (!porId.has(a) || !porId.has(b)) continue;
        adversarios.get(a).push({ id: b, nombre: nombres.get(b) });
        adversarios.get(b).push({ id: a, nombre: nombres.get(a) });
      }
      return {
        ...combate,
        grupos: grupos.listarPorCombate(id),
        participantes: lista.map((participante) => ({
          ...participante,
          estados: participantes.listarEstados(participante.id),
          adversarios: adversarios
            .get(participante.id)
            .sort((x, y) => x.id - y.id),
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
