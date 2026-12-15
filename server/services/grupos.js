import {
  GrupoDeOtroCombateError,
  NoEncontradoError,
  ParticipanteYaEnGrupoError,
} from "./errores.js";
import { validarNombre } from "./validaciones.js";

export function crearServicioGrupos({ grupos, combates, participantes }) {
  function obtener(id) {
    const grupo = grupos.obtenerPorId(id);
    if (!grupo) throw new NoEncontradoError("Grupo");
    return grupo;
  }

  return {
    listarPorCombate(combateId) {
      if (!combates.obtenerPorId(combateId))
        throw new NoEncontradoError("Combate");
      return grupos.listarPorCombate(combateId);
    },

    obtener,

    crear(combateId, nombre) {
      if (!combates.obtenerPorId(combateId))
        throw new NoEncontradoError("Combate");
      return grupos.crear(combateId, validarNombre(nombre, "grupo"));
    },

    asignarParticipante(grupoId, participanteId) {
      const grupo = obtener(grupoId);
      const participante = participantes.obtenerPorId(participanteId);
      if (!participante) throw new NoEncontradoError("Participante");
      if (participante.grupo_id !== null)
        throw new ParticipanteYaEnGrupoError();
      if (participante.combate_id !== grupo.combate_id) {
        throw new GrupoDeOtroCombateError();
      }
      participantes.asignarGrupo(participanteId, grupoId);
    },

    eliminar(id) {
      obtener(id);
      grupos.eliminar(id);
    },
  };
}
