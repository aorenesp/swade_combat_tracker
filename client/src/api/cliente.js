export class ErrorApi extends Error {
  constructor(respuesta, datos) {
    super(datos?.mensaje || "No se pudo completar la solicitud.");
    this.name = "ErrorApi";
    this.estado = respuesta.status;
    this.codigo = datos?.codigo;
    this.datos = datos;
  }
}

export async function solicitarApi(
  ruta,
  { metodo = "GET", datos, descarga = false } = {},
) {
  const opciones = { method: metodo, headers: { Accept: "application/json" } };
  if (datos !== undefined) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(datos);
  }

  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, opciones);
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }

  if (respuesta.status === 204) return null;
  if (respuesta.ok && descarga) return respuesta.blob();

  const esJson = respuesta.headers
    .get("content-type")
    ?.includes("application/json");
  const contenido = esJson
    ? await respuesta.json().catch(() => undefined)
    : undefined;
  if (!respuesta.ok) throw new ErrorApi(respuesta, contenido);
  if (contenido === undefined)
    throw new Error("El servidor devolvió una respuesta no válida.");
  return contenido;
}
