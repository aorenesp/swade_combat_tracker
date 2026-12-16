import {
  NoEncontradoError,
  ValidacionError,
  YaEnfrentadosError,
} from "./errores.js";
import { nombreDeParticipante } from "./nombres.js";
import { validarId } from "./validaciones.js";

export function crearServicioEnfrentamientos({
  enfrentamientos,
  participantes,
  personajes,
}) {
  function obtener(id) {
    const participante = participantes.obtenerPorId(id);
    if (!participante) throw new NoEncontradoError("Participante");
    return participante;
  }

  function listar(id) {
    return enfrentamientos.listarAdversarios(id).map((adversario) => ({
      id: adversario.id,
      nombre: nombreDeParticipante(
        adversario,
        personajes.obtenerPorId(adversario.personaje_id),
      ),
    }));
  }

  function ordenar(id, rivalId) {
    return id < rivalId ? [id, rivalId] : [rivalId, id];
  }

  return {
    listar(id) {
      obtener(id);
      return listar(id);
    },

    crear(id, rivalId) {
      validarId(id, "participante");
      const participante = obtener(id);
      if (!Number.isInteger(rivalId) || rivalId < 1) {
        throw new ValidacionError("El adversario indicado no es válido.");
      }
      if (rivalId === id) {
        throw new ValidacionError(
          "Un participante no puede enfrentarse consigo mismo.",
        );
      }
      const rival = participantes.obtenerPorId(rivalId);
      if (!rival) throw new ValidacionError("El adversario no existe.");
      if (rival.combate_id !== participante.combate_id) {
        throw new ValidacionError(
          "El adversario pertenece a otro combate.",
        );
      }

      const [menor, mayor] = ordenar(id, rivalId);
      if (enfrentamientos.existe(menor, mayor)) throw new YaEnfrentadosError();
      enfrentamientos.crear(participante.combate_id, menor, mayor);
      return listar(id);
    },

    eliminar(id, rivalId) {
      validarId(id, "participante");
      validarId(rivalId, "adversario");
      obtener(id);
      const [menor, mayor] = ordenar(id, rivalId);
      if (!enfrentamientos.eliminar(menor, mayor)) {
        throw new NoEncontradoError("Enfrentamiento");
      }
    },
  };
}
