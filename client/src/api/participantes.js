import { solicitarApi } from "./cliente.js";

export function agregarParticipantes({
  combateId,
  grupoId,
  personajeId,
  cantidad,
}) {
  const destino =
    grupoId == null ? `/combates/${combateId}` : `/grupos/${grupoId}`;
  return solicitarApi(`${destino}/participantes`, {
    metodo: "POST",
    datos: { personajeId, cantidad },
  });
}

export function quitarParticipante(id) {
  return solicitarApi(`/participantes/${id}`, { metodo: "DELETE" });
}

export function guardarEstados(id, estados) {
  return solicitarApi(`/participantes/${id}/estados`, {
    metodo: "PUT",
    datos: estados,
  });
}

export function renombrarReplica(id, nombre) {
  return solicitarApi(`/participantes/${id}`, {
    metodo: "PATCH",
    datos: { nombre },
  });
}

export function crearGrupo(combateId, nombre) {
  return solicitarApi(`/combates/${combateId}/grupos`, {
    metodo: "POST",
    datos: { nombre },
  });
}

export function quitarGrupo(id) {
  return solicitarApi(`/grupos/${id}`, { metodo: "DELETE" });
}

export function enfrentarParticipantes(id, rivalId) {
  return solicitarApi(`/participantes/${id}/enfrentamientos`, {
    metodo: "POST",
    datos: { rivalId },
  });
}

export function quitarEnfrentamiento(id, rivalId) {
  return solicitarApi(`/participantes/${id}/enfrentamientos/${rivalId}`, {
    metodo: "DELETE",
  });
}
