import { Router } from "express";
import { idDe } from "./comunes.js";

export function rutasCombates(combates) {
  const router = Router();
  router.get("/", (req, res) => res.json(combates.listar()));
  router.post("/", (req, res) => {
    const id = combates.crear(req.body?.nombre);
    res.location(`/api/combates/${id}`).status(201).json(combates.obtener(id));
  });
  router.get("/:id", (req, res) =>
    res.json(combates.obtenerCompleto(idDe(req.params.id))),
  );
  router.put("/:id", (req, res) =>
    res.json(combates.renombrar(idDe(req.params.id), req.body?.nombre)),
  );
  router.delete("/:id", (req, res) => {
    combates.eliminar(idDe(req.params.id));
    res.json({ eliminado: true });
  });
  return router;
}
