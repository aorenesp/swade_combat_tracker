import { Router } from "express";
import { idDe } from "./comunes.js";

export function rutasParticipantes(participantes, enfrentamientos) {
  const router = Router();

  router.post("/combates/:id/participantes", (req, res) => {
    const ids = participantes.agregarAlCombate(
      idDe(req.params.id),
      req.body?.personajeId,
      req.body?.cantidad,
    );
    res.status(201).json(ids.map((id) => participantes.obtener(id)));
  });
  router.patch("/participantes/:id", (req, res) => {
    res.json(participantes.renombrar(idDe(req.params.id), req.body?.nombre));
  });
  router.delete("/participantes/:id", (req, res) => {
    participantes.eliminar(idDe(req.params.id));
    res.json({ eliminado: true });
  });
  router.put("/participantes/:id/estados", (req, res) => {
    res.json(participantes.reemplazarEstados(idDe(req.params.id), req.body));
  });
  router.post("/participantes/:id/enfrentamientos", (req, res) => {
    res
      .status(201)
      .json(enfrentamientos.crear(idDe(req.params.id), req.body?.rivalId));
  });
  router.delete("/participantes/:id/enfrentamientos/:rivalId", (req, res) => {
    enfrentamientos.eliminar(idDe(req.params.id), idDe(req.params.rivalId));
    res.json({ eliminado: true });
  });

  return router;
}
