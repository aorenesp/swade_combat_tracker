import { solicitarApi } from "./cliente.js";

export function listarCombates() {
  return solicitarApi("/combates");
}

function rutaCombate(id) {
  return `/combates/${encodeURIComponent(id)}`;
}

export function obtenerCombate(id) {
  return solicitarApi(rutaCombate(id));
}

export function crearCombate(nombre) {
  return solicitarApi("/combates", { metodo: "POST", datos: { nombre } });
}

export function renombrarCombate(id, nombre) {
  return solicitarApi(rutaCombate(id), { metodo: "PUT", datos: { nombre } });
}

export function eliminarCombate(id) {
  return solicitarApi(rutaCombate(id), { metodo: "DELETE" });
}
