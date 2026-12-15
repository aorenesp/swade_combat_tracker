import { ErrorDominio, ValidacionError } from "../services/errores.js";

export function idDe(valor) {
  const id = Number(valor);
  if (!/^\d+$/.test(valor) || !Number.isSafeInteger(id) || id < 1) {
    throw new ValidacionError("El identificador no es válido.");
  }
  return id;
}

export function responderError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ErrorDominio && error.estado < 500) {
    return res.status(error.estado).json({
      codigo: error.codigo,
      mensaje: error.message,
      ...error.detalles,
    });
  }
  if (error.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ codigo: "VALIDACION", mensaje: "JSON no válido." });
  }
  return res
    .status(500)
    .json({ codigo: "ERROR_INTERNO", mensaje: "Error interno del servidor." });
}
