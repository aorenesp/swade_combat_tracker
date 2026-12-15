import {
  ComodinDuplicadoError,
  NoEncontradoError,
  ValidacionError,
} from "./errores.js";
import {
  ESTADOS_PARTICIPANTE,
  validarCantidad,
  validarId,
} from "./validaciones.js";

export function crearServicioParticipantes({
  participantes,
  personajes,
  combates,
  grupos,
}) {
  function validarEstados(estados) {
    if (!Array.isArray(estados)) {
      throw new ValidacionError("Los estados deben enviarse como una lista.");
    }

    const vistos = new Set();
    return estados.map((estado) => {
      if (!estado || !ESTADOS_PARTICIPANTE.includes(estado.estado)) {
        throw new ValidacionError("El estado indicado no es válido.");
      }
      if (vistos.has(estado.estado)) {
        throw new ValidacionError("No se puede repetir un estado.");
      }
      vistos.add(estado.estado);

      if (estado.estado === "herido") {
        if (
          !Number.isInteger(estado.valor) ||
          estado.valor < -3 ||
          estado.valor > 0
        ) {
          throw new ValidacionError(
            "Herido debe tener un valor entero entre -3 y 0.",
          );
        }
        return { estado: estado.estado, valor: estado.valor };
      }

      if (estado.valor !== undefined && estado.valor !== null) {
        throw new ValidacionError("Solo el estado herido admite un valor.");
      }
      return { estado: estado.estado, valor: null };
    });
  }

  function crearParticipantes(
    combateId,
    personajeId,
    cantidad,
    grupoId = null,
  ) {
    validarId(combateId, "combate");
    validarId(personajeId, "personaje");

    const combate = combates.obtenerPorId(combateId);
    if (!combate) throw new NoEncontradoError("Combate");
    const personaje = personajes.obtenerPorId(personajeId);
    if (!personaje) throw new NoEncontradoError("Personaje");

    if (grupoId !== null) {
      const grupo = grupos.obtenerPorId(grupoId);
      if (!grupo) throw new NoEncontradoError("Grupo");
      if (grupo.combate_id !== combateId)
        throw new ValidacionError("El grupo pertenece a otro combate.");
    }

    if (personaje.tipo === "comodin") {
      if (cantidad !== 1) {
        throw new ValidacionError("Un comodín se añade de uno en uno.");
      }
      if (participantes.existeUnico(combateId, personajeId)) {
        throw new ComodinDuplicadoError();
      }
      return [participantes.crearUnico({ combateId, personajeId, grupoId })];
    }

    validarCantidad(cantidad);
    return participantes.crearReplicas({
      combateId,
      personajeId,
      grupoId,
      cantidad,
    });
  }

  function obtener(id) {
    const participante = participantes.obtenerPorId(id);
    if (!participante) throw new NoEncontradoError("Participante");
    return participante;
  }

  return {
    listarPorCombate(combateId) {
      if (!combates.obtenerPorId(combateId))
        throw new NoEncontradoError("Combate");
      return participantes.listarPorCombate(combateId);
    },

    obtener,

    agregarAlCombate(combateId, personajeId, cantidad = 1) {
      return crearParticipantes(combateId, personajeId, cantidad);
    },

    agregarAlGrupo(grupoId, personajeId, cantidad = 1) {
      validarId(grupoId, "grupo");
      const grupo = grupos.obtenerPorId(grupoId);
      if (!grupo) throw new NoEncontradoError("Grupo");
      return crearParticipantes(
        grupo.combate_id,
        personajeId,
        cantidad,
        grupoId,
      );
    },

    renombrar(id, nombre) {
      const participante = obtener(id);
      if (!participante.es_replica) {
        throw new ValidacionError(
          "Solo se puede cambiar el nombre propio de una réplica.",
        );
      }
      if (typeof nombre !== "string" || nombre.trim() === "") {
        throw new ValidacionError("El nombre propio no puede estar vacío.");
      }
      participantes.actualizarNombreReplica(id, nombre.trim());
      return obtener(id);
    },

    eliminar(id) {
      obtener(id);
      participantes.eliminar(id);
    },

    listarEstados(id) {
      obtener(id);
      return participantes.listarEstados(id);
    },

    reemplazarEstados(id, estados) {
      obtener(id);
      participantes.reemplazarEstados(id, validarEstados(estados));
      return participantes.listarEstados(id);
    },
  };
}
