import { solicitarApi } from "./cliente.js";

export function obtenerPersonaje(id) {
  return solicitarApi(`/personajes/${encodeURIComponent(id)}`);
}