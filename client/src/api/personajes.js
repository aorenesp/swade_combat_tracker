import { solicitarApi } from "./cliente.js";

export function listarPersonajes() {
  return solicitarApi("/personajes");
}

export function obtenerPersonaje(id) {
  return solicitarApi(`/personajes/${encodeURIComponent(id)}`);
}

export function crearPersonaje(datos) {
  return solicitarApi("/personajes", { metodo: "POST", datos });
}

export function actualizarPersonaje(id, datos) {
  return solicitarApi(`/personajes/${encodeURIComponent(id)}`, {
    metodo: "PUT",
    datos,
  });
}

export function eliminarPersonaje(id) {
  return solicitarApi(`/personajes/${encodeURIComponent(id)}`, {
    metodo: "DELETE",
  });
}

export function exportarPersonajes(ids) {
  return solicitarApi(
    `/personajes/exportacion?${new URLSearchParams({ ids: ids.join(",") })}`,
    { descarga: true },
  );
}

export function previsualizarImportacion(datos) {
  return solicitarApi("/personajes/importacion/previa", {
    metodo: "POST",
    datos,
  });
}

export function confirmarImportacion(datos) {
  return solicitarApi("/personajes/importacion", { metodo: "POST", datos });
}
