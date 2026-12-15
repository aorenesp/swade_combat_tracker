import { Router } from "express";
import { idDe } from "./comunes.js";

export function rutasGrupos(grupos, participantes) {
  const router = Router();

  router.post("/combates/:id/grupos", (req, res) => {
    const id = grupos.crear(idDe(req.params.id), req.body?.nombre);
    res.status(201).json(grupos.obtener(id));
  });
  router.delete("/grupos/:id", (req, res) => {
    grupos.eliminar(idDe(req.params.id));
    res.json({ eliminado: true });
  });
  router.post("/grupos/:id/participantes", (req, res) => {
    const ids = participantes.agregarAlGrupo(
      idDe(req.params.id),
      req.body?.personajeId,
      req.body?.cantidad,
    );
    res.status(201).json(ids.map((id) => participantes.obtener(id)));
  });

  return router;
}
