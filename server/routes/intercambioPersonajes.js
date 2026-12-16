import { json, Router } from "express";
import { ValidacionError } from "../services/errores.js";
import { idDe } from "./comunes.js";

export function rutasIntercambioPersonajes(importacion) {
  const router = Router();
  const leerJson = json({ limit: "1mb" });

  router.get("/exportacion", (req, res) => {
    const { ids } = req.query;
    if (ids !== undefined && typeof ids !== "string") {
      throw new ValidacionError(
        "Indica los identificadores separados por comas.",
      );
    }
    const seleccion = ids === undefined ? undefined : ids.split(",").map(idDe);
    const fichero = importacion.exportar(seleccion);
    res.attachment("personajes-swade.json").json(fichero);
  });
  router.post("/importacion/previa", leerJson, (req, res) => {
    res.json(importacion.previa(req.body));
  });
  router.post("/importacion", leerJson, (req, res) => {
    res.json(importacion.confirmar(req.body));
  });
  router.use((error, req, res, next) => {
    if (error.type !== "entity.too.large") return next(error);
    return res.status(413).json({
      codigo: "LIMITE_IMPORTACION",
      mensaje: "El contenido de la importación supera el límite de 1 MB.",
    });
  });

  return router;
}
